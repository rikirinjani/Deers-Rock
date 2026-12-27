import { describe, it, expect, afterEach } from "vitest";
import { configureCountry, type Country } from "../src/locale/configure-country.js";
import { createWorld, step, type World } from "../src/engine/world.js";
import { edDischargeHandler } from "../src/engine/emergency.js";
import { admissionHandler } from "../src/engine/markov.js";
import type { EdTriage, Encounter } from "../src/patient/schema.js";

const savedProb = process.env.DR_ADMISSION_PROB;
afterEach(() => {
  configureCountry("ID");
  if (savedProb === undefined) delete process.env.DR_ADMISSION_PROB; else process.env.DR_ADMISSION_PROB = savedProb;
});

/** One patient in the hospital, with an open ED visit that triage will mark "admitted" (acuity 1). */
function worldWithEdVisit(): { world: World; patientId: string; encounterId: string } {
  const world = createWorld(1, undefined, 7);
  const patientId = [...world.state.patients.keys()][0]!;
  const encounterId = `ED-0-${patientId}`;
  const encounter: Encounter = { id: encounterId, patientId, type: "outpatient", startTime: 0, endTime: null, status: "active", primaryDiagnosis: "I10" };
  const triage: EdTriage = {
    id: "TRIAGE-1", encounterId, patientId, acuity: 1, chiefComplaint: "Chest pain", arrivalMode: "walk-in",
    disposition: null, triagedAt: 0, dischargedAt: null,
  };
  world.state.encounters.set(encounterId, encounter);
  world.state.edTriages.set(triage.id, triage);
  return { world, patientId, encounterId };
}

describe("ED visits marked \"admitted\" are closed", () => {
  it.each(["ID", "US"] as Country[])("%s: no active encounter has a triage with a disposition after a run", country => {
    configureCountry(country);
    let world = createWorld(30, undefined, 11);
    const admitted = new Set<string>();
    for (let i = 0; i < 600; i++) {
      world = step(world);
      for (const t of world.state.edTriages.values()) {
        if (t.disposition === null) continue;
        if (t.disposition === "admitted") admitted.add(t.encounterId);
        expect(world.state.encounters.get(t.encounterId)?.status, t.encounterId).not.toBe("active");
      }
    }
    expect(admitted.size).toBeGreaterThan(3);
    // Triages are pruned, encounters are checked on their own too: a visit with an end time is not active.
    expect([...world.state.encounters.values()].filter(e => e.status === "active" && e.endTime !== null)).toEqual([]);
  });

  it("closes the visit with an end time and a severity snapshot, and creates no bed stay", () => {
    const { world, encounterId } = worldWithEdVisit();
    const clock = { ...world.clock, tick: 5, hospitalTimeMs: 5 * 60_000 };
    const next = edDischargeHandler(world.state, clock, world.queue);
    expect(next.edTriages.get("TRIAGE-1")!.disposition).toBe("admitted");
    expect(next.encounters.get(encounterId)).toMatchObject({ status: "discharged", endTime: 5 * 60_000, _severityAtClose: { icuDays: 0, ventilatorDays: 0 } });
    expect(next.encounters.size).toBe(1);
    expect([...next.beds.values()].every(b => b.patientId === null)).toBe(true);
  });

  it("the patient can be admitted to a bed afterwards, but not while the visit is open", () => {
    process.env.DR_ADMISSION_PROB = "1";
    const { world, patientId } = worldWithEdVisit();
    const clock = { ...world.clock, tick: 5, hospitalTimeMs: 5 * 60_000, rng: () => 0.5 };
    const inBed = (state: World["state"]) => [...state.beds.values()].filter(b => b.patientId === patientId).length;
    expect(inBed(admissionHandler(world.state, clock, world.queue))).toBe(0);
    const closed = edDischargeHandler(world.state, clock, world.queue);
    const after = admissionHandler(closed, clock, world.queue);
    expect(inBed(after)).toBe(1);
    expect([...after.encounters.values()].filter(e => e.type === "inpatient" && e.patientId === patientId)).toHaveLength(1);
  });
});
