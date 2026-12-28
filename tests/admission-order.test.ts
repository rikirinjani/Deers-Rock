/**
 * The admission queue puts never-seen patients first, then the one seen longest ago. cleanup.ts keeps only 500
 * encounters, so that history must also come from the outcome records, or pruned patients jump back to the front.
 */
import { describe, it, expect, afterEach } from "vitest";
import { createWorld, step, type World } from "../src/engine/world.js";
import { admissionHandler, lastEncounterEndTicks } from "../src/engine/markov.js";
import { outcomeHandler } from "../src/engine/outcome-tracker.js";
import { cleanupHandler } from "../src/engine/cleanup.js";
import type { Encounter } from "../src/patient/schema.js";

const savedProb = process.env.DR_ADMISSION_PROB;
afterEach(() => {
  if (savedProb === undefined) delete process.env.DR_ADMISSION_PROB; else process.env.DR_ADMISSION_PROB = savedProb;
});

const clockAt = (world: World, tick: number) => ({ ...world.clock, tick, hospitalTimeMs: tick * 60_000, rng: () => 0 });
const visit = (id: string, patientId: string, endTick: number): Encounter =>
  ({ id, patientId, type: "outpatient", startTime: 0, endTime: endTick * 60_000, status: "discharged", primaryDiagnosis: "I10" });

/**
 * Three patients and one free bed. `seen` (first in the patient map) had a visit at tick 10 that has since been
 * pruned, `never` had none, and `frequent` had 600 later visits.
 */
function worldWithPrunedPatient() {
  const world = createWorld(3, undefined, 5);
  const [seen, never, frequent] = [...world.state.patients.keys()] as [string, string, string];
  world.state.encounters.set("ED-FIRST", visit("ED-FIRST", seen, 10));
  world.state = outcomeHandler(world.state, clockAt(world, 10), world.queue);
  for (let i = 0; i < 600; i++) world.state.encounters.set(`ED-${i}`, visit(`ED-${i}`, frequent, 700));
  world.state = outcomeHandler(world.state, clockAt(world, 700), world.queue);
  world.state = cleanupHandler(world.state, clockAt(world, 700), world.queue);
  [...world.state.beds.values()].slice(1).forEach((b, i) => world.state.beds.set(b.id, { ...b, patientId: `OTHER-${i}` }));
  return { world, seen, never, frequent };
}

const admitted = (world: World, state: World["state"]) =>
  [...state.encounters.values()].filter(e => e.type === "inpatient" && !world.state.encounters.has(e.id)).map(e => e.patientId);

describe("admission order with pruned encounters", () => {
  it("a pruned patient does not jump ahead of a never-admitted one", () => {
    process.env.DR_ADMISSION_PROB = "1";
    const { world, seen, never, frequent } = worldWithPrunedPatient();
    expect(world.state.encounters.has("ED-FIRST")).toBe(false);
    const last = lastEncounterEndTicks(world.state);
    expect([last.get(seen), last.get(never), last.get(frequent)]).toEqual([10, undefined, 700]);
    expect(admitted(world, admissionHandler(world.state, clockAt(world, 701), world.queue))).toEqual([never]);
  });

  it("the same patient is first once nobody unseen is left", () => {
    process.env.DR_ADMISSION_PROB = "1";
    const { world, seen, never } = worldWithPrunedPatient();
    world.state.patients.delete(never);
    expect(admitted(world, admissionHandler(world.state, clockAt(world, 701), world.queue))).toEqual([seen]);
  });

  it("without outcome records it uses the encounters in memory", () => {
    const { world, seen, frequent } = worldWithPrunedPatient();
    const last = lastEncounterEndTicks({ ...world.state, _outcomeRecords: [] });
    expect(last.has(seen)).toBe(false);
    expect(last.get(frequent)).toBe(700);
  });

  it("equals the full history over a run that prunes", () => {
    let world = createWorld(30, undefined, 11);
    const full = new Map<string, number>();
    const closed = new Set<string>();
    for (let i = 1; i <= 2400; i++) {
      world = step(world);
      for (const e of world.state.encounters.values()) {
        if (e.endTime === null || closed.has(e.id)) continue;
        closed.add(e.id);
        full.set(e.patientId, Math.max(full.get(e.patientId) ?? 0, Math.floor(e.endTime / 60000)));
      }
      if (i % 300 === 0) expect(lastEncounterEndTicks(world.state)).toEqual(full);
    }
    expect(world.state.encounters.size).toBeLessThan(closed.size);
  }, 120_000);
});
