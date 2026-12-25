import { describe, it, expect } from "vitest";
import { US_HCUP_CCSR_2023 } from "../src/locale/us-hcup-ccsr.js";
import { POOLED_MIN_PUBLISHED, US_ALL_STAY_DEATH_RATE_2023, US_ICD_TO_CCSR, USStayOutcomes, usDeathRateSuppressed, usMeanTierProbability, usPooledDeathRate } from "../src/locale/us-stay-outcomes.js";
import { summariseByCcsr, summariseSuppressed } from "../src/experiment/us-ccsr-output.js";
import { report, type BaselineFile } from "../scripts/us-holdout-compare.js";
import { addedDeaths, expectedExtra } from "../scripts/us-suppressed-deaths.js";

const icds = [...Object.keys(US_ICD_TO_CCSR), "ZZZ"];
const stays = [
  { icd: "I10", tick: 5, losDays: 3, died: true }, { icd: "I10", tick: 15, losDays: 3, died: true },
  { icd: "I50", tick: 5, losDays: 5, died: true }, { icd: "M17", tick: 5, losDays: 2, died: false },
];
const windows = [{ start: 10, end: 20 }];
const file = (seed: number, pooled: boolean): BaselineFile => ({
  seed, ticks: 100, patients: 50, holdoutMode: false, holdoutSeed: 20261225, ccsrMapping: "2026-12-25",
  byCcsr: summariseByCcsr(stays, windows), suppressedDeathRates: summariseSuppressed(stays, windows, pooled),
});

describe("suppressed HCUP death rates", () => {
  it("off: a suppressed category never dies outside a scenario and all other codes are unchanged", () => {
    const off = new USStayOutcomes(), explicit = new USStayOutcomes(new Set(), false), on = new USStayOutcomes(new Set(), true);
    for (const icd of icds) for (const t of [0.004, 0.06, 0.25]) {
      expect(explicit.deathProbability(icd, t, "low")).toBe(off.deathProbability(icd, t, "low"));
      if (usDeathRateSuppressed(icd)) expect(off.deathProbability(icd, t, "high"), icd).toBe(0);
      else expect(on.deathProbability(icd, t, "low"), icd).toBe(off.deathProbability(icd, t, "low"));
      expect(on.dischargeDelayMinutes(icd, t)).toBe(off.dischargeDelayMinutes(icd, t));
    }
  });

  it("on: the average patient of a suppressed category gets the pooled rate", () => {
    const on = new USStayOutcomes(new Set(), true);
    const sup = icds.filter(usDeathRateSuppressed);
    expect(sup.length).toBe(32);
    for (const icd of sup) expect(on.deathProbability(icd, usMeanTierProbability(icd), "low"), icd).toBeCloseTo(usPooledDeathRate(US_ICD_TO_CCSR[icd]!).rate, 12);
  });

  it("pools every published category of the body system, and falls back to the all-stay rate under the minimum", () => {
    expect(POOLED_MIN_PUBLISHED).toBe(3);
    const prg = Object.entries(US_HCUP_CCSR_2023).filter(([k, c]) => k.startsWith("PRG") && c.deathPct !== null).map(([, c]) => c);
    expect(prg.length).toBe(3);
    const n = prg.reduce((a, c) => a + c.discharges!, 0);
    expect(usPooledDeathRate("PRG029")).toEqual({ rate: expect.closeTo(prg.reduce((a, c) => a + c.discharges! * c.deathPct!, 0) / n / 100, 12), published: 3, source: "body system" });
    expect(usPooledDeathRate("CIR007").rate).toBeCloseTo(0.0309, 3);
    expect(usPooledDeathRate("EYE002")).toEqual({ rate: US_ALL_STAY_DEATH_RATE_2023, published: 0, source: "all-stay" });
  });

  it("lists the affected codes with stays, share and deaths outside windows", () => {
    const s = summariseSuppressed(stays, windows, true);
    expect(s).toMatchObject({ rule: "pooled", stays: 2, shareOfStays: 0.5, staysOutsideScenario: 1, deathsOutsideScenario: 1, allStaysOutsideScenario: 3, allDeathsOutsideScenario: 2 });
    expect(s.codes.length).toBe(32);
    expect(summariseSuppressed(stays, windows, false).codes.every(c => c.rateUsedPct === 0)).toBe(true);
  });

  it("the reports list the codes and their share, warn about the pooled rate and refuse default results", () => {
    expect(report([file(1, false)])).toMatch(/used \*\*0\*\*: E78, F11, .*2 of 4 closed stays \(50\.0 %\)/s);
    const text = addedDeaths([file(1, true), file(2, true)]);
    expect(text).toContain("| Added (suppressed codes), all seeds | 2 |");
    expect(text).toContain("probably too high");
    expect(text).toContain("4 of 8 closed stays");
    expect(() => addedDeaths([file(1, false)])).toThrow("not a --pooled-suppressed");
    expect(expectedExtra().length).toBe(32);
  });
});
