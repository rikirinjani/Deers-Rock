/**
 * Radiotherapy: one session per working day, each billed on its own visit; claims wait for open orders; short visits
 * get the administration fee.
 */
import { describe, it, expect, afterEach } from "vitest";
import { createClock, type Clock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";
import { createState, type HospitalState } from "../src/engine/state-store.js";
import { generatePatientPool } from "../src/patient/generator.js";
import { radiotherapyHandler, radiotherapySlotTick, type RtPlan } from "../src/engine/radiotherapy.js";
import { billingHandler } from "../src/engine/finance.js";
import { outcomeHandler } from "../src/engine/outcome-tracker.js";
import { lastEncounterEndTicks } from "../src/engine/markov.js";
import { createWorld, runWorld } from "../src/engine/world.js";
import { shiftAt } from "../src/agent/roster.js";
import { IndonesiaClaimLifecycle } from "@deers-rock/adapter-indonesia";
import { configureCountry } from "../src/locale/configure-country.js";
import type { Encounter, LabOrder, Patient } from "../src/patient/schema.js";

const MS = 60_000;
const DAY = 1440;
const q = new EventQueue();

function at(tick: number, draw = 0.1): Clock {
  const clock = createClock(60, 1);
  clock.tick = tick;
  clock.hospitalTimeMs = tick * MS;
  clock.rng = () => draw;
  return clock;
}

const enc = (patientId: string, over: Partial<Encounter> = {}): Encounter =>
  ({ id: "ED-1", patientId, type: "outpatient", startTime: 0, endTime: null, status: "active", payer: "BPJS Kesehatan", ...over });

function cancerWorld(code = "C50", over: Partial<Encounter> = {}): { state: HospitalState; patient: Patient } {
  const p = generatePatientPool(1)[0]!;
  const patient: Patient = { ...p, morgueId: null, diagnoses: [
    { ...p.diagnoses[0]!, code: "I10", name: "Hypertension", active: true }, { ...p.diagnoses[0]!, code, name: "Cancer", active: true },
  ] };
  const state = createState([patient]);
  state.encounters.set(over.id ?? "ED-1", enc(patient.id, over));
  return { state, patient };
}

const close = (s: HospitalState, id: string, tick: number): HospitalState =>
  ({ ...s, encounters: new Map(s.encounters).set(id, { ...s.encounters.get(id)!, status: "discharged", endTime: tick * MS }) });

function run(s: HospitalState, from: number, to: number): HospitalState {
  for (let t = from; t <= to; t += 5) s = radiotherapyHandler(s, at(t), q);
  return s;
}

const plans = (s: HospitalState): RtPlan[] => s._radiotherapy.plans;
const visits = (s: HospitalState) => [...s.encounters.values()].filter(e => e.sessionOf === "radiotherapy");
const rtCharges = (s: HospitalState) => [...s.charges.values()].filter(c => c.category === "radiotherapy");

afterEach(() => { configureCountry("ID"); });

describe("radiotherapy course", () => {
  it("slots fall on Monday to Friday between 08:00 and 14:00, in both countries", () => {
    for (const country of ["ID", "US"] as const) {
      configureCountry(country);
      for (let t = 0; t < 21 * DAY; t += 333) for (const slot of [1, 17, 40]) {
        const s = radiotherapySlotTick(t, slot);
        expect(s).toBeGreaterThanOrEqual(t);
        expect(shiftAt(s).dayOfWeek).toBeLessThan(5);
        const minute = (18 * 60 + s) % DAY;
        expect(minute).toBeGreaterThanOrEqual(8 * 60);
        expect(minute).toBeLessThan(14 * 60);
      }
    }
  });

  it("gives 28 sessions on 28 different working days, each with one charge on its own closed visit", () => {
    const { state, patient } = cancerWorld();
    let s = radiotherapyHandler(state, at(5), q);
    expect(plans(s)).toHaveLength(1);
    expect(rtCharges(s)).toHaveLength(0);
    s = run(close(s, "ED-1", 7), 10, 45 * DAY);
    const plan = plans(s)[0]!;
    expect(plans(s)).toHaveLength(1);
    expect(plan).toMatchObject({ status: "completed", fractionsDelivered: 28 });
    expect(s._radiotherapy.fractions).toHaveLength(28);
    const days = s._radiotherapy.fractions.map(f => Math.floor((f.deliveredAt / MS + 18 * 60) / DAY));
    expect(new Set(days).size).toBe(28);
    for (const f of s._radiotherapy.fractions) expect(shiftAt(f.deliveredAt / MS).dayOfWeek).toBeLessThan(5);
    expect(days[27]! - days[0]!).toBeGreaterThanOrEqual(37);
    expect(days[27]! - days[0]!).toBeLessThanOrEqual(39);
    expect(s._radiotherapy.fractions[0]!.deliveredAt / MS - 5).toBeGreaterThanOrEqual(DAY);

    expect(visits(s)).toHaveLength(28);
    for (const v of visits(s)) {
      expect(v).toMatchObject({ type: "outpatient", status: "discharged", patientId: patient.id, payer: "BPJS Kesehatan", primaryDiagnosis: "C50" });
      expect(v.endTime! - v.startTime).toBe(15 * MS);
      expect(rtCharges(s).filter(c => c.encounterId === v.id)).toHaveLength(1);
      const chart = s.medicalCharts.get(`CHART-${v.id}`)!;
      expect(chart.procedures).toMatchObject([{ code: "92.24", name: "Radiotherapy (external_beam)" }]);
      expect(chart.diagnoses).toMatchObject([{ code: "C50", type: "primary" }]);
    }
    expect(rtCharges(s)).toHaveLength(28);
    expect(rtCharges(s).some(c => c.encounterId === "ED-1")).toBe(false);
  });

  it("bills a session during an inpatient stay to that stay and documents it once", () => {
    const { state, patient } = cancerWorld("C50", { id: "ENC-1", type: "inpatient" });
    state.medicalCharts.set("CHART-ENC-1", { id: "CHART-ENC-1", encounterId: "ENC-1", patientId: patient.id, status: "open", createdAt: 0, completedAt: null, diagnoses: [], procedures: [], coder: null });
    const s = run(state, 5, 4 * DAY);
    expect(rtCharges(s).length).toBeGreaterThanOrEqual(2);
    expect(rtCharges(s).every(c => c.encounterId === "ENC-1")).toBe(true);
    expect(visits(s)).toHaveLength(0);
    expect(s.medicalCharts.get("CHART-ENC-1")!.procedures).toHaveLength(1);
    expect(state.medicalCharts.get("CHART-ENC-1")!.procedures).toHaveLength(0);
  });

  it("stops for a patient who died or is gone", () => {
    for (const gone of [true, false]) {
      const { state, patient } = cancerWorld();
      let s = close(radiotherapyHandler(state, at(5), q), "ED-1", 7);
      const patients = new Map(s.patients);
      if (gone) patients.delete(patient.id); else patients.set(patient.id, { ...patient, morgueId: "MORGUE-1" });
      s = run({ ...s, patients }, 10, 5 * DAY);
      expect(plans(s)[0]!.status).toBe("paused");
      expect(rtCharges(s)).toHaveLength(0);
    }
  });

  it("starts no second course after the first one is completed", () => {
    const { state } = cancerWorld("C61"); // brachytherapy, 3 fractions; the visit stays open
    const s = run(state, 5, 15 * DAY);
    expect(plans(s)).toHaveLength(1);
    expect(plans(s)[0]).toMatchObject({ status: "completed", fractionsDelivered: 3 });
  });

  it("continues a plan from an older snapshot by working day, with the payer of its visit", () => {
    const { state, patient } = cancerWorld("C50", { status: "discharged", endTime: 7 * MS, payer: "Self-pay" });
    state._radiotherapy = { ...state._radiotherapy, plans: [{
      id: "RT-4", encounterId: "ED-1", patientId: patient.id, diagnosis: "Cancer", modality: "external_beam", fractionsPlanned: 28,
      fractionsDelivered: 26, dosePerFractionGy: 1.8, totalDoseGy: 50.4, status: "in_progress", plannedAt: 0, startedAt: 5 * MS, completedAt: null,
      radiationOncologistId: null, physicistId: null, therapistId: null,
    }] };
    const first = radiotherapyHandler(state, at(100), q);
    expect(rtCharges(first)).toHaveLength(0);
    const s = run(first, 105, 8 * DAY);
    expect(plans(s)[0]).toMatchObject({ status: "completed", fractionsDelivered: 28, startedAt: 5 * MS });
    expect(visits(s).map(v => [v.id, v.payer])).toEqual([["RTV-4-27", "Self-pay"], ["RTV-4-28", "Self-pay"]]);
  });

  it("returns the same maps when there is no session, and never changes its input", () => {
    const { state } = cancerWorld();
    const s = radiotherapyHandler(state, at(5), q);
    expect(s.charges).toBe(state.charges);
    expect(s.encounters).toBe(state.encounters);
    expect(s.medicalCharts).toBe(state.medicalCharts);
    const due = plans(s)[0]!.nextSessionTick!;
    const before = [s.charges.size, s.encounters.size, s.medicalCharts.size, plans(s)[0]!.fractionsDelivered];
    radiotherapyHandler(s, at(due), q);
    expect([s.charges.size, s.encounters.size, s.medicalCharts.size, plans(s)[0]!.fractionsDelivered]).toEqual(before);
  });

  it("a session is no outcome and does not count as the patient's last visit", () => {
    const { state, patient } = cancerWorld();
    let s = run(close(radiotherapyHandler(state, at(5), q), "ED-1", 7), 10, 4 * DAY);
    expect(visits(s).length).toBeGreaterThan(0);
    s = outcomeHandler(s, at(4 * DAY), q);
    expect(s._outcomeRecords.map(r => r.encounterId)).toEqual(["ED-1"]);
    expect(lastEncounterEndTicks(s).get(patient.id)).toBe(7);
  });
});

describe("claims", () => {
  const lab = (status: LabOrder["status"]): LabOrder => ({
    id: "LAB-1", encounterId: "ED-1", patientId: "P", testName: "CBC", testCode: "CBC", status, result: null, referenceRange: "", unit: "", orderedAt: 0, resultedAt: null,
  });
  const closed = { status: "discharged" as const, endTime: 7 * MS, payer: "Self-pay" as const };

  it("a claim waits for an open order, and for one day at most", () => {
    const { state } = cancerWorld("C50", closed);
    state.labOrders.set("LAB-1", lab("processing"));
    expect(billingHandler(state, at(10), q).insuranceClaims.size).toBe(0);
    expect(billingHandler(state, at(7 + DAY), q).insuranceClaims.size).toBe(0);
    expect(billingHandler(state, at(8 + DAY), q).insuranceClaims.size).toBe(1);
    const done = { ...state, labOrders: new Map([["LAB-1", lab("resulted")]]) };
    expect(billingHandler(done, at(10), q).insuranceClaims.size).toBe(1);
  });

  it("a short visit gets one administration fee, a filed one none, a session none", () => {
    const fees = (s: HospitalState) => [...s.charges.values()].filter(c => c.category === "administration").length;
    const short = billingHandler(cancerWorld("C50", closed).state, at(10), q);
    expect(fees(short)).toBe(1);
    expect(short.insuranceClaims.size).toBe(1);
    expect(fees(billingHandler({ ...short, charges: new Map(), insuranceClaims: new Map() }, at(15), q))).toBe(0);
    expect(fees(billingHandler(cancerWorld("C50", { ...closed, claimFiledAt: 1 }).state, at(10), q))).toBe(0);
    expect(fees(billingHandler(cancerWorld("C50", { ...closed, sessionOf: "radiotherapy" }).state, at(10), q))).toBe(0);
  });

  it("BPJS pays a session at its session price, not the case tariff", () => {
    const lc = new IndonesiaClaimLifecycle();
    const ctx = {
      claimId: "CLM-RTV-1-1", encounterId: "RTV-1-1", patientId: "P", payerType: "BPJS Kesehatan" as const, tick: 10, totalCharges: 800_000,
      patientPrimaryDxCode: "C50", chartDiagnoses: [{ code: "C32", type: "primary" as const }], inpatient: false, encounterDxCode: "C32",
      chartProcedureCount: 1, chartProcedureNames: ["Radiotherapy (electron)"], billedProcedureChargeCount: 1, chartCoded: true,
      encounterDurationTicks: 15, existingDenialCode: null, coveredAmount: 0,
    };
    let draws = 0;
    const rng = () => { draws++; return 0.1; };
    expect(lc.buildClaim({ ...ctx, perSession: true }, rng)).toMatchObject({ billedAmount: 800_000, coveredAmount: 800_000, patientResponsibility: 0, deferredDenial: null });
    expect(draws).toBe(lc.rngDrawsPerBuild({ ...ctx, perSession: true }));
    draws = 0;
    expect(lc.verify({ ...ctx, perSession: true }, rng).status).toBe("paid");
    expect(draws).toBe(lc.rngDrawsPerVerification({ ...ctx, perSession: true }));
    expect(lc.buildClaim(ctx, rng).billedAmount).toBeGreaterThan(5_000_000);
  });
});

describe("a full run", () => {
  it("has no radiotherapy charge on a visit that had already closed, and at most one session per patient and day", () => {
    const s = runWorld(createWorld(50, undefined, 30), 5 * DAY).state;
    expect(s._radiotherapy.fractions.length).toBeGreaterThan(0);
    const byPlanDay = s._radiotherapy.fractions.map(f => `${f.planId}:${Math.floor((f.deliveredAt / MS + 18 * 60) / DAY)}`);
    expect(new Set(byPlanDay).size).toBe(byPlanDay.length);
    for (const c of rtCharges(s)) {
      const e = s.encounters.get(c.encounterId);
      if (e && e.endTime !== null) expect(c.billedAt).toBeLessThanOrEqual(e.endTime);
    }
  }, 300_000);
});
