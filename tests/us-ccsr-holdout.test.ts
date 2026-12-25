import { describe, it, expect, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { drawHoldout, HOLDOUT_SEED, HOLDOUT_DATE, MAPPING_AT_DRAW, MAPPING_NOTE } from "../scripts/us-ccsr-holdout-draw.js";
import { ratioBySeed, report, wilson, type BaselineFile } from "../scripts/us-holdout-compare.js";
import { US_CCSR_HOLDOUT } from "../src/locale/us-ccsr-holdout.js";
import { US_HCUP_CCSR_2023 } from "../src/locale/us-hcup-ccsr.js";
import { outsideScenario, principalDiagnosis, summariseByCcsr, UNMAPPED } from "../src/experiment/us-ccsr-output.js";
import { getStayOutcomes, resetStayOutcomes } from "../src/locale/registry.js";
import { resetLocale, useUSLocale } from "../src/locale/us-locale.js";
import { US_ALL_STAY_DEATH_RATE_2023, US_ICD_TO_CCSR, US_MEAN_LOS_DAYS_2023, USStayOutcomes, usDeathRate, usMeanLosDays, usMeanTierProbability } from "../src/locale/us-stay-outcomes.js";

afterEach(() => { resetLocale(); resetStayOutcomes(); });

const held = new Set(US_CCSR_HOLDOUT.codes);
const icds = [...Object.keys(US_ICD_TO_CCSR), "ZZZ", "UNKNOWN"];
const us = [0, 0.37, 0.5, 0.999];
const tiers = [0.004, 0.06, 0.25];

describe("US category hold-out: the draw", () => {
  it("is reproducible and equals the stored list", () => {
    const a = drawHoldout(), b = drawHoldout();
    expect(a).toEqual(b);
    expect(US_CCSR_HOLDOUT.codes).toEqual(a.codes);
    expect([US_CCSR_HOLDOUT.seed, US_CCSR_HOLDOUT.date]).toEqual([HOLDOUT_SEED, HOLDOUT_DATE]);
    expect([US_CCSR_HOLDOUT.mapped, US_CCSR_HOLDOUT.eligible]).toEqual([a.mapped, a.eligible]);
  });

  it("was drawn on the mapping before the corrections, which differs in exactly the six signed-off links", () => {
    expect(US_CCSR_HOLDOUT.mapping).toBe(MAPPING_NOTE);
    expect(Object.keys(MAPPING_AT_DRAW).sort()).toEqual(Object.keys(US_ICD_TO_CCSR).sort());
    expect(Object.keys(US_ICD_TO_CCSR).filter(k => MAPPING_AT_DRAW[k] !== US_ICD_TO_CCSR[k]).sort()).toEqual(["D64", "G58", "I11", "I12", "I77", "T63"]);
    // held-out categories that no code maps to any more
    const now = new Set(Object.values(US_ICD_TO_CCSR));
    expect([...held].filter(c => !now.has(c))).toEqual(["NVS015"]);
  });

  it("holds a fifth of the categories mapped at the draw, each with both values published", () => {
    expect(held.size).toBe(Math.round(0.2 * new Set(Object.values(MAPPING_AT_DRAW)).size));
    for (const c of held) {
      expect(US_HCUP_CCSR_2023[c]!.los, c).not.toBeNull();
      expect(US_HCUP_CCSR_2023[c]!.deathPct, c).not.toBeNull();
    }
  });
});

describe("US category hold-out: evaluation mode", () => {
  it("off: the US locale and the plain seam give the HCUP rule for every code, held-out ones included", () => {
    useUSLocale();
    for (const s of [getStayOutcomes(), new USStayOutcomes()]) for (const icd of icds) {
      for (const u of us) expect(s.dischargeDelayMinutes(icd, u)).toBe(Math.max(60, Math.round((usMeanLosDays(icd) ?? 5.1) * 1440 * (0.6 + 0.8 * u))));
      const rate = usDeathRate(icd);
      for (const t of tiers) expect(s.deathProbability(icd, t, "low")).toBe(rate === undefined ? t : Math.min(0.95, rate * t / usMeanTierProbability(icd)));
    }
  });

  it("on: averages for held-out categories only", () => {
    const off = new USStayOutcomes(), on = new USStayOutcomes(held);
    let nHeld = 0;
    for (const icd of icds) {
      if (held.has(US_ICD_TO_CCSR[icd] ?? "")) {
        nHeld++;
        expect(on.dischargeDelayMinutes(icd, 0.5), icd).toBe(Math.round(US_MEAN_LOS_DAYS_2023 * 1440));
        expect(on.deathProbability(icd, usMeanTierProbability(icd), "low"), icd).toBeCloseTo(US_ALL_STAY_DEATH_RATE_2023, 12);
      } else {
        for (const u of us) expect(on.dischargeDelayMinutes(icd, u), icd).toBe(off.dischargeDelayMinutes(icd, u));
        for (const t of tiers) expect(on.deathProbability(icd, t, "low"), icd).toBe(off.deathProbability(icd, t, "low"));
      }
    }
    expect(nHeld).toBeGreaterThanOrEqual(held.size);
  });

  it("the all-stay death rate is the 2023 published deaths over all discharges in the source table", () => {
    // category names contain commas and may be quoted, so read the numbers from the end of the row
    const rows = readFileSync(new URL("../docs/us-hcup-ccsr-2022-2023.csv", import.meta.url), "utf8").trim().split(/\r?\n/).filter(l => l.startsWith("2023,")).map(l => l.split(",").slice(-4));
    const sum = (i: number): number => rows.reduce((a, r) => a + Number(r[i]), 0);
    expect(rows.length).toBe(420);
    expect(US_ALL_STAY_DEATH_RATE_2023).toBeCloseTo(sum(2) / sum(0), 12);
  });
});

describe("US category hold-out: output and comparison", () => {
  it("scenario windows cover the discharges the boost reaches (start+1 to end)", () => {
    const w = [{ start: 10, end: 20 }];
    expect([10, 11, 20, 21].map(t => outsideScenario(t, w))).toEqual([true, false, false, true]);
  });

  it("finds the principal diagnosis of a stay whose encounter was cleaned up in the closing tick", () => {
    const e = new Map([["ENC-1", { primaryDiagnosis: "I50" }]]), none = new Map<string, { primaryDiagnosis?: string }>();
    expect(principalDiagnosis("ENC-1", e, none)).toBe("I50");
    expect(principalDiagnosis("ENC-1", none, e)).toBe("I50");
    expect(principalDiagnosis("ENC-1", none, none)).toBeUndefined();
  });

  it("summarises every mapped category with stays, deaths outside scenarios and the held-out mark", () => {
    const out = summariseByCcsr([
      { icd: "I50", tick: 5, losDays: 4, died: true }, { icd: "I50", tick: 15, losDays: 6, died: true }, { icd: "ZZZ", tick: 5, losDays: 1, died: false },
    ], [{ start: 10, end: 20 }]);
    expect(out["CIR019"]).toMatchObject({ heldOut: held.has("CIR019"), stays: 2, meanLosDays: 5, deaths: 2, staysOutsideScenario: 1, deathsOutsideScenario: 1 });
    expect(out[UNMAPPED]!.stays).toBe(1);
    expect(Object.keys(out).filter(c => out[c]!.heldOut)).toEqual([...US_CCSR_HOLDOUT.codes]);
    expect(Object.keys(out).length).toBe(new Set([...Object.values(US_ICD_TO_CCSR), ...held]).size + 1);
  });

  it("intervals: known Wilson value, seed spread, none for one seed", () => {
    expect(wilson(0, 10)![1]).toBeCloseTo(0.2775, 3);
    expect(wilson(0, 0)).toBeNull();
    expect(ratioBySeed([2, 4], [1, 1])).toEqual({ value: 3, ci: [3 - 12.706, 3 + 12.706] });
    expect(ratioBySeed([2], [1])!.ci).toBeNull();
  });

  it("reports both groups, says what it measures, gives no verdict and refuses mixed inputs", () => {
    const file = (seed: number, holdoutMode = true): BaselineFile => ({
      seed, ticks: 100, patients: 50, holdoutMode, holdoutSeed: US_CCSR_HOLDOUT.seed,
      byCcsr: summariseByCcsr([{ icd: "I50", tick: 5, losDays: 5, died: false }, { icd: "M17", tick: 5, losDays: 2 + seed, died: false }], []),
    });
    const text = report([file(1), file(2)]);
    expect(text).toContain("how well averages fill in for missing categories");
    expect(text).toContain("| Held-out | 2 | 5.00 | 5.80 | -0.80 |");
    expect(text).toContain("| Other | 2 | 3.50 | 2.40 | 1.10 |");
    expect(text).not.toMatch(/\b(pass(ed|es)?|fail(ed|s)?|validated)\b/i);
    expect(report([file(1, false)])).toContain("Hold-out mode was off");
    expect(text).toContain("old mapping");
    expect(report([{ ...file(1), ccsrMapping: "2026-12-25" }])).toContain("corrected 2026-12-25");
    expect(() => report([file(1), { ...file(2), ccsrMapping: "2026-12-25" }])).toThrow("differ");
    expect(() => report([file(1), file(1)])).toThrow("twice");
    expect(() => report([file(1), file(2, false)])).toThrow("differ");
  });
});
