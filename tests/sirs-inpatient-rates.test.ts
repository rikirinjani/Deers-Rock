import { describe, it, expect } from "vitest";
import { createWorld, type World } from "../src/engine/world.js";
import { generateSirsReport } from "../src/engine/sirs-report.js";
import { outcomeHandler } from "../src/engine/outcome-tracker.js";
import { cleanupHandler } from "../src/engine/cleanup.js";
import type { Encounter } from "../src/patient/schema.js";

const DAY = 86_400_000;

/**
 * Eight closed inpatient stays (one ended in death), one open stay, five closed ED visits and three closed clinic
 * visits, in a hospital cut down to four beds.
 */
function handMadeWorld(): World {
  const world = createWorld(20, undefined, 7);
  const s = world.state;
  const patients = [...s.patients.values()];
  s.encounters.clear();
  s.morgue.length = 0;
  for (const id of [...s.beds.keys()].slice(4)) s.beds.delete(id);
  let n = 0;
  const add = (prefix: string, type: Encounter["type"], status: Encounter["status"]) => {
    const patient = patients[n]!;
    const id = `${prefix}-${n++}`;
    s.encounters.set(id, {
      id, patientId: patient.id, type, startTime: 0, endTime: status === "active" ? null : 2 * DAY, status, primaryDiagnosis: "I10",
    });
    return { id, patient };
  };
  const stays = Array.from({ length: 8 }, () => add("ENC", "inpatient", "discharged"));
  add("ENC", "inpatient", "active");
  for (let i = 0; i < 5; i++) add("ED", "outpatient", "discharged");
  for (let i = 0; i < 3; i++) add("POLI", "outpatient", "discharged");
  // As dischargeScheduledPatients does it: the closed stay remains and a morgue record is added.
  const dead = stays[0]!;
  s.morgue.push({
    patientId: dead.patient.id, encounterId: dead.id, primaryDiagnosis: "Hypertension", icdCode: "I10",
    age: dead.patient.age, gender: dead.patient.gender, causeOfDeath: "test", mortalityScore: 1, deathTick: 2880,
  });
  return world;
}

describe("SIRS bed turnover and gross death rate count closed inpatient stays only", () => {
  it("bed turnover: 8 closed stays / 4 beds = 2, the same in RL3 and RL8", () => {
    const r = generateSirsReport(handMadeWorld());
    expect(r.rl8.bTO).toBe(2);
    expect(r.rl3.bedTurnoverRatio).toBe(2);
  });

  it("death rate: 1 death / 8 closed stays = 12.5 %, the same in RL4a, RL7 and RL8", () => {
    const r = generateSirsReport(handMadeWorld());
    expect([r.rl4a.grossDeathRate, r.rl7.grossDeathRate, r.rl8.gDR]).toEqual([12.5, 12.5, 12.5]);
    expect([r.rl4a.netDeathRate, r.rl7.netDeathRate, r.rl8.nDR]).toEqual([12.5, 12.5, 12.5]);
    expect(r.rl7.totalDeaths).toBe(1);
  });

  it("stays right after cleanup pruned the old stays", () => {
    let world = handMadeWorld();
    const clock = { ...world.clock, tick: 5000, hospitalTimeMs: 5000 * 60_000 };
    // The engine's order: outcomes are recorded on every tick, then old encounters are pruned.
    world = { ...world, state: outcomeHandler(world.state, clock, world.queue) };
    const patientId = [...world.state.patients.keys()][0]!;
    for (let i = 0; i < 600; i++) {
      const id = `ED-LATE-${i}`;
      world.state.encounters.set(id, { id, patientId, type: "outpatient", startTime: 3 * DAY, endTime: 3 * DAY + i, status: "discharged", primaryDiagnosis: "I10" });
    }
    world = { ...world, state: cleanupHandler(outcomeHandler(world.state, clock, world.queue), clock, world.queue) };
    const kept = [...world.state.encounters.values()].filter(e => e.type === "inpatient" && e.status === "discharged");
    expect(kept).toEqual([]);
    const r = generateSirsReport(world);
    expect([r.rl3.bedTurnoverRatio, r.rl8.bTO]).toEqual([2, 2]);
    expect([r.rl4a.grossDeathRate, r.rl7.grossDeathRate, r.rl8.gDR]).toEqual([12.5, 12.5, 12.5]);
  });

  it("without outcome records it counts the stays in memory, and only their deaths", () => {
    const world = handMadeWorld();
    const s = world.state;
    s._outcomeRecords = [];
    // The stay that ended in death and three others are already pruned; the morgue record is still there.
    for (const id of ["ENC-0", "ENC-1", "ENC-2", "ENC-3"]) s.encounters.delete(id);
    const r = generateSirsReport(world);
    expect([r.rl3.bedTurnoverRatio, r.rl8.bTO]).toEqual([1, 1]);
    expect([r.rl4a.grossDeathRate, r.rl7.grossDeathRate, r.rl8.gDR]).toEqual([0, 0, 0]);
    expect(r.rl7.totalDeaths).toBe(1);
  });

  it("no closed inpatient stay: both figures are 0", () => {
    const world = handMadeWorld();
    for (const [id, e] of world.state.encounters) if (e.type === "inpatient") world.state.encounters.delete(id);
    world.state.morgue.length = 0;
    const r = generateSirsReport(world);
    expect([r.rl8.bTO, r.rl4a.grossDeathRate, r.rl7.grossDeathRate, r.rl8.gDR]).toEqual([0, 0, 0, 0]);
  });
});
