/** US worlds code charts by MS-DRG, never INA-CBG, and take their fallback payer from the US pack. */
import { describe, it, expect, afterEach } from "vitest";
import fs from "node:fs";
import { createWorld, step } from "../src/engine/world.js";
import { configureCountry } from "../src/locale/configure-country.js";
import { getPayerAssigner } from "../src/engine/billing/registry.js";
import { assignDrg, validateIcdCode, aiCoderHandler } from "../src/engine/ai-coder.js";
import { billingHandler } from "../src/engine/finance.js";
import { reportFromRecord } from "../src/engine/scenario-money.js";
import { checkJrTrigger } from "../src/referral/jr-provenance.js";
import { EventQueue } from "../src/engine/event-queue.js";
import type { Encounter, MedicalChart } from "../src/patient/schema.js";
import type { HospitalState } from "../src/engine/state-store.js";
import { USClaimLifecycle, USCaseTariff, assignMsDrg, drgPayment } from "@deers-rock/adapter-us";

afterEach(() => { configureCountry("ID"); });

const facts = (o: Partial<Parameters<typeof assignDrg>[0]> = {}) => ({
  inpatient: true, encounterDxCode: "K80", chartProcedureCount: 0, chartProcedureNames: [] as string[],
  chartDiagnoses: [{ code: "I10", type: "primary" }, { code: "J96", type: "secondary" }], ...o,
});

/** A US world with one extra open chart on an encounter of the given type and diagnosis. */
function withChart(type: "inpatient" | "outpatient", dx: string): { state: HospitalState; id: string } {
  const w = createWorld(1, undefined, 3);
  const patientId = [...w.state.patients.keys()][0]!;
  const enc = { id: "ENC-T", patientId, type, status: "discharged", primaryDiagnosis: dx, startTime: 0, endTime: 60_000 } as unknown as Encounter;
  const chart: MedicalChart = {
    id: "CHART-ENC-T", encounterId: "ENC-T", patientId, status: "open", createdAt: 0, completedAt: null,
    diagnoses: [{ code: dx, name: dx, type: "primary" }], procedures: [], coder: null,
  };
  return { id: chart.id, state: { ...w.state, encounters: new Map([[enc.id, enc]]), medicalCharts: new Map([[chart.id, chart]]) } };
}
const clock = (rng: () => number) => ({ ...createWorld(1, undefined, 3).clock, tick: 3, rng });

describe("US case tariff", () => {
  it("F10, F11, T40 and K70 have no warning in the US and keep the INA-CBG one in Indonesia", () => {
    for (const code of ["F10", "F11", "T40", "K70"]) expect(validateIcdCode(code).warning).toBe("No INA-CBG tariff mapping");
    configureCountry("US");
    for (const code of ["F10", "F11", "T40", "K70"]) expect(validateIcdCode(code)).toEqual({ code, valid: true });
    expect(validateIcdCode("Z99.9")).toEqual({ code: "Z99.9", valid: true, warning: "No MS-DRG for this diagnosis in the US table" });
  });

  it("groups a stay exactly as its claim does, in dollars, without INA-CBG fields", () => {
    configureCountry("US");
    const claims = new USClaimLifecycle();
    for (const f of [facts(), facts({ encounterDxCode: null }), facts({ chartProcedureNames: ["Laparoscopic Cholecystectomy"], chartProcedureCount: 1 })]) {
      const claimDrg = claims.drgFor({ ...f, patientPrimaryDxCode: null } as never)!;
      expect(assignDrg(f)).toEqual({
        system: "MS-DRG", group: claimDrg.drg, severity: claimDrg.severity, weight: claimDrg.weight,
        amount: drgPayment(claimDrg), currency: "USD", description: claimDrg.description,
      });
    }
    expect(assignDrg(facts())!.group).toBe(assignMsDrg(["K80", "J96"], false)!.drg);
    expect(assignDrg(facts({ encounterDxCode: "Z99.9" }))).toBeNull();
    expect(assignDrg(facts({ inpatient: false }))).toBeNull(); // MS-DRGs are for inpatient stays
  });

  it.each([["inpatient", "I50", true], ["outpatient", "I50", false], ["inpatient", "Z99.9", false]] as const)(
    "an %s chart with %s is coded; group: %s", (type, dx, grouped) => {
      configureCountry("US");
      const { state, id } = withChart(type, dx);
      const chart = aiCoderHandler(state, clock(() => 0.1), new EventQueue()).medicalCharts.get(id)!;
      expect(chart.status).toBe("coded");
      expect(chart._drg !== undefined).toBe(grouped);
    });

  it("in Indonesia a chart without a group still stays open", () => {
    const { state, id } = withChart("inpatient", "Z99.9");
    expect(aiCoderHandler(state, clock(() => 0.1), new EventQueue()).medicalCharts.get(id)).toMatchObject({ status: "incomplete" });
  });

  it("no chart of a running US world carries INA-CBG", () => {
    configureCountry("US");
    let w = createWorld(50, undefined, 7);
    for (let i = 0; i < 600; i++) w = step(w); // later, coded charts are cleaned up
    const charts = [...w.state.medicalCharts.values()];
    expect(charts.filter(c => c._drg?.system === "MS-DRG").length).toBeGreaterThan(5);
    expect(JSON.stringify(charts)).not.toMatch(/CBG|cbg|Idr/);
  });

  it("the layout money model says it is not available", () => {
    const rec = { endTick: 0, bedsByClass: {}, ledger: [], arrivalTicks: [], arrivalDigest: "", divertedLog: [], stillQueued: 0 };
    expect(reportFromRecord(rec).marginIdr).toBe(0);
    configureCountry("US");
    expect(new USCaseTariff()).not.toHaveProperty("packageAmountIdr");
    expect(() => reportFromRecord(rec)).toThrow(/layout money model is not available for United States/);
  });
});

describe("payer rules come from the pack", () => {
  const claimPayer = () => {
    const { state } = withChart("outpatient", "S72");
    const charge = { id: "C1", encounterId: "ENC-T", patientId: "P", category: "lab", amount: 100, billedAt: 0, paid: false } as never;
    const coded = new Map([...state.medicalCharts].map(([k, c]) => [k, { ...c, status: "coded" as const }]));
    const out = billingHandler({ ...state, medicalCharts: coded, charges: new Map([["C1", charge]]) }, clock(() => 0.9), new EventQueue());
    return out.insuranceClaims.get("CLM-ENC-T")?.payer;
  };

  it("an encounter without a payer gets the country's fallback", () => {
    expect(claimPayer()).toBe("BPJS Kesehatan");
    configureCountry("US");
    expect(claimPayer()).toBe("Private Insurance");
  });

  it("traffic-accident incidents exist only where the pack has the scheme", () => {
    const enc = { primaryDiagnosis: "S72", patientId: "P", payer: "Jasa Raharja" };
    expect(checkJrTrigger(enc)).toBe("S72");
    configureCountry("US");
    expect(getPayerAssigner().trafficAccidentPayer).toBeUndefined();
    expect(checkJrTrigger(enc)).toBeNull();
    expect(checkJrTrigger({ primaryDiagnosis: "S72", patientId: "P" })).toBeNull();
  });
});

it("report.html shows the occupancy percentage as the API gives it", () => {
  const page = fs.readFileSync(new URL("../public/report.html", import.meta.url), "utf8");
  expect(page).toContain("${r.census.occupancyRate}%");
  expect(page).not.toMatch(/occupancyRate\s*\*/);
});
