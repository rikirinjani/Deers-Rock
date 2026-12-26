/** US worlds show US wording, currency and record systems; Indonesian worlds keep theirs; the simulation itself does not change. */
import { describe, it, expect, afterEach } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createWorld, step, type World } from "../src/engine/world.js";
import { configureCountry, type Country } from "../src/locale/configure-country.js";
import { getIdentityLocale, getReferralNetwork, getShiftSchedule } from "../src/locale/registry.js";
import { apiRoutes } from "../src/api/rest.js";
import { buildFhirBundle } from "../src/engine/fhir-export.js";
import { recordDischargePlan, getDischargePlans } from "../src/engine/discharge-planning.js";
import { initAmbulanceState } from "../src/referral/ambulance.js";
import { summarizeAgentHealth, FATIGUE_WARN, FATIGUE_CRITICAL } from "../src/agent/system.js";
import { ICD_PROTOCOLS } from "../src/engine/clinical-knowledge.js";
import { SCENARIO_DEFS } from "../src/engine/scenario.js";
import { STANDARD_SCENARIOS } from "../src/timeline/engine.js";
import type { Encounter } from "../src/patient/schema.js";

const LEFTOVER = /Makassar|Puskesmas|Lebaran|\bRp\b|IDR|BPJS|go\.id|Kontrol|kelas|sakit berat|Sembuh|Meninggal|Wijaya|Santoso|Kusuma|Hidayat|Pratama/;

function world(country: Country, ticks: number, seed = 7): World {
  configureCountry(country);
  let w = createWorld(50, undefined, seed);
  for (let i = 0; i < ticks; i++) w = step(w);
  return w;
}

function get(w: World, path: string): { status: number; body: string } {
  let body = "";
  const res = { statusCode: 200, setHeader() {}, writeHead() {}, end(b?: string) { body = b ?? ""; } };
  const handled = apiRoutes({ method: "GET", headers: {} } as IncomingMessage, res as unknown as ServerResponse, w, new URL(`http://x${path}`));
  expect(handled, path).toBe(true);
  return { status: res.statusCode, body };
}

const plan = (icd: string, u: number) => {
  const state = { _dischargePlans: new Map() } as never;
  let draws = 0;
  recordDischargePlan(state, { id: "E1", patientId: "P1", primaryDiagnosis: icd } as Encounter, 100, () => { draws++; return u; });
  return { draws, plan: [...getDischargePlans(state).values()][0]! };
};

afterEach(() => { configureCountry("ID"); });

describe("follow-up after discharge", () => {
  it("names a Puskesmas in Indonesia and primary care in the US, with one draw each", () => {
    const id = plan("I10", 0.5);
    expect(id.plan).toMatchObject({ targetFacilityId: "PUSK-MKK-03", targetFacilityName: "Puskesmas Biringkanaya", reason: "Hipertensi — kontrol tekanan darah rutin" });
    expect(plan("G40", 0).plan.reason).toBe("Follow-up untuk G40 — kontrol rutin di Puskesmas");
    configureCountry("US");
    const us = plan("I10", 0.999);
    expect(us.plan).toMatchObject({ targetFacilityName: "Primary care clinic", reason: "Hypertension — routine blood pressure check" });
    expect(plan("G40", 0).plan.reason).toBe("Follow-up for G40 — routine check at a primary care clinic");
    expect([id.draws, us.draws]).toEqual([1, 1]);
  });
});

describe("surgeons, ambulance base and fatigue alerts", () => {
  it("both packs list the same number of surgeons, so the draw picks the same position", () => {
    const id = getIdentityLocale().surgeonNames;
    configureCountry("US");
    const us = getIdentityLocale().surgeonNames;
    expect(us).toHaveLength(id.length);
    expect(us.filter(n => !/^Surgeon [A-E], MD$/.test(n))).toEqual([]);
  });

  it("the fleet is based at the home hospital of the active country", () => {
    const places = () => [...initAmbulanceState().fleet.values()].map(a => a.location);
    expect(places()).toEqual(Array(3).fill({ provinceCode: 73, regencyCode: 71 }));
    configureCountry("US");
    expect(places()).toEqual(Array(3).fill({ provinceCode: getReferralNetwork().homeRegionCode, regencyCode: 0 }));
  });

  it("alerts use the active shift schedule", () => {
    expect([getShiftSchedule().fatigueWarnTicks, getShiftSchedule().fatigueCriticalTicks]).toEqual([FATIGUE_WARN, FATIGUE_CRITICAL]);
    for (const [country, warning] of [["ID", 1], ["US", 0]] as const) {
      const w = world(country, 0);
      const agents = w.state._agentState.pool.agents;
      for (const [k, a] of agents) agents.set(k, { ...a, status: { ...a.status, kelelahan: 0, kesehatan: "sehat" } });
      const [k, a] = [...agents][0]!;
      agents.set(k, { ...a, status: { ...a.status, kelelahan: FATIGUE_CRITICAL } });
      expect(summarizeAgentHealth(w.state).alertCount.warning, country).toBe(warning);
    }
  });
});

describe("US API output", () => {
  it("carries no Indonesian wording, currency or record system on the label routes", () => {
    const w = world("US", 1500);
    const routes = ["/api/country", "/api/surgery", "/api/specialty", "/api/orders", "/api/doctor-cases", "/api/charges", "/api/appointments",
      "/api/ambulance", "/api/agents/health", "/api/scenarios", "/api/timeline/scenarios", "/api/export/charges.csv", "/api/export/identity.csv",
      "/api/fhir/Patient", "/api/fhir/Encounter", "/api/fhir/Claim", "/api/fhir/metadata", "/api/discharge-plans"];
    for (const r of routes) {
      const { status, body } = get(w, r);
      expect(status, r).toBe(200);
      expect(LEFTOVER.exec(body)?.[0], r).toBeUndefined();
    }
    expect(get(w, "/api/export/identity.csv").body).toContain("rhesus,MRN,state,county,district,city,phone,religion,maritalStatus,");
    expect(get(w, "/api/fhir/Claim").body).toContain('"currency":"USD"');
    const enc = [...w.state.encounters.values()].find(e => e.status !== "active" && e.endTime !== null)!;
    expect(LEFTOVER.exec(JSON.stringify(buildFhirBundle(w.state, enc.id)))?.[0]).toBeUndefined();
    // Output only: the engine still holds the terms it matches on.
    expect([...w.state.specialtyOrders.values()].some(o => o.serviceName === "Penyakit Dalam")).toBe(true);
  });

  it("answers that the ministry forms do not exist there; Indonesia still gets them", () => {
    const us = world("US", 1);
    for (const r of ["/api/sirs", "/api/sirs/rl1", "/api/sirs/rl9"]) {
      const { status, body } = get(us, r);
      expect(status).toBe(404);
      expect(JSON.parse(body).error).toMatch(/not available for this country \(United States\)/);
    }
    const id = world("ID", 1);
    expect(get(id, "/api/sirs/rl1").status).toBe(200);
    expect(JSON.parse(get(id, "/api/country").body)).toEqual({ countryCode: "ID", displayName: "Indonesia", currency: "IDR", currencySymbol: "Rp ", statutoryReports: ["SIRS"], labels: {} });
  });

  it("Indonesian FHIR keeps its systems and currency", () => {
    const w = world("ID", 1500);
    expect(get(w, "/api/fhir/Patient").body).toContain('{"system":"http://www.dinkes.go.id/nik"');
    expect(get(w, "/api/fhir/Claim").body).toContain('"currency":"IDR"');
    expect(get(w, "/api/fhir/Encounter").body).toContain('"system":"http://rs-deers-rock.go.id/CodeSystem/encounter-outcome","code":"sembuh","display":"Sembuh (discharged well)"');
  });
});

describe("US wording covers every engine text it stands for", () => {
  it("specialties, scenarios and staff roles", () => {
    const w = world("US", 0);
    const text = (t: string) => getIdentityLocale().displayText!(t);
    const consults = [...new Set(ICD_PROTOCOLS.flatMap(p => p.actions).filter(a => a.type === "consult").map(a => a.label))];
    const agents = [...w.state._agentState.pool.agents.values()];
    const specialties = [...new Set(agents.flatMap(a => a.spesialisasi ?? []))];
    for (const s of [...consults, ...specialties]) {
      expect(text(s), s).not.toBe(s);
      expect(text(`consult:${s}`)).toBe(`consult:${text(s)}`);
    }
    for (const d of SCENARIO_DEFS) {
      if (d.type !== "tsunami") expect(text(d.name), d.type).not.toBe(d.name);
      expect(text(d.description)).not.toMatch(LEFTOVER);
    }
    for (const s of STANDARD_SCENARIOS) expect(text(s.label)).not.toMatch(LEFTOVER);
    const labels = getIdentityLocale().uiLabels!;
    expect([...new Set(agents.map(a => a.role))].filter(r => r !== "admin" && !labels[r])).toEqual([]);
    expect(getIdentityLocale().identityExportHeader).toHaveLength(16);
    expect(text("Room (kelas-2) - day 1")).toBe("Room (class 2) - day 1");
    expect(text("Fracture of femur")).toBe("Fracture of femur");
    expect(text("toString")).toBe("toString");
  });
});
