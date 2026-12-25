/**
 * Per-CCSR-category summary of closed inpatient stays for us-baseline, with the held-out mark (Epic X category hold-out).
 * Pure functions: no RNG, no clock, no engine state.
 */
import { US_HCUP_CCSR_2023 } from "../locale/us-hcup-ccsr.js";
import { US_ICD_TO_CCSR, usCcsrOf, usDeathRateSuppressed, usPooledDeathRate } from "../locale/us-stay-outcomes.js";
import { US_CCSR_HOLDOUT } from "../locale/us-ccsr-holdout.js";

export interface ClosedStay { icd: string; tick: number; losDays: number; died: boolean }
export interface ScenarioWindow { start: number; end: number }

export interface CcsrSummary {
  name: string;
  heldOut: boolean;
  stays: number;
  losDaysSum: number;
  losDaysSqSum: number;
  meanLosDays: number | null;
  deaths: number;
  staysOutsideScenario: number;
  deathsOutsideScenario: number;
}

/** Principal diagnosis of an encounter closed in this step: from the state before the step, else from the one after it. */
export function principalDiagnosis(id: string, before: ReadonlyMap<string, { primaryDiagnosis?: string }>, after: ReadonlyMap<string, { primaryDiagnosis?: string }>): string | undefined {
  return before.get(id)?.primaryDiagnosis ?? after.get(id)?.primaryDiagnosis;
}

/** Key for stays whose principal diagnosis has no CCSR category in the map. */
export const UNMAPPED = "UNMAPPED";

/**
 * True when no scenario boost applied to a discharge at this tick. Discharges run at the start of a tick, before the
 * scenario handler, so the boost of a scenario [start, end) reaches the discharges of ticks start+1 .. end.
 */
export function outsideScenario(tick: number, windows: readonly ScenarioWindow[]): boolean {
  return !windows.some(w => tick > w.start && tick <= w.end);
}

/**
 * Every mapped or held-out category (zero stays included), sorted by code, plus UNMAPPED when it occurs. A held-out
 * category that a later mapping correction left without codes (NVS015) stays in the output with zero stays.
 */
export function summariseByCcsr(stays: readonly ClosedStay[], windows: readonly ScenarioWindow[]): Record<string, CcsrSummary> {
  const held = new Set(US_CCSR_HOLDOUT.codes);
  const empty = (name: string, heldOut: boolean): CcsrSummary =>
    ({ name, heldOut, stays: 0, losDaysSum: 0, losDaysSqSum: 0, meanLosDays: null, deaths: 0, staysOutsideScenario: 0, deathsOutsideScenario: 0 });
  const out: Record<string, CcsrSummary> = {};
  for (const code of [...new Set([...Object.values(US_ICD_TO_CCSR), ...held])].sort()) out[code] = empty(US_HCUP_CCSR_2023[code]!.name, held.has(code));
  for (const s of stays) {
    const e = (out[usCcsrOf(s.icd) ?? UNMAPPED] ??= empty("not mapped", false));
    e.stays += 1;
    e.losDaysSum += s.losDays;
    e.losDaysSqSum += s.losDays * s.losDays;
    if (s.died) e.deaths += 1;
    if (outsideScenario(s.tick, windows)) {
      e.staysOutsideScenario += 1;
      if (s.died) e.deathsOutsideScenario += 1;
    }
  }
  for (const e of Object.values(out)) if (e.stays > 0) e.meanLosDays = e.losDaysSum / e.stays;
  return out;
}

export interface SuppressedCode { icd: string; ccsr: string; rateUsedPct: number; stays: number; staysOutsideScenario: number; deaths: number; deathsOutsideScenario: number }
export interface SuppressedSummary {
  /** "zero" = the default; "pooled" = usPooledDeathRate (evaluation mode). */
  rule: "zero" | "pooled";
  codes: SuppressedCode[];
  stays: number;
  shareOfStays: number | null;
  staysOutsideScenario: number;
  deathsOutsideScenario: number;
  allStaysOutsideScenario: number;
  allDeathsOutsideScenario: number;
}

/** Every mapped code whose category death rate HCUPnet suppresses, with the rate used and its share of the closed stays. */
export function summariseSuppressed(stays: readonly ClosedStay[], windows: readonly ScenarioWindow[], pooled: boolean): SuppressedSummary {
  const codes = new Map<string, SuppressedCode>();
  for (const icd of Object.keys(US_ICD_TO_CCSR).filter(usDeathRateSuppressed).sort()) {
    const ccsr = US_ICD_TO_CCSR[icd]!;
    codes.set(icd, { icd, ccsr, rateUsedPct: pooled ? 100 * usPooledDeathRate(ccsr).rate : 0, stays: 0, staysOutsideScenario: 0, deaths: 0, deathsOutsideScenario: 0 });
  }
  let allOut = 0, allDeathsOut = 0;
  for (const s of stays) {
    const out = outsideScenario(s.tick, windows);
    if (out) { allOut += 1; if (s.died) allDeathsOut += 1; }
    const e = codes.get(s.icd.slice(0, 3));
    if (!e) continue;
    e.stays += 1;
    if (s.died) e.deaths += 1;
    if (out) { e.staysOutsideScenario += 1; if (s.died) e.deathsOutsideScenario += 1; }
  }
  const list = [...codes.values()];
  const sum = (f: (c: SuppressedCode) => number): number => list.reduce((a, c) => a + f(c), 0);
  const n = sum(c => c.stays);
  return {
    rule: pooled ? "pooled" : "zero", codes: list, stays: n, shareOfStays: stays.length > 0 ? n / stays.length : null,
    staysOutsideScenario: sum(c => c.staysOutsideScenario), deathsOutsideScenario: sum(c => c.deathsOutsideScenario),
    allStaysOutsideScenario: allOut, allDeathsOutsideScenario: allDeathsOut,
  };
}
