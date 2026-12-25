/** Operations are keyed by our own neutral IDs, and every ID in use has a price in both countries. */
import { describe, it, expect } from "vitest";
import { PROCEDURES, surgeryResultHandler } from "../src/engine/surgery.js";
import { ICD_PROTOCOLS } from "../src/engine/clinical-knowledge.js";
import { SURGERY_PRICES } from "../src/engine/billing/indonesia-prices.js";
import { US_SURGERY_PRICES } from "../src/engine/billing/us-prices.js";
import { createWorld } from "../src/engine/world.js";
import { createClock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";

const ids = PROCEDURES.map(p => p.code);
const surgeryActions = ICD_PROTOCOLS.flatMap(p => p.actions.filter(a => a.type === "surgery").map(a => ({ icd: p.code, label: a.label, id: a.detail })));

describe("procedure IDs", () => {
  it("are unique and neutral: no five-digit number is left", () => {
    expect(new Set(ids).size).toBe(ids.length);
    const all = [...ids, ...Object.keys(SURGERY_PRICES), ...Object.keys(US_SURGERY_PRICES), ...surgeryActions.map(a => a.id ?? "")];
    expect(all.filter(id => /\d{5}|^\d{4}[A-Z]$/.test(id))).toEqual([]);
    for (const id of ids) expect(id).toMatch(/^PROC-[A-Z]+(-[A-Z]+)*$/);
  });

  it("have an Indonesian and a US price, and no price is orphaned", () => {
    expect(Object.keys(SURGERY_PRICES).sort()).toEqual([...ids].sort());
    expect(Object.keys(US_SURGERY_PRICES).sort()).toEqual([...ids].sort());
  });

  it("are used by every protocol surgery action", () => {
    expect(surgeryActions.length).toBeGreaterThan(0);
    // Known gap: the cataract operation is not in PROCEDURES, so it is billed at the flat surgery rate.
    // Exact on purpose: remove the entry when the operation gets an ID.
    expect(surgeryActions.filter(a => !ids.includes(a.id ?? ""))).toEqual([{ icd: "H25", label: "Phacoemulsification", id: "cataract_surgery" }]);
  });

  it("belong to the operation the protocol names", () => {
    const nameOf = new Map(PROCEDURES.map(p => [p.code, p.name]));
    for (const a of surgeryActions.filter(a => nameOf.has(a.id ?? ""))) expect(nameOf.get(a.id!)).toBe(a.label);
    expect(surgeryActions.find(a => a.icd === "S72")?.id).toBe("PROC-THA");
  });

  it("resolve by name when an older snapshot holds an ID that no longer exists", () => {
    const s = createWorld(5, undefined, 2).state;
    s.surgeryOrders = new Map([["S1", { id: "S1", encounterId: "E", patientId: "P", procedureCode: "OLD-ID", procedureName: "Total Knee Arthroplasty", status: "scheduled" }]]) as never;
    s.medicalCharts = new Map([["C", { id: "C", encounterId: "E", procedures: [], diagnoses: [] }]]) as never;
    s.charges = new Map();
    const out = surgeryResultHandler(s, { ...createClock(60, 2), tick: 5, rng: () => 0 }, new EventQueue());
    expect([...out.charges.values()]).toMatchObject([{ code: "PROC-TKA", unitPrice: SURGERY_PRICES["PROC-TKA"] }]);
    expect(out.medicalCharts.get("C")!.procedures[0]!.code).toBe("81.54");
  });
});
