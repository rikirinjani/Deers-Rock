import type { HospitalState } from "./state-store.js";
import { subStreamRng, streamId, type Clock } from "./clock.js";
import { EventQueue } from "./event-queue.js";
import type { Charge, Encounter, InsuranceClaim, Payment, RoomClass, PayerType, ClaimDenialReason } from "../patient/schema.js";
import { appendCharge } from "./charge-generator.js";
import { getClaimLifecycle, getChargePolicy, getPayerAssigner } from "./billing/registry.js";
import { isPatientShareOpen } from "./billing/billed-once.js";
import type { ClaimContext } from "./billing/contracts.js";
import { isBoundedStateEnabled } from "./config.js";
import { getPrimaryDiagnosis } from "./diagnosis-utils.js";
import { getIncidentForEncounter } from "../referral/jr-provenance.js";

const JR_TICK_CAP = 30 * 24 * 60; // 30-day Jasa Raharja treatment cap (in ticks / minutes)

/** ADR-015 D2: one sim-day = 1440 ticks (1 tick = 1 sim-minute). */
const TICKS_PER_SIM_DAY = 1440;

/** Longest a claim waits for an encounter's open orders (1 sim-day after it ended). */
const CLAIM_ORDER_WAIT_TICKS = 1440;

/**
 * Assign payer at encounter start (ADR-015 D5). Epic X M10.2: the rules live in
 * the active IPayerAssigner (Indonesia by default); at most ONE rng draw, taken
 * from the injected `rngDraw` (clock.rng from the calling handler).
 */
export function assignPayer(
  patient: { id?: string; diagnoses: { code: string; active: boolean }[]; identity?: { nationality?: string }; injuryMechanism?: "traffic" | "other"; age?: number },
  rngDraw?: () => number,
  worldSeed?: number,
): PayerType {
  return getPayerAssigner().assign(
    { id: patient.id, diagnoses: patient.diagnoses, nationality: patient.identity?.nationality, injuryMechanism: patient.injuryMechanism, age: patient.age },
    rngDraw, worldSeed,
  );
}

const PAYERS = ["BPJS Kesehatan", "BPJS Ketenagakerjaan", "Private Insurance A", "Private Insurance B", "Self-pay"];

/** Professional fees per action type (IDR). Used by AI Doctor/AI Nurse when performing actions. */
export const PROCEDURE_COSTS: Record<string, number> = {
  "doctor_round": 150000,
  "specialist_consult": 300000,
  "nursing_procedure": 50000,
  "surgery_major": 15000000,
  "surgery_intermediate": 10000000,
  "surgery_minor": 5000000,
};

export function billingHandler(state: HospitalState, clock: Clock, _queue: EventQueue): HospitalState {
  const lifecycle = getClaimLifecycle();
  let newCharges = new Map(state.charges);
  const newClaims = new Map(state.insuranceClaims);
  const billedAdmin = new Set(Array.from(newCharges.values()).filter(c => c.category === "administration").map(c => c.encounterId));

  // Admin tariff: once per encounter (both inpatient and outpatient). A short
  // visit can open and close between two passes, so a discharged encounter with
  // no claim yet is charged too; one that already filed never is (its old
  // charges may have been pruned), and a session visit is billed per session.
  for (const enc of state.encounters.values()) {
    if (enc.sessionOf !== undefined) continue;
    const billable = enc.status === "active" ||
      (enc.status === "discharged" && enc.claimFiledAt === undefined && !newClaims.has(`CLM-${enc.id}`));
    if (!billable) continue;
    if (billedAdmin.has(enc.id)) continue;
    newCharges = appendCharge(newCharges, clock, enc.id, enc.patientId, "administration", "Administration fee");
    billedAdmin.add(enc.id);
  }

  // Room tariff (ADR-015 D2 — fixes F-A): bill ONCE per 1440-tick sim-day
  // against the encounter's roomClassAtAdmission stamp (set at bed
  // assignment, markov.ts). Full days are charged at each complete-day
  // anniversary while active; at discharge ONE final partial day covers the
  // remainder (total days = ceil((end−start)/1440), min 1). Idempotent per
  // encounter-day via the lastRoomDayBilled counter, so this pass is safe to
  // run at any cadence (the world drives it every 5 ticks). Pure arithmetic —
  // no rng draws. Only inpatients carry the stamp: outpatient/ED encounters
  // never accrue room charges.
  const msPerTick = clock.tickIntervalMs * clock.speedMultiplier;
  if (msPerTick > 0) {
    const nowTick = Math.floor(clock.hospitalTimeMs / msPerTick);
    let updatedEncounters: Map<string, Encounter> | null = null;
    for (const enc of state.encounters.values()) {
      if (enc.type !== "inpatient") continue;
      const rc: RoomClass | undefined = enc.roomClassAtAdmission;
      if (!rc) continue;
      const startTick = Math.floor(enc.startTime / msPerTick);
      let targetDays: number;
      if (enc.status === "active") {
        targetDays = Math.floor((nowTick - startTick) / TICKS_PER_SIM_DAY);
      } else if (enc.status === "discharged" && enc.endTime !== null) {
        const endTick = Math.floor(enc.endTime / msPerTick);
        targetDays = Math.max(1, Math.ceil((endTick - startTick) / TICKS_PER_SIM_DAY));
      } else {
        continue;
      }
      const lastBilled = enc.lastRoomDayBilled ?? 0;
      if (targetDays <= lastBilled) continue;
      const rate = Math.round(getChargePolicy().baseRate("room") * getChargePolicy().roomClassMultiplier(rc));
      for (let day = lastBilled + 1; day <= targetDays; day++) {
        newCharges = appendCharge(newCharges, clock, enc.id, enc.patientId, "room",
          `Room (${rc}) - day ${day}`, rate, { code: rc, unitPrice: rate, quantity: 1 });
      }
      if (updatedEncounters === null) updatedEncounters = new Map(state.encounters);
      updatedEncounters.set(enc.id, { ...enc, lastRoomDayBilled: targetDays });
    }
    if (updatedEncounters !== null) state = { ...state, encounters: updatedEncounters };
  }

  // One claim per encounter. The claimFiledAt marker outlives the claim, which cleanup.ts prunes once settled.
  // Charges that arrive after filing are not billed: the claim keeps the total it was filed with.
  // A claim waits for the encounter's open orders: it is skipped while labs, imaging, surgery or
  // dialysis are pending, unless the encounter ended more than a sim-day ago.
  const openOrderEncounters = new Set<string>();
  for (const o of state.labOrders.values()) if (o.status !== "resulted") openOrderEncounters.add(o.encounterId);
  for (const o of state.radiologyOrders.values()) if (o.status === "ordered" || o.status === "scheduled") openOrderEncounters.add(o.encounterId);
  for (const o of state.surgeryOrders.values()) if (o.status === "scheduled" || o.status === "in-progress") openOrderEncounters.add(o.encounterId);
  for (const s of state._dialysis?.sessions ?? []) if (s.status !== "completed") openOrderEncounters.add(s.encounterId);

  let filedEncounters: Map<string, Encounter> | null = null;
  for (const enc of state.encounters.values()) {
    if (enc.status !== "discharged" || enc.claimFiledAt !== undefined) continue;
    const claimId = `CLM-${enc.id}`;
    if (newClaims.has(claimId)) continue;
    if (enc.endTime !== null && openOrderEncounters.has(enc.id) &&
        clock.hospitalTimeMs - enc.endTime <= CLAIM_ORDER_WAIT_TICKS * 60000) continue;

    const encCharges = Array.from(newCharges.values()).filter(c => c.encounterId === enc.id);
    const total = encCharges.reduce((s, c) => s + c.amount, 0);
    if (total === 0) continue;

    const payer = enc.payer ?? getPayerAssigner().fallbackPayer;

    const patient = state.patients.get(enc.patientId);
    const chart = Array.from(state.medicalCharts.values()).find(c => c.encounterId === enc.id);
    const primaryDx = patient?.diagnoses.find(d => d.active) ?? patient?.diagnoses[0];
    // Epic X M10.2: country rules (coded-chart gate, tariff/severity, coverage
    // math, payer reference) live behind IClaimLifecycle; the engine keeps
    // scheduling and state.
    const ctx: ClaimContext = {
      claimId,
      encounterId: enc.id,
      patientId: enc.patientId,
      payerType: payer,
      tick: clock.tick,
      totalCharges: total,
      patientPrimaryDxCode: primaryDx?.code ?? null,
      chartDiagnoses: chart?.diagnoses.map(d => ({ code: d.code, type: d.type })) ?? [],
      inpatient: enc.type === "inpatient",
      encounterDxCode: enc.primaryDiagnosis ?? null,
      chartProcedureCount: chart?.procedures?.length ?? 0,
      chartProcedureNames: chart?.procedures?.map(p => p.name) ?? [],
      billedProcedureChargeCount: 0,
      chartCoded: (chart?.status ?? "open") === "coded",
      perSession: enc.sessionOf !== undefined,
      encounterDurationTicks: (enc.endTime && enc.startTime) ? Math.round((enc.endTime - enc.startTime) / 60000) : 0,
      existingDenialCode: null,
      coveredAmount: 0,
    };
    if (!lifecycle.canSubmit(ctx)) continue;
    const draft = lifecycle.buildClaim(ctx, () => clock.rng());

    const claim: InsuranceClaim = {
      id: claimId,
      encounterId: enc.id,
      patientId: enc.patientId,
      payer,
      sepNumber: draft.payerReference,
      actualCost: total,
      totalCharges: draft.billedAmount,
      coveredAmount: draft.coveredAmount,
      patientResponsibility: draft.patientResponsibility,
      // ADR-015 D3: every new claim enters the lifecycle at "submitted";
      // payers that settle at creation (Jasa Raharja) are stamped resolved.
      status: draft.initialStatus as InsuranceClaim["status"],
      denialReason: (draft.deferredDenial?.code ?? null) as ClaimDenialReason,
      submittedAt: clock.hospitalTimeMs,
      resolvedAt: draft.settledAtCreation ? clock.hospitalTimeMs : null,
      privateTier: draft.tierIndex,
    };
    // Epic IX M9.3: a traffic-accident claim (Jasa Raharja) is filed under its accident incident.
    if (payer === getPayerAssigner().trafficAccidentPayer && state._jrState) {
      const incident = getIncidentForEncounter(state._jrState, enc.id);
      if (incident) claim.incidentRef = incident.id;
    }
    newClaims.set(claim.id, claim);
    if (filedEncounters === null) filedEncounters = new Map(state.encounters);
    filedEncounters.set(enc.id, { ...enc, claimFiledAt: clock.hospitalTimeMs });
  }
  if (filedEncounters !== null) state = { ...state, encounters: filedEncounters };

  // ── ADR-015 D3 (Phase 2): verifying stage — 1 pass between submitted and
  //    adjudicated. Runs every 15 ticks alongside adjudication; moves
  //    submitted → verifying (verifikator review). Pure state transition,
  //    zero rng draws. Bounded batch of 8 to avoid O(n) per-claim scans.
  if (clock.tick > 0 && clock.tick % lifecycle.verifyEveryTicks === 0) {
    let batch = 0;
    for (const [id, claim] of newClaims) {
      if (batch >= lifecycle.batchSize) break;
      if (claim.status !== "submitted") continue;
      newClaims.set(id, { ...claim, status: "verifying" });
      batch++;
    }

    // Adjudicate verifying claims — batch of up to 8 per pass (fixes F-B:
    // one-claim-per-pass could not drain the backlog created by discharges).
    // ONE rng draw per transitioned claim (D8 transition rule); draw count
    // is a pure function of state (number of claims in "verifying").
    batch = 0;
    for (const [id, claim] of newClaims) {
      if (batch >= lifecycle.batchSize) break;
      if (claim.status !== "verifying") continue;

      // ADR-015 D3: causal denial checks (deterministic, chart-driven) and the
      // single outcome roll live in the lifecycle (Epic X M10.2).
      const encChart = Array.from(state.medicalCharts.values()).find(c => c.encounterId === claim.encounterId);
      const procCharges = Array.from(newCharges.values()).filter(c =>
        c.encounterId === claim.encounterId &&
        (c.category === "surgery" || c.category === "dialysis" || c.category === "radiotherapy"));
      const claimEnc = state.encounters.get(claim.encounterId);
      const outcome = lifecycle.verify({
        claimId: claim.id,
        encounterId: claim.encounterId,
        patientId: claim.patientId,
        payerType: claim.payer as PayerType,
        tick: clock.tick,
        totalCharges: claim.totalCharges,
        patientPrimaryDxCode: null,
        chartDiagnoses: encChart?.diagnoses.map(d => ({ code: d.code, type: d.type })) ?? [],
        inpatient: claimEnc?.type === "inpatient",
        encounterDxCode: claimEnc?.primaryDiagnosis ?? null,
        chartProcedureCount: encChart?.procedures?.length ?? 0,
        chartProcedureNames: encChart?.procedures?.map(p => p.name) ?? [],
        billedProcedureChargeCount: procCharges.length,
        chartCoded: encChart?.status === "coded",
        perSession: claimEnc?.sessionOf !== undefined,
        encounterDurationTicks: 0,
        existingDenialCode: claim.denialReason,
        coveredAmount: claim.coveredAmount,
      }, () => clock.rng());
      const newStatus: InsuranceClaim["status"] = outcome.status;
      const denialReason = (outcome.denial?.code ?? null) as ClaimDenialReason;

      newClaims.set(id, { ...claim, status: newStatus, denialReason, resolvedAt: clock.hospitalTimeMs });
      batch++;
    }
  }

  // Process returned claims: resubmit if coding is now complete
  for (const [id, claim] of newClaims) {
    if (claim.status !== "returned") continue;
    const chart = Array.from(state.medicalCharts.values()).find(c => c.encounterId === claim.encounterId);
    if (chart?.status === "coded") {
      newClaims.set(id, { ...claim, status: "submitted", denialReason: null, resolvedAt: null });
    }
  }

  // ADR-004 D2 — bounded growth: charges pruning (flag-gated, in-handler).
  newCharges = pruneAgedCharges(state, newCharges, newClaims, clock);

  return { ...state, charges: newCharges, insuranceClaims: newClaims };
}

/**
 * ADR-004 D2 — bounded growth: prune settled, aged charges.
 *
 * A charge is pruned only when ALL hold:
 *   1. its encounter is discharged (a MISSING encounter counts as discharged:
 *      cleanup.ts only ever prunes non-active encounters, so a missing record
 *      was necessarily non-active; retaining its charges would leak orphans);
 *   2. every linked claim (same encounterId) is terminal (paid/denied);
 *      an encounter with NO claim yet is always retained — claim creation
 *      above sums live charges into actualCost/totalCharges, and claims carry
 *      no charge IDs (reference audit: no reader dereferences charge.id or
 *      looks charges up by ID; finance aggregates by encounterId, reports
 *      sum amounts, producers are append-only). An encounter whose claim was
 *      filed and is gone again counts as terminal: only settled claims are
 *      pruned, and no second claim will be filed;
 *   3. charge age exceeds the TTL (strictly greater; age == TTL is retained).
 *
 * Age is derived deterministically from `clock` (billedAt is hospital-time ms;
 * 1 tick = tickIntervalMs * speedMultiplier ms) — never wall-clock. No rng()
 * is consumed, none reordered. Flags OFF (or an off-cadence tick) returns the
 * input map UNTOUCHED (same reference), so OFF-mode behavior is byte-identical.
 *
 * PERFORMANCE: this pass scans the charges map, so it runs at most every
 * PRUNE_EVERY_TICKS ticks — never an O(n) scan per tick.
 *
 * Steady-state sizing: charges grow ~28/tick (local pilot, seed 42), so
 * TTL 2000 ticks bounds the map at ~56k entries.
 */
const PRUNE_EVERY_TICKS = 100;
const DEFAULT_CHARGES_TTL_TICKS = 2000;

function chargesTtlTicks(): number {
  const raw = Number(process.env.DR_PRUNE_TTL_CHARGES);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_CHARGES_TTL_TICKS;
}

/** Hospital-time ms → tick, same convention as respiratory.ts/dietary.ts. */
function ticksFromMs(hospitalTimeMs: number, msPerTick: number): number {
  return Math.floor(hospitalTimeMs / msPerTick);
}

function pruneAgedCharges(
  state: HospitalState,
  charges: Map<string, Charge>,
  claims: Map<string, InsuranceClaim>,
  clock: Clock,
): Map<string, Charge> {
  if (!isBoundedStateEnabled()) return charges;
  if (clock.tick <= 0 || clock.tick % PRUNE_EVERY_TICKS !== 0) return charges;
  if (charges.size === 0) return charges;

  const ttl = chargesTtlTicks();
  const msPerTick = clock.tickIntervalMs * clock.speedMultiplier;
  if (!(msPerTick > 0)) return charges;
  const nowTick = ticksFromMs(clock.hospitalTimeMs, msPerTick);

  // Index linked claims by encounterId (one claim per encounter in practice:
  // `CLM-${enc.id}` — but handle multiples; ALL must be terminal).
  const claimsByEncounter = new Map<string, InsuranceClaim[]>();
  for (const claim of claims.values()) {
    const list = claimsByEncounter.get(claim.encounterId);
    if (list) list.push(claim);
    else claimsByEncounter.set(claim.encounterId, [claim]);
  }

  let pruned: Map<string, Charge> | null = null;
  for (const [id, charge] of charges) {
    if (nowTick - ticksFromMs(charge.billedAt, msPerTick) <= ttl) continue;
    const enc = state.encounters.get(charge.encounterId);
    if (enc !== undefined && enc.status !== "discharged") continue;
    const linked = claimsByEncounter.get(charge.encounterId);
    if (linked === undefined || linked.length === 0) {
      // No claim yet: charges are still needed for claim totals — retain,
      // unless the encounter record itself is already gone (fully orphaned).
      if (enc !== undefined && enc.claimFiledAt === undefined) continue;
    } else if (!linked.every(c => c.status === "paid" || c.status === "denied")) {
      continue;
    }
    if (pruned === null) pruned = new Map(charges);
    pruned.delete(id);
  }
  return pruned ?? charges;
}

function processCashier(state: HospitalState, clock: Clock, encounterType: string): HospitalState {
  let newPayments = new Map(state.payments);
  let newEncounters = state.encounters;
  let newCharges: Map<string, Charge> | null = null;

  for (const claim of state.insuranceClaims.values()) {
    const enc = state.encounters.get(claim.encounterId);
    if (!enc || enc.type !== encounterType || !isPatientShareOpen(claim, enc)) continue;

    // The ED and the outpatient cashier can serve two claims of one patient in the same tick.
    const paymentId = `PAY-${clock.tick}-${claim.patientId}`;
    const payment: Payment = {
      id: newPayments.has(paymentId) ? `${paymentId}-${claim.encounterId}` : paymentId,
      encounterId: claim.encounterId,
      patientId: claim.patientId,
      type: clock.rng() > 0.5 ? "cash" : "card",
      amount: claim.patientResponsibility,
      paidAt: clock.hospitalTimeMs,
      note: `Patient responsibility for ${claim.id}`,
    };
    newPayments.set(payment.id, payment);
    newEncounters = new Map(state.encounters).set(enc.id, { ...enc, patientShareCollectedAt: clock.hospitalTimeMs });

    // ADR-015 D9: flip linked charges to paid in the same pass. Charges link
    // to encounters via encounterId (claims carry no charge IDs); no partial
    // payments in wave 1 — every still-unpaid charge of the encounter flips.
    for (const charge of (newCharges ?? state.charges).values()) {
      if (charge.encounterId !== claim.encounterId || charge.paid) continue;
      if (newCharges === null) newCharges = new Map(state.charges);
      newCharges.set(charge.id, { ...charge, paid: true });
    }
    break;
  }

  return newCharges !== null
    ? { ...state, encounters: newEncounters, payments: newPayments, charges: newCharges }
    : { ...state, encounters: newEncounters, payments: newPayments };
}

export function edCashierHandler(state: HospitalState, clock: Clock, queue: EventQueue): HospitalState {
  return processCashier(state, clock, "outpatient");
}

export function inpatientCashierHandler(state: HospitalState, clock: Clock, queue: EventQueue): HospitalState {
  return processCashier(state, clock, "inpatient");
}

export function outpatientCashierHandler(state: HospitalState, clock: Clock, queue: EventQueue): HospitalState {
  return processCashier(state, clock, "outpatient");
}
