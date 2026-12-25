/** Regression tests for the PR 8 code review findings (2026-12-24). */
import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createWorld, runWorld, step, resumeWorld } from "../src/engine/world.js";
import { closeJournal, loadNearestSnapshot, saveSnapshot } from "../src/engine/journal.js";
import { countersFromState } from "../src/engine/world-counters.js";
import { surgeryResultHandler } from "../src/engine/surgery.js";
import { appointmentHandler } from "../src/engine/appointment-scheduling.js";
import { createClock } from "../src/engine/clock.js";
import { reportFromRecord, runRecord, type RunRecord } from "../src/engine/scenario-money.js";
import { respiratoryTherapyType } from "../src/engine/ai-doctor.js";
import { ICD_PROTOCOLS } from "../src/engine/clinical-knowledge.js";
import { US_PROTOCOL_OVERRIDES } from "../src/locale/us-protocols.js";
import { US_SPECIALTY_CONSULT_FEES } from "../src/engine/billing/us-prices.js";
import { THERAPIES } from "../src/engine/respiratory.js";
import { assignMsDrg } from "../src/engine/billing/us-drg.js";
import { USClaimLifecycle } from "../src/engine/billing/us-claims.js";
import type { ClaimContext } from "../src/engine/billing/contracts.js";
import type { EdTriage } from "../src/patient/schema.js";
import { EventQueue } from "../src/engine/event-queue.js";
import { apiRoutes } from "../src/api/rest.js";

let dir: string | undefined;
const db = () => { dir = mkdtempSync(path.join(tmpdir(), "dr-pr8-")); return path.join(dir, "j.db"); };
afterEach(() => { closeJournal(); if (dir) rmSync(dir, { recursive: true, force: true }); dir = undefined; });

describe("resume", () => {
  it("continues the saved ID counters and coder profiles", () => {
    const p = db();
    const w = runWorld(createWorld(30, p, 42), 100);
    const resumed = resumeWorld(loadNearestSnapshot(100).state!, 100, p);
    expect(w.counters!.patient).toBeGreaterThanOrEqual(30);
    expect(resumed.counters).toEqual(w.counters);
    const before = JSON.stringify(resumed.counters!.coderProfiles);
    const live = runWorld(w, 90), again = runWorld(resumed, 90);
    expect(again.counters!.coderProfiles).toEqual(live.counters!.coderProfiles);
    expect(JSON.stringify(again.counters!.coderProfiles)).not.toBe(before); // still learning
  });

  it("does not take a respiratory order (RT-<tick>-<patient>) for a radiotherapy plan (RT-<n>)", () => {
    const s = createWorld(5, undefined, 1).state;
    s.respiratoryOrders = new Map([["RT-900-PAT-0001", { id: "RT-900-PAT-0001" }]]) as never;
    s._radiotherapy = { ...s._radiotherapy, plans: new Map([["RT-3", { id: "RT-3" }]]) } as never;
    expect(countersFromState(s).rtPlan).toBe(3);
  });

  it("without saved counters, continues after every ID in the state", () => {
    const p = db();
    const w = runWorld(createWorld(30, p, 42), 300);
    saveSnapshot(301, w.state, w.queue); // no counters, like an older snapshot
    const c = resumeWorld(loadNearestSnapshot(301).state!, 301, p).counters!;
    for (const k of ["patient", "agent", "micro", "pathology", "charge", "bbUnit"] as const) {
      // Not above the live counter: IDs of pruned or renamed records can not be seen in the state.
      expect(c[k], k).toBeGreaterThan(0);
      expect(c[k], k).toBeLessThanOrEqual(w.counters![k]);
    }
    const pat = (n: number) => `PAT-${String(n).padStart(4, "0")}`;
    expect(w.state.patients.has(pat(c.patient))).toBe(true);
    expect(w.state.patients.has(pat(c.patient + 1))).toBe(false);
    expect(w.state._microbiology.orders.has(`MICRO-${c.micro}`)).toBe(true);
    expect(w.state._microbiology.orders.has(`MICRO-${c.micro + 1}`)).toBe(false);
    expect(countersFromState(w.state)).toEqual(c);
  });

  it("a scenario world keeps its demand state and layout", () => {
    const p = db();
    const layout = { wards: [{ ward: "A", building: "X", roomClass: "kelas-3" as const, beds: 20, bedsPerRoom: 4, specialties: "general" as const }] };
    const w = runWorld(createWorld(10, p, 7, layout as never, { arrivalsPerDay: 200 }), 100);
    expect(w.state._demand!.arrived).toBeGreaterThan(0);
    const r = resumeWorld(loadNearestSnapshot(100).state!, 100, p);
    expect(r.state._demand).toEqual(w.state._demand);
    expect(r.state._layout).toEqual(w.state._layout);
    expect(() => runRecord(step(r).state)).not.toThrow();
  });
});

describe("same-tick ED discharges", () => {
  it("draw independently of each other", () => {
    let differ = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const w = createWorld(10, undefined, seed);
      const [a, b] = Array.from(w.state.patients.keys());
      const triage = (id: string, patientId: string) => ({ id, encounterId: `E-${id}`, patientId, acuity: 3, disposition: null, triagedAt: 0, dischargedAt: null }) as unknown as EdTriage;
      w.state.edTriages = new Map([["T1", triage("T1", a!)], ["T2", triage("T2", b!)]]);
      w.queue.schedule("ed_discharge", 1, {});
      w.queue.schedule("ed_discharge", 1, {});
      const t = step(w).state.edTriages;
      if (t.get("T1")!.disposition !== t.get("T2")!.disposition) differ++;
    }
    expect(differ).toBeGreaterThan(3);
    expect(differ).toBeLessThan(17);
  });
});

describe("follow-up check-in", () => {
  it("does not overwrite a visit of the same patient on the same tick", () => {
    const w = createWorld(5, undefined, 3);
    const pat = Array.from(w.state.patients.values())[0]!;
    const clock = { ...createClock(60, 3), tick: 1200, hospitalTimeMs: 1200 * 60_000, rng: () => 0 };
    const id = `POLI-1200-${pat.id}`;
    const walkIn = { id, patientId: pat.id, type: "outpatient" as const, startTime: clock.hospitalTimeMs, endTime: null, status: "active" as const, payer: "Self-pay" as const, primaryDiagnosis: "J06" };
    w.state.encounters = new Map([[id, walkIn]]);
    (w.state as any)._appointmentState = { counter: 1, appointments: new Map([["APT-0000", { id: "APT-0000", patientId: pat.id, encounterId: "ENC-X", poli: "POLI-PD", scheduledTick: 1200, actualTick: null, status: "scheduled", doctorId: null, icdCode: "I10" }]]) };
    const s = appointmentHandler(w.state, clock, new EventQueue());
    expect(s.encounters.get(id)).toEqual(walkIn);
    expect(Array.from(s.encounters.values()).map(e => e.primaryDiagnosis).sort()).toEqual(["I10", "J06"]);
  });
});

describe("refit closures in the money report", () => {
  const rec = (closures: RunRecord["closures"]): RunRecord => ({ endTick: 20 * 1440, bedsByClass: { "kelas-3": 10 }, ledger: [], arrivalTicks: [], arrivalDigest: "", divertedLog: [], stillQueued: 0, closures });
  const open = (c: RunRecord["closures"]) => reportFromRecord(rec(c), { warmupTicks: 0 }).availableBedDays;
  const day = 1440;
  it("overlapping closures of one class are not added up", () => {
    const five = { roomClass: "kelas-3" as const, beds: 5, fromTick: 0, toTick: 10 * day };
    expect(open([five])).toBeCloseTo(150, 6);
    expect(open([five, five])).toBeCloseTo(150, 6);
    expect(open([five, { ...five, beds: 8, fromTick: 5 * day, toTick: 15 * day }])).toBeCloseTo(200 - 25 - 80, 6);
    expect(open([five, { ...five, fromTick: 10 * day, toTick: 12 * day }])).toBeCloseTo(140, 6);
  });
});

describe("respiratory and consult protocol details", () => {
  const all = [...ICD_PROTOCOLS.flatMap(p => p.actions), ...Object.values(US_PROTOCOL_OVERRIDES).flat()];
  it("every respiratory action resolves to a real therapy type", () => {
    const types = new Set(THERAPIES.map(t => t.type));
    const resp = all.filter(a => a.type === "respiratory");
    expect(resp.length).toBeGreaterThan(10);
    for (const a of resp) {
      const t = respiratoryTherapyType(a);
      expect(types.has(t), a.label).toBe(true);
      if (a.label === "Oxygen therapy") expect(t).toBe("oxygen");
    }
    expect(respiratoryTherapyType({ label: "Non-invasive ventilation", detail: "NIV" })).toBe("CPAP");
    expect(respiratoryTherapyType({ label: "Ventilator support", detail: "ventilator" })).toBe("ventilator");
    expect(respiratoryTherapyType({ label: "Chest physiotherapy", detail: "airway_clearance" })).toBe("chest-PT");
  });
  it("a run orders and charges only real therapy types", () => {
    const types = new Set<string>(THERAPIES.map(t => t.type));
    const w = runWorld(createWorld(40, undefined, 7), 1000);
    const codes = Array.from(w.state.charges.values()).filter(c => c.category === "respiratory").map(c => c.code);
    expect(codes.length).toBeGreaterThan(0);
    expect(codes.filter(c => !types.has(c!))).toEqual([]);
  });
  it("US protocol consults have a specialty fee", () => {
    for (const a of Object.values(US_PROTOCOL_OVERRIDES).flat()) if (a.type === "consult") expect(US_SPECIALTY_CONSULT_FEES[a.detail!], a.detail).toBeGreaterThan(0);
  });
});

describe("US claims", () => {
  const L = new USClaimLifecycle();
  const ctx = (o: Partial<ClaimContext>): ClaimContext => ({
    claimId: "C", encounterId: "E", patientId: "P", payerType: "Medicare", tick: 1, totalCharges: 100_000, patientPrimaryDxCode: "I50",
    chartDiagnoses: [{ code: "I50", type: "primary" }], inpatient: true, encounterDxCode: null, chartProcedureCount: 0, chartProcedureNames: [],
    billedProcedureChargeCount: 0, chartCoded: true, encounterDurationTicks: 0, existingDenialCode: null, coveredAmount: 0, ...o,
  });
  it("a clinic visit is paid as a share of charges without the inpatient deductible", () => {
    const d = L.buildClaim(ctx({ inpatient: false, totalCharges: 900 }));
    expect(d.coveredAmount).toBeCloseTo(216, 2); // 900 x 0.30 allowed, 80 % paid
    expect(d.patientResponsibility).toBeCloseTo(54, 2);
  });
  it("only a matching procedure gives the surgical DRG", () => {
    const drg = (dx: string, name: string) => L.drgFor(ctx({ encounterDxCode: dx, chartDiagnoses: [{ code: dx, type: "primary" }], chartProcedureCount: 1, chartProcedureNames: [name] }))!;
    expect(drg("I21", "Breast Mass Excision").drg).toBe("282");
    expect(drg("K80", "Breast Mass Excision").surgical).toBe(false);
    expect(drg("K80", "Laparoscopic Cholecystectomy").drg).toBe("419");
    expect(drg("S72", "Total Hip Arthroplasty").drg).toBe("522");
  });
  it("the admission diagnosis is the principal one; the chart primary becomes secondary", () => {
    const chartDiagnoses = [{ code: "E11", type: "primary" }, { code: "I50", type: "secondary" }];
    expect(L.drgFor(ctx({ encounterDxCode: "I50", chartDiagnoses }))!.drg).toBe("292"); // E11 is a CC
  });
  it("D25 without surgery is medical; DRG 811 needs an MCC", () => {
    expect(assignMsDrg(["D25"], false)).toMatchObject({ drg: "761", surgical: false });
    expect(assignMsDrg(["D25"], true)).toMatchObject({ drg: "743", surgical: true });
    expect(assignMsDrg(["D64", "I50"], false)!.drg).toBe("812");
    expect(assignMsDrg(["D64", "J96"], false)!.drg).toBe("811");
  });
  it("T20 is the non-extensive burn DRG, also with an MCC", () => {
    for (const dx of [["T20"], ["T20", "J18"]]) expect(assignMsDrg(dx, false)).toMatchObject({ drg: "935", weight: 2.06 });
  });
});

describe("GET /api/coders", () => {
  it("shows the running world's coder profiles", () => {
    const w = createWorld(10, undefined, 5);
    w.counters!.coderProfiles = [{ name: "X", specialty: "general", baseAccuracy: 0.8, accuracy: 0.9, casesProcessed: 7, correctAssignments: 6, icdPrefixes: ["A"] }];
    let body = "";
    const res = { writeHead() { return res; }, setHeader() {}, end(s: string) { body = s; } } as any;
    apiRoutes({ method: "GET", headers: {}, url: "/api/coders" } as any, res, w, new URL("http://localhost/api/coders"));
    expect(JSON.parse(body).coders).toEqual([{ name: "X", specialty: "general", accuracy: 0.9, casesProcessed: 7 }]);
  });
});

describe("procedures on the chart", () => {
  it("keeps an arthroplasty that shares its code with a charted cholecystectomy", () => {
    const s = createWorld(5, undefined, 2).state;
    const order = (id: string, procedureName: string) => [id, { id, encounterId: "E", patientId: "P", procedureCode: "PROC-CHOLE", procedureName, status: "scheduled" }];
    s.surgeryOrders = new Map([order("S1", "Laparoscopic Cholecystectomy"), order("S2", "Total Hip Arthroplasty")] as never);
    s.medicalCharts = new Map([["C", { id: "C", encounterId: "E", procedures: [], diagnoses: [] }]]) as never;
    const out = surgeryResultHandler(s, { ...createClock(60, 2), tick: 5, rng: () => 0 }, new EventQueue());
    expect(out.medicalCharts.get("C")!.procedures.map(p => p.name)).toEqual(["Laparoscopic Cholecystectomy", "Total Hip Arthroplasty"]);
  });
});
