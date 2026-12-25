// Epic X category hold-out: simulated stay outcomes against the HCUP 2023 values, for held-out and other categories
// separately. Reads us-baseline result files; writes Markdown to stdout. Descriptive only, no verdict.
//
//   npx tsx scripts/us-holdout-compare.ts out-90.json out-91.json ...
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { US_HCUP_CCSR_2023 } from "../src/locale/us-hcup-ccsr.js";
import { US_ALL_STAY_DEATH_RATE_2023, US_ICD_TO_CCSR, US_MEAN_LOS_DAYS_2023 } from "../src/locale/us-stay-outcomes.js";
import { US_CCSR_HOLDOUT } from "../src/locale/us-ccsr-holdout.js";
import { MAPPING_AT_DRAW } from "./us-ccsr-holdout-draw.js";
import type { CcsrSummary, SuppressedSummary } from "../src/experiment/us-ccsr-output.js";

export interface BaselineFile { seed: number; ticks: number; patients: number; holdoutMode: boolean; holdoutSeed: number; ccsrMapping?: string; byCcsr: Record<string, CcsrSummary>; suppressedDeathRates?: SuppressedSummary }

const T975 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
const t975 = (df: number): number => T975[df - 1] ?? 1.96;

/** Wilson 95 % interval for a proportion. */
export function wilson(k: number, n: number): [number, number] | null {
  if (n === 0) return null;
  const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - h) / d), Math.min(1, (c + h) / d)];
}

/** Ratio sum(y)/sum(n) over seeds with a 95 % t interval from the spread between seeds; null interval for one seed. */
export function ratioBySeed(y: number[], n: number[]): { value: number; ci: [number, number] | null } | null {
  const N = n.reduce((a, b) => a + b, 0), k = n.length;
  if (N === 0) return null;
  const value = y.reduce((a, b) => a + b, 0) / N;
  if (k < 2) return { value, ci: null };
  const ss = y.reduce((a, v, i) => a + (v - value * n[i]!) ** 2, 0);
  const h = t975(k - 1) * Math.sqrt(k / (k - 1) * ss) / N;
  return { value, ci: [value - h, value + h] };
}

const f = (x: number | null | undefined, d: number): string => x === null || x === undefined ? "n/a" : x.toFixed(d);
const range = (ci: [number, number] | null, d: number, m = 1): string => ci ? `${f(ci[0] * m, d)} to ${f(ci[1] * m, d)}` : "n/a";

/** Lists the codes with a suppressed HCUP death rate, the rule used for them and their share of the closed stays. */
export function suppressedSection(files: BaselineFile[]): string[] {
  const map = files[0]!.ccsrMapping ? US_ICD_TO_CCSR : MAPPING_AT_DRAW;
  const isSup = (c: string): boolean => US_HCUP_CCSR_2023[c]?.deathPct === null;
  let all = 0, sup = 0;
  for (const x of files) for (const [c, e] of Object.entries(x.byCcsr)) { all += e.stays; if (isSup(c)) sup += e.stays; }
  const pooled = files[0]!.suppressedDeathRates?.rule === "pooled";
  return ["## Suppressed death rates", "",
    `HCUPnet publishes no death rate for the categories of these codes; the runs used ${pooled ? "**a pooled body-system rate (evaluation mode)**" : "**0**"}: ${Object.keys(map).filter(i => isSup(map[i]!)).sort().join(", ")}.`, "",
    `They are ${sup} of ${all} closed stays (${f(all > 0 ? 100 * sup / all : null, 1)} %).`, ""];
}

export function report(files: BaselineFile[]): string {
  if (files.length === 0) throw new Error("no result files");
  const first = files[0]!;
  for (const x of files) {
    if (!x.byCcsr) throw new Error(`seed ${x.seed}: no byCcsr (older us-baseline output)`);
    if (x.holdoutMode !== first.holdoutMode || x.ticks !== first.ticks || x.patients !== first.patients || x.ccsrMapping !== first.ccsrMapping || x.suppressedDeathRates?.rule !== first.suppressedDeathRates?.rule) throw new Error("result files differ in mode, ticks, patients or mapping");
    if (x.holdoutSeed !== US_CCSR_HOLDOUT.seed) throw new Error(`seed ${x.seed}: made with another hold-out list`);
  }
  if (new Set(files.map(x => x.seed)).size !== files.length) throw new Error("the same seed appears twice");
  const mode = first.holdoutMode;
  const L: string[] = [
    "# US category hold-out: simulated stay outcomes against HCUP 2023", "",
    `Seeds ${files.map(x => x.seed).join(", ")}; ${first.ticks} ticks; ${first.patients} starting patients; hold-out mode **${mode ? "on" : "off"}**; list seed ${US_CCSR_HOLDOUT.seed}; ICD-to-CCSR mapping: **${first.ccsrMapping ? `corrected ${first.ccsrMapping}` : "old mapping (before the 2026-12-25 corrections)"}**.`, "",
    `**What this measures:** how well averages fill in for missing categories. In hold-out mode the held-out categories run on the all-stay mean length of stay (${US_MEAN_LOS_DAYS_2023} days) and death rate (${f(100 * US_ALL_STAY_DEATH_RATE_2023, 2)} %), so their gap to HCUP shows how far those categories lie from the average. It is not an independent test of the simulator as a US hospital. The other categories run on their own HCUP values, so their gap shows what the simulator adds (cut-off of open stays, sampling, risk tiers).`, "",
  ];
  if (!mode) L.push("**Hold-out mode was off:** the held-out categories ran on their own HCUP values here, so this is a reference run, not a hold-out comparison.", "");
  L.push("Ranges are 95 %. Group rows: t interval from the spread between seeds. Category rows: t interval over stays for length of stay, Wilson interval for deaths; stays are treated as independent and many categories are read at once, so single rows are weak evidence. Deaths count only discharges outside scenario windows. Only stays that closed inside the run are counted, so long stays read short.", "");

  const codes = Object.keys(US_HCUP_CCSR_2023).filter(c => files.some(x => x.byCcsr[c]));
  const held = new Set(US_CCSR_HOLDOUT.codes);
  const groups: [string, string[]][] = [["Held-out", codes.filter(c => held.has(c))], ["Other", codes.filter(c => !held.has(c))]];
  L.push("## Groups", "",
    "Expected = HCUP values at the simulated mix of the same stays. Death columns use only categories with a published HCUP death rate.", "",
    "| Group | Stays | Simulated mean stay (d) | Expected (d) | Difference (d) | 95 % range | Stays outside scenarios | Deaths | Expected deaths | Difference (percentage points) | 95 % range |",
    "|---|---|---|---|---|---|---|---|---|---|---|");
  for (const [name, list] of groups) {
    const sum = (x: BaselineFile, cs: string[], g: (e: CcsrSummary, c: string) => number): number => cs.reduce((a, c) => a + (x.byCcsr[c] ? g(x.byCcsr[c]!, c) : 0), 0);
    const losCodes = list.filter(c => US_HCUP_CCSR_2023[c]!.los !== null);
    const deathCodes = list.filter(c => US_HCUP_CCSR_2023[c]!.deathPct !== null);
    const n = files.map(x => sum(x, losCodes, e => e.stays));
    const obs = files.map(x => sum(x, losCodes, e => e.losDaysSum));
    const exp = files.map(x => sum(x, losCodes, (e, c) => e.stays * US_HCUP_CCSR_2023[c]!.los!));
    const nd = files.map(x => sum(x, deathCodes, e => e.staysOutsideScenario));
    const od = files.map(x => sum(x, deathCodes, e => e.deathsOutsideScenario));
    const ed = files.map(x => sum(x, deathCodes, (e, c) => e.staysOutsideScenario * US_HCUP_CCSR_2023[c]!.deathPct! / 100));
    const tot = (v: number[]): number => v.reduce((a, b) => a + b, 0);
    const dl = ratioBySeed(obs.map((v, i) => v - exp[i]!), n), dd = ratioBySeed(od.map((v, i) => v - ed[i]!), nd);
    L.push(`| ${name} | ${tot(n)} | ${f(ratioBySeed(obs, n)?.value, 2)} | ${f(ratioBySeed(exp, n)?.value, 2)} | ${f(dl?.value, 2)} | ${range(dl?.ci ?? null, 2)} | ${tot(nd)} | ${tot(od)} | ${f(tot(ed), 1)} | ${f(dd ? 100 * dd.value : null, 2)} | ${range(dd?.ci ?? null, 2, 100)} |`);
  }
  const unmapped = files.reduce((a, x) => a + (x.byCcsr["UNMAPPED"]?.stays ?? 0), 0);
  L.push("", `Stays without a CCSR category (in neither group): ${unmapped}.`, "");
  if (files.length < 2) L.push("One seed only: no range between seeds can be given.", "");

  L.push(...suppressedSection(files));

  for (const [name, list] of groups) {
    L.push(`## ${name} categories`, "",
      "| CCSR | Name | Stays | Simulated mean stay (d) | 95 % range | HCUP (d) | Stays outside scenarios | Deaths | Simulated death rate (%) | 95 % range | HCUP (%) |",
      "|---|---|---|---|---|---|---|---|---|---|---|");
    for (const c of list) {
      let n = 0, s = 0, q = 0, m = 0, k = 0;
      for (const x of files) { const e = x.byCcsr[c]; if (e) { n += e.stays; s += e.losDaysSum; q += e.losDaysSqSum; m += e.staysOutsideScenario; k += e.deathsOutsideScenario; } }
      const mean = n > 0 ? s / n : null;
      const h = n > 1 ? t975(n - 1) * Math.sqrt(Math.max(0, (q - s * s / n) / (n - 1)) / n) : null;
      const hc = US_HCUP_CCSR_2023[c]!;
      L.push(`| ${c} | ${hc.name} | ${n} | ${f(mean, 2)} | ${mean !== null && h !== null ? range([mean - h, mean + h], 2) : "n/a"} | ${f(hc.los, 1)} | ${m} | ${k} | ${f(m > 0 ? 100 * k / m : null, 2)} | ${range(wilson(k, m), 2, 100)} | ${hc.deathPct === null ? "suppressed" : f(hc.deathPct, 2)} |`);
    }
    L.push("");
  }
  return L.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(report(process.argv.slice(2).map(p => JSON.parse(readFileSync(p, "utf8")) as BaselineFile)));
}
