// Epic X, suppressed HCUP death rates: what a pooled stand-in rate would add (owner decision 2026-12-25: keep 0, test once).
//   npx tsx scripts/us-suppressed-deaths.ts --table             rate table and expected extra deaths, before any run
//   npx tsx scripts/us-suppressed-deaths.ts out-90.json ...     added deaths in `us-baseline --pooled-suppressed` results
// Descriptive only, no verdict.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { US_HCUP_CCSR_2023 } from "../src/locale/us-hcup-ccsr.js";
import { US_ICD_TO_CCSR, usDeathRateSuppressed, usMeanTierProbability, usPooledDeathRate } from "../src/locale/us-stay-outcomes.js";
import { US_TIER_BY_ICD } from "../src/locale/us-tier-mix.js";
import { ratioBySeed, suppressedSection, type BaselineFile } from "./us-holdout-compare.js";

/** Stays outside scenario windows over all stays, us-v1 (seeds 80-89): 3,247 of 3,740 (docs/us-calibration-targets.md). */
const OUTSIDE_SHARE = 3247 / 3740;
const f = (x: number, d: number): string => x.toFixed(d);

export function expectedExtra(): { icd: string; ccsr: string; ratePct: number; published: number; source: string; stays: number; plain: number; tier: number }[] {
  return Object.keys(US_ICD_TO_CCSR).filter(usDeathRateSuppressed).sort().map(icd => {
    const ccsr = US_ICD_TO_CCSR[icd]!, p = usPooledDeathRate(ccsr), [n, mean] = US_TIER_BY_ICD[icd] ?? [0, 0];
    const plain = n * OUTSIDE_SHARE * p.rate;
    return { icd, ccsr, ratePct: 100 * p.rate, published: p.published, source: p.source, stays: n, plain, tier: n > 0 ? plain * mean / usMeanTierProbability(icd) : 0 };
  });
}

export function table(): string {
  const r = expectedExtra(), s = (g: (x: (typeof r)[number]) => number): number => r.reduce((a, x) => a + g(x), 0);
  return ["| Code | CCSR | Category | Rate used (%) | Published categories | Source | Stays, seeds 70-79 | Expected deaths |", "|---|---|---|---|---|---|---|---|",
    ...r.map(x => `| ${x.icd} | ${x.ccsr} | ${US_HCUP_CCSR_2023[x.ccsr]!.name} | ${f(x.ratePct, 3)} | ${x.published} | ${x.source} | ${x.stays} | ${f(x.tier, 2)} |`),
    `| **Total** | | | | | | ${s(x => x.stays)} | **${f(s(x => x.tier), 1)}** |`, "",
    `Without the tier adjustment (stays x share outside windows x rate): ${f(s(x => x.plain), 1)}.`].join("\n");
}

export function addedDeaths(files: BaselineFile[]): string {
  if (files.length === 0) throw new Error("no result files");
  const sup = files.map(x => { if (x.suppressedDeathRates?.rule !== "pooled") throw new Error(`seed ${x.seed}: not a --pooled-suppressed result`); return x.suppressedDeathRates; });
  if (new Set(files.map(x => x.seed)).size !== files.length) throw new Error("the same seed appears twice");
  if (new Set(files.map(x => `${x.ticks}/${x.patients}/${x.ccsrMapping}`)).size > 1) throw new Error("result files differ in ticks, patients or mapping");
  const added = sup.map(x => x.deathsOutsideScenario), all = sup.map(x => x.allDeathsOutsideScenario), out = sup.map(x => x.allStaysOutsideScenario);
  const tot = (v: number[]): number => v.reduce((a, b) => a + b, 0);
  const exp = sup.map(x => tot(x.codes.map(c => c.staysOutsideScenario * c.rateUsedPct / 100)));
  const per = ratioBySeed(added, added.map(() => 1))!, rate = ratioBySeed(added, out)!;
  const ci = (c: [number, number] | null, m: number, d: number): string => c ? `${f(c[0] * m, d)} to ${f(c[1] * m, d)}` : "n/a (one seed)";
  const codes = sup[0]!.codes.map((c, i) => ({ ...c, staysOutsideScenario: tot(sup.map(x => x.codes[i]!.staysOutsideScenario)), deathsOutsideScenario: tot(sup.map(x => x.codes[i]!.deathsOutsideScenario)) }));
  return ["# Pooled rate for suppressed death rates: added deaths", "",
    `Seeds ${files.map(x => x.seed).join(", ")}; ${files[0]!.ticks} ticks. With the default (0) these codes have no deaths outside scenario windows, so every such death here is added by the pooled rate. **The pooled rate is probably too high:** rates are often hidden because deaths are rare.`, "",
    "| Deaths outside scenario windows | Value |", "|---|---|",
    `| Added (suppressed codes), all seeds | ${tot(added)} |`,
    `| Expected at the rates used, same stays | ${f(tot(exp), 1)} |`,
    `| Added per seed: mean; 95 % range of the mean; lowest to highest seed | ${f(per.value, 2)}; ${ci(per.ci, 1, 2)}; ${Math.min(...added)} to ${Math.max(...added)} |`,
    `| All deaths, all seeds (added ones included) | ${tot(all)} |`,
    `| Added share of all deaths | ${tot(all) > 0 ? f(100 * tot(added) / tot(all), 1) + " %" : "n/a"} |`,
    `| Added per 1,000 stays outside windows (95 % range) | ${f(1000 * rate.value, 2)} (${ci(rate.ci, 1000, 2)}) |`,
    `| Stays outside windows: these codes / all | ${tot(sup.map(x => x.staysOutsideScenario))} / ${tot(out)} |`, "",
    ...suppressedSection(files),
    "| Code | CCSR | Rate used (%) | Stays outside windows | Deaths | Expected |", "|---|---|---|---|---|---|",
    ...codes.sort((a, b) => b.staysOutsideScenario * b.rateUsedPct - a.staysOutsideScenario * a.rateUsedPct).map(c => `| ${c.icd} | ${c.ccsr} | ${f(c.rateUsedPct, 3)} | ${c.staysOutsideScenario} | ${c.deathsOutsideScenario} | ${f(c.staysOutsideScenario * c.rateUsedPct / 100, 2)} |`), ""].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  console.log(a.includes("--table") ? table() : addedDeaths(a.map(p => JSON.parse(readFileSync(p, "utf8")) as BaselineFile)));
}
