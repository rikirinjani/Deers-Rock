/**
 * An encounter is billed at most once and the patient's share is collected at most once, whatever is pruned.
 */
import { describe, it, expect, afterAll, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClock, type Clock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";
import { createState, type HospitalState } from "../src/engine/state-store.js";
import { generatePatientPool } from "../src/patient/generator.js";
import { billingHandler, edCashierHandler, inpatientCashierHandler, outpatientCashierHandler } from "../src/engine/finance.js";
import { cleanupHandler } from "../src/engine/cleanup.js";
import { closeJournal, initJournal, loadNearestSnapshot, saveSnapshot } from "../src/engine/journal.js";
import { createWorld, step } from "../src/engine/world.js";
import { configureCountry } from "../src/locale/configure-country.js";
import type { Encounter, InsuranceClaim } from "../src/patient/schema.js";

const MS = 60_000;
const CLAIM_CAP = 100; // MAX_CLAIMS in cleanup.ts

function at(tick: number): Clock {
  const clock = createClock(60);
  clock.tick = tick;
  clock.hospitalTimeMs = tick * MS;
  return clock;
}

function claimOf(enc: Encounter, status: InsuranceClaim["status"], share: number, submittedAt = 1000): InsuranceClaim {
  return {
    id: `CLM-${enc.id}`, encounterId: enc.id, patientId: enc.patientId, payer: enc.payer, sepNumber: null,
    actualCost: 1000, totalCharges: 1000, coveredAmount: 1000 - share, patientResponsibility: share,
    status, denialReason: null, submittedAt, resolvedAt: status === "submitted" ? null : submittedAt,
  };
}

/** n discharged self-pay encounters of one patient, each with one unpaid charge. */
function world(n: number, type: Encounter["type"] = "outpatient"): { state: HospitalState; encs: Encounter[] } {
  const patients = generatePatientPool(1);
  const state = createState(patients);
  const encs: Encounter[] = [];
  for (let i = 0; i < n; i++) {
    const enc: Encounter = { id: `ENC-T${i}`, patientId: patients[0]!.id, type, startTime: 0, endTime: (i + 1) * MS, status: "discharged", payer: "Self-pay" };
    encs.push(enc);
    state.encounters.set(enc.id, enc);
    state.charges.set(`CHG-T${i}`, { id: `CHG-T${i}`, encounterId: enc.id, patientId: enc.patientId, category: "administration", description: "Administration fee", amount: 1000, billedAt: 0, paid: false });
  }
  return { state, encs };
}

/** File the claims, then give all of them the same settled status. */
function filed(state: HospitalState, status: InsuranceClaim["status"]): HospitalState {
  const s = billingHandler(state, at(5), new EventQueue());
  const claims = new Map(s.insuranceClaims);
  for (const [id, c] of claims) claims.set(id, { ...c, status, resolvedAt: 5 * MS });
  return { ...s, insuranceClaims: claims };
}

const without = (s: HospitalState, id: string): HospitalState => {
  const insuranceClaims = new Map(s.insuranceClaims);
  insuranceClaims.delete(id);
  return { ...s, insuranceClaims };
};

describe("an encounter is billed at most once", () => {
  it.each(["denied", "paid"] as const)("a %s claim is not filed again after it is pruned", (status) => {
    const { state } = world(CLAIM_CAP + 20);
    let s = filed(state, status);
    expect(s.insuranceClaims.size).toBe(CLAIM_CAP + 20);
    if (status === "paid") for (let i = 0; i < 30; i++) s = outpatientCashierHandler(s, at(6 + i), new EventQueue());
    s = cleanupHandler(s, at(40), new EventQueue());
    expect(s.insuranceClaims.size).toBe(CLAIM_CAP);
    const kept = new Set(s.insuranceClaims.keys());
    s = billingHandler(s, at(50), new EventQueue());
    expect(new Set(s.insuranceClaims.keys())).toEqual(kept);
  });

  it("charges that arrive after filing are not billed, before or after the claim is pruned", () => {
    const { state, encs } = world(1);
    let s = filed(state, "paid");
    s.charges.set("CHG-late", { ...s.charges.get("CHG-T0")!, id: "CHG-late", amount: 77 });
    s = billingHandler(s, at(10), new EventQueue());
    expect(s.insuranceClaims.get(`CLM-${encs[0]!.id}`)!.totalCharges).toBe(1000);
    s = billingHandler(without(s, `CLM-${encs[0]!.id}`), at(20), new EventQueue());
    expect(s.insuranceClaims.size).toBe(0);
  });

  it("a returned claim is still resubmitted, in place, once its chart is coded", () => {
    const { state, encs } = world(1);
    const s = filed(state, "returned");
    const id = `CLM-${encs[0]!.id}`;
    expect(billingHandler(s, at(10), new EventQueue()).insuranceClaims.get(id)!.status).toBe("returned");
    s.medicalCharts.set("CHART-1", { id: "CHART-1", encounterId: encs[0]!.id, patientId: encs[0]!.patientId, status: "coded", createdAt: 0, completedAt: 0, diagnoses: [], procedures: [], coder: null });
    const again = billingHandler(s, at(20), new EventQueue());
    expect(again.insuranceClaims.get(id)!.status).toBe("submitted");
    expect(again.insuranceClaims.size).toBe(1);
  });
});

describe("the patient's share is collected at most once", () => {
  it("one claim gives one payment, however often the cashier runs", () => {
    const { state } = world(1, "inpatient");
    let s = filed(state, "paid");
    for (let t = 10; t < 60; t += 5) s = inpatientCashierHandler(s, at(t), new EventQueue());
    expect(s.payments.size).toBe(1);
    expect([...s.payments.values()][0]!.amount).toBe(1000);
  });

  it("the cashier moves on to the next claim, and two cashiers in one tick lose no payment", () => {
    const { state } = world(4);
    let s = filed(state, "paid");
    for (const t of [15, 30, 45]) {
      s = edCashierHandler(s, at(t), new EventQueue());
      s = outpatientCashierHandler(s, at(t), new EventQueue());
    }
    expect([...s.payments.values()].map(p => p.encounterId).sort()).toEqual(["ENC-T0", "ENC-T1", "ENC-T2", "ENC-T3"]);
  });

  it("a paid claim is kept until its share is collected; without its encounter it can go", () => {
    const { state } = world(CLAIM_CAP + 5);
    let s = filed(state, "paid");
    s = cleanupHandler(s, at(10), new EventQueue());
    expect(s.insuranceClaims.size).toBe(CLAIM_CAP + 5);
    s = cleanupHandler({ ...s, encounters: new Map() }, at(20), new EventQueue());
    expect(s.insuranceClaims.size).toBe(CLAIM_CAP);
  });
});

describe("bounded state (DR_BOUNDED_STATE)", () => {
  afterEach(() => { delete process.env.DR_BOUNDED_STATE; delete process.env.DR_PRUNE_TTL_CHARGES; });
  it("aged charges of a billed encounter go even when its claim is already pruned", () => {
    process.env.DR_BOUNDED_STATE = "1";
    process.env.DR_PRUNE_TTL_CHARGES = "10";
    const { state, encs } = world(1);
    const s = without(filed(state, "denied"), `CLM-${encs[0]!.id}`);
    expect(billingHandler(s, at(100), new EventQueue()).charges.size).toBe(0);
  });
});

describe("snapshots", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dr-billing-once-"));
  afterEach(() => closeJournal());
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));
  const roundTrip = (s: HospitalState): HospitalState => {
    initJournal(path.join(fs.mkdtempSync(path.join(dir, "j-")), "journal.db"));
    saveSnapshot(100, s);
    return loadNearestSnapshot(100).state!;
  };
  /** The same state as an older version saved it: no markers. */
  const old = (s: HospitalState): HospitalState => ({
    ...s, encounters: new Map([...s.encounters].map(([k, { claimFiledAt: _a, patientShareCollectedAt: _b, ...e }]) => [k, e as Encounter])),
  });

  it("the markers survive save and restore", () => {
    const { state } = world(1);
    let s = outpatientCashierHandler(filed(state, "paid"), at(10), new EventQueue());
    s = roundTrip(s);
    s = outpatientCashierHandler(s, at(110), new EventQueue());
    expect(s.payments.size).toBe(1);
    s = billingHandler(without(s, "CLM-ENC-T0"), at(115), new EventQueue());
    expect(s.insuranceClaims.size).toBe(0);
  });

  it("an older snapshot loads: collected claims are not collected or filed again, open ones still are", () => {
    const { state, encs } = world(3);
    let s = filed(state, "paid");
    s = outpatientCashierHandler(s, at(10), new EventQueue()); // T0: collected, claim still there
    s = outpatientCashierHandler(s, at(20), new EventQueue()); // T1: collected, claim pruned
    s = roundTrip(old(without(s, `CLM-${encs[1]!.id}`)));
    s = billingHandler(s, at(105), new EventQueue());
    expect([...s.insuranceClaims.keys()].sort()).toEqual(["CLM-ENC-T0", "CLM-ENC-T2"]);
    for (const t of [110, 115, 120]) s = outpatientCashierHandler(s, at(t), new EventQueue());
    expect([...s.payments.values()].map(p => p.encounterId).sort()).toEqual(["ENC-T0", "ENC-T1", "ENC-T2"]);
  });

  it("an older snapshot without payment and charges left counts a paid claim as collected", () => {
    const { state } = world(1);
    let s = outpatientCashierHandler(filed(state, "paid"), at(10), new EventQueue());
    s = roundTrip(old({ ...s, payments: new Map(), charges: new Map() }));
    expect(outpatientCashierHandler(s, at(110), new EventQueue()).payments.size).toBe(0);
  });

  it("an older snapshot with no trace of a pruned claim is billed once more, not repeatedly", () => {
    const { state, encs } = world(1);
    let s = roundTrip(old(without(filed(state, "denied"), `CLM-${encs[0]!.id}`)));
    s = billingHandler(s, at(105), new EventQueue());
    expect(s.insuranceClaims.size).toBe(1);
    s = billingHandler(without(s, `CLM-${encs[0]!.id}`), at(110), new EventQueue());
    expect(s.insuranceClaims.size).toBe(0);
  });
});

describe.each(["ID", "US"] as const)("running %s world", (country) => {
  afterEach(() => { configureCountry("ID"); });
  it("files each claim once, collects each share once and takes in no more than it billed", () => {
    configureCountry(country);
    let w = createWorld(50, undefined, 7);
    const filings = new Map<string, number>(), collections = new Map<string, number>(), claims = new Map<string, InsuranceClaim>();
    let received = 0, prunedClaims = 0;
    for (let i = 0; i < 2000; i++) {
      const before = w.state;
      w = step(w);
      for (const [id, c] of w.state.insuranceClaims) {
        if (!before.insuranceClaims.has(id)) filings.set(id, (filings.get(id) ?? 0) + 1);
        claims.set(id, c);
      }
      for (const id of before.insuranceClaims.keys()) if (!w.state.insuranceClaims.has(id)) prunedClaims++;
      for (const [id, p] of w.state.payments) {
        if (before.payments.has(id)) continue;
        collections.set(p.encounterId, (collections.get(p.encounterId) ?? 0) + 1);
        received += p.amount;
      }
    }
    expect(prunedClaims).toBeGreaterThan(0);
    expect(collections.size).toBeGreaterThan(20);
    expect(Math.max(...filings.values())).toBe(1);
    expect(Math.max(...collections.values())).toBe(1);
    let billed = 0;
    for (const c of claims.values()) { billed += c.totalCharges; if (c.status === "paid") received += c.coveredAmount; }
    expect(received).toBeLessThanOrEqual(billed);
  }, 120_000);
});
