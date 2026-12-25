/** Charts carry the ICD-9 code of an operation, whether the chart or the operation came first, and each operation once. */
import { describe, it, expect } from "vitest";
import { PROCEDURES, surgeryResultHandler } from "../src/engine/surgery.js";
import { medicalRecordsHandler } from "../src/engine/medical-records.js";
import { createWorld, runWorld } from "../src/engine/world.js";
import { createClock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";
import type { HospitalState } from "../src/engine/state-store.js";

type Op = { code: string; name: string; status?: "completed" | "scheduled" };
const clock = () => ({ ...createClock(60, 2), tick: 5, rng: () => 0.99 });

/** One patient with one encounter, no chart yet, and the given operations. */
function stateWith(...ops: Op[]): HospitalState {
  const s = createWorld(1, undefined, 2).state;
  const patientId = [...s.patients.keys()][0]!;
  s.encounters = new Map([["E", { id: "E", patientId, type: "inpatient", startTime: 0, endTime: null, status: "active", payer: "Self-pay" }]]) as never;
  s.medicalCharts = new Map();
  s.surgeryOrders = new Map(ops.map((o, i) => [`S${i}`, {
    id: `S${i}`, encounterId: "E", patientId, procedureName: o.name, procedureCode: o.code, status: o.status ?? "completed",
    surgeon: "X", scheduledAt: 0, completedAt: o.status === "scheduled" ? null : 60_000, notes: null,
  }])) as never;
  return s;
}
const charted = (s: HospitalState) => s.medicalCharts.get("CHART-E")!.procedures.map(p => `${p.code} ${p.name}`);
const record = (s: HospitalState) => medicalRecordsHandler(s, clock(), new EventQueue());
const operate = (s: HospitalState) => surgeryResultHandler(s, clock(), new EventQueue());

const CHOLE = { code: "PROC-CHOLE", name: "Laparoscopic Cholecystectomy" };
const HIP = { code: "PROC-THA", name: "Total Hip Arthroplasty" };

describe("procedure codes on the chart", () => {
  it("are ICD-9 for every known operation when the chart is made after it", () => {
    expect(charted(record(stateWith(...PROCEDURES)))).toEqual(PROCEDURES.map(p => `${p.icd9Code} ${p.name}`));
  });

  it("are found by name for an ID that no longer exists, and kept for an operation without one", () => {
    expect(charted(record(stateWith({ ...HIP, code: "OLD-ID" }, { code: "cataract_surgery", name: "Phacoemulsification" }))))
      .toEqual(["81.51 Total Hip Arthroplasty", "cataract_surgery Phacoemulsification"]);
  });

  it("list the same operation once, before and after the chart is made", () => {
    expect(charted(record(stateWith(CHOLE, CHOLE)))).toEqual(["51.23 Laparoscopic Cholecystectomy"]);
    expect(charted(operate(record(stateWith(CHOLE, { ...CHOLE, status: "scheduled" }))))).toEqual(["51.23 Laparoscopic Cholecystectomy"]);
  });

  it("do not repeat an operation that an older chart holds under an internal ID", () => {
    const s = record(stateWith({ ...CHOLE, status: "scheduled" }));
    const chart = s.medicalCharts.get("CHART-E")!;
    s.medicalCharts = new Map([["CHART-E", { ...chart, procedures: [{ ...CHOLE, date: 0 }] }]]);
    expect(charted(operate(s))).toEqual(["PROC-CHOLE Laparoscopic Cholecystectomy"]);
  });

  it("keep two different operations, also when they share a code", () => {
    expect(charted(operate(record(stateWith(CHOLE, { ...HIP, status: "scheduled" })))))
      .toEqual(["51.23 Laparoscopic Cholecystectomy", "81.51 Total Hip Arthroplasty"]);
    const shared = { code: CHOLE.code, name: HIP.name };
    expect(charted(record(stateWith(CHOLE, shared)))).toHaveLength(2);
    expect(charted(operate(record(stateWith(CHOLE, { ...shared, status: "scheduled" }))))).toHaveLength(2);
  });

  it("hold in a full run: no internal ID and no repeated operation", () => {
    const charts = [...runWorld(createWorld(40, undefined, 7), 300).state.medicalCharts.values()].filter(c => c.procedures.length > 0);
    expect(charts.length).toBeGreaterThan(0);
    for (const c of charts) {
      expect(c.procedures.filter(p => p.code.startsWith("PROC-"))).toEqual([]);
      expect(new Set(c.procedures.map(p => p.name)).size).toBe(c.procedures.length);
    }
  });
});
