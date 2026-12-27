import { describe, it, expect, afterEach } from "vitest";
import {
  useUSLocale, resetLocale, USInpatientDemand, US_ADMISSIONS_PER_BED_PER_DAY,
  US_COMMUNITY_ADMISSIONS_2024, US_COMMUNITY_STAFFED_BEDS_2024,
} from "@deers-rock/adapter-us";
import { getInpatientDemand, useInpatientDemand } from "../src/locale/registry.js";
import { admissionHandler, MEAN_ADMISSION_BATCH } from "../src/engine/markov.js";
import { createWorld, type World } from "../src/engine/world.js";
import type { HospitalLayout } from "../src/engine/state-store.js";

const savedProb = process.env.DR_ADMISSION_PROB;
const savedRate = process.env.DR_ADMISSION_RATE;
const restore = (k: string, v: string | undefined) => { if (v === undefined) delete process.env[k]; else process.env[k] = v; };
afterEach(() => {
  resetLocale();
  restore("DR_ADMISSION_PROB", savedProb);
  restore("DR_ADMISSION_RATE", savedRate);
});

const layout = (beds: number): HospitalLayout => ({ wards: [{ ward: "General", roomClass: "kelas-3", specialties: "general", beds }] });

/** Runs only the admission handler on an empty hospital with a scripted random stream; returns admissions and draws. */
function admitOnce(world: World, script: number[]): { admitted: number; draws: number } {
  let draws = 0;
  const clock = { ...world.clock, rng: () => { const v = script[draws] ?? 0.5; draws += 1; return v; } };
  const next = admissionHandler(world.state, clock, world.queue);
  return { admitted: [...next.beds.values()].filter(b => b.patientId !== null).length, draws };
}

describe("inpatient demand seam (US fix 4)", () => {
  it("Indonesian default keeps 0.0033 exactly at any size and any batch", () => {
    for (const beds of [1, 65, 131, 262, 5000]) for (const batch of [1, 4]) {
      expect(getInpatientDemand().admissionBatchProbability(beds, batch)).toBe(0.0033);
    }
  });

  it("US rate is the community-hospital ratio, about 43.3 admissions per staffed bed per year", () => {
    expect(US_ADMISSIONS_PER_BED_PER_DAY * 365).toBeCloseTo(US_COMMUNITY_ADMISSIONS_2024 / US_COMMUNITY_STAFFED_BEDS_2024, 9);
    expect(US_ADMISSIONS_PER_BED_PER_DAY * 365).toBeCloseTo(43.28, 2);
  });

  it("probability x ticks per day x mean batch gives the sourced admissions per day, in proportion to beds", () => {
    const d = new USInpatientDemand();
    const perDay = (beds: number) => d.admissionBatchProbability(beds, MEAN_ADMISSION_BATCH) * 1440 * MEAN_ADMISSION_BATCH;
    expect(perDay(131)).toBeCloseTo(15.53, 2);
    expect(perDay(262)).toBeCloseTo(2 * perDay(131), 9);
    expect(perDay(65)).toBeCloseTo((65 / 131) * perDay(131), 9);
    expect(d.admissionBatchProbability(10_000_000, MEAN_ADMISSION_BATCH)).toBe(1);
  });

  it("US locale switches the rate and reset restores the default", () => {
    useUSLocale();
    expect(getInpatientDemand()).toBeInstanceOf(USInpatientDemand);
    resetLocale();
    expect(getInpatientDemand().admissionBatchProbability(131, MEAN_ADMISSION_BATCH)).toBe(0.0033);
  });

  it("the engine's mean batch is the mean of its 2, 4 or 6 patients", () => {
    process.env.DR_ADMISSION_PROB = "1";
    delete process.env.DR_ADMISSION_RATE;
    const sizes = [0.1, 0.5, 0.9].map(u => admitOnce(createWorld(40, undefined, 5), [u]).admitted);
    expect(sizes).toEqual([2, 4, 6]);
    expect(sizes.reduce((a, b) => a + b, 0) / 3).toBe(MEAN_ADMISSION_BATCH);
  });

  it("the handler asks the pack with the world's real bed count and admits below that probability only", () => {
    delete process.env.DR_ADMISSION_PROB;
    delete process.env.DR_ADMISSION_RATE;
    for (const beds of [65, 262]) {
      useUSLocale();
      const world = createWorld(40, undefined, 5, layout(beds));
      const p = new USInpatientDemand().admissionBatchProbability(beds, MEAN_ADMISSION_BATCH);
      expect(admitOnce(world, [p * 0.999, 0.5]).admitted).toBe(4);
      expect(admitOnce(world, [p * 1.001, 0.5])).toEqual({ admitted: 0, draws: 1 });
      resetLocale();
      const id = createWorld(40, undefined, 5, layout(beds));
      expect(admitOnce(id, [0.00329, 0.5]).admitted).toBe(4);
      expect(admitOnce(id, [0.0033, 0.5])).toEqual({ admitted: 0, draws: 1 });
    }
  });

  it("DR_ADMISSION_PROB still overrides the pack, and DR_ADMISSION_RATE still scales the batch", () => {
    useUSLocale();
    const asked: number[] = [];
    useInpatientDemand({ config: { countryCode: "US", displayName: "spy" }, admissionBatchProbability: (_b, m) => { asked.push(m); return 1; } });
    process.env.DR_ADMISSION_PROB = "0";
    expect(admitOnce(createWorld(40, undefined, 5), [0, 0.5]).admitted).toBe(0);
    expect(asked).toEqual([]);
    delete process.env.DR_ADMISSION_PROB;
    process.env.DR_ADMISSION_RATE = "4";
    expect(admitOnce(createWorld(40, undefined, 5), [0.5]).admitted).toBe(8);
    expect(asked).toEqual([4]); // the pack always sees the default batch, so the override is not cancelled out
  });
});
