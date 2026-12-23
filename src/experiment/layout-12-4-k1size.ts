/**
 * Epic XII 12.4 follow-up: Kelas 1 ward size sweep. SCENARIO AND SENSITIVITY, NOT A FORECAST.
 *
 * Kelas 1 beds are reserved for the K1 entitlement tier and that tier uses no other class, so the
 * ward does not interact with the rest of the layout: the sweep runs on A1 only and holds for B1
 * and C1 (checked on spot runs with `k1Rows`). It therefore says nothing about A versus B or C.
 *
 * SIZE RULE (fixed before any sweep result was seen): the smallest tested size at which at least
 * 80 percent of seeds divert at most 5 percent of K1-tier arrivals. Both numbers are ASSUMPTIONS.
 *
 * CLI: npx tsx src/experiment/layout-12-4-k1size.ts <runDir> <outFile.md>
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { reportFromRecord, type RunRecord } from "../engine/scenario-money.js";
import { K1_WARD_BEDS, WARMUP_DAYS, type RunFile } from "./layout-12-4.js";
import { median } from "./layout-12-4-breakeven.js";

export const K1_KEY = "BPJS Kesehatan|kelas-1";
export const MAX_DIVERTED_SHARE = 0.05;
export const SEED_SHARE = 0.8;

/** Everything the Kelas 1 ward did, for checking that it is the same in every base layout. */
export function k1Rows(rec: RunRecord): string {
  return JSON.stringify([rec.ledger.filter((e) => e.roomClass === "kelas-1"), rec.divertedLog.filter((d) => d.routeKey === K1_KEY)]);
}

export interface K1Result { arrivals: number; diverted: number; share: number; occupancy: number; marginIdr: number; bedDays: number }

/**
 * Diversion is counted by arrival cohort: K1-tier patients who arrived after the warm-up and early
 * enough for their wait limit to pass before the run ends. A diverted patient leaves the queue
 * waitLimit + 1 ticks after arrival. Margin is the ward's own (default money settings, no fixed cost).
 */
export function k1Result(f: RunFile): K1Result {
  const r = f.record, w = WARMUP_DAYS * 1440, lag = f.waitLimitMinutes + 1;
  const inCohort = (arrivalTick: number) => arrivalTick >= w && arrivalTick + lag <= r.endTick;
  const arrivals = r.arrivalTicks.filter((t, i) => r.arrivalKeys?.[i] === K1_KEY && inCohort(t)).length;
  const diverted = r.divertedLog.filter((d) => d.routeKey === K1_KEY && inCohort(d.tick - lag)).length;
  const beds = r.bedsByClass["kelas-1"] ?? 0;
  const ward = reportFromRecord({ ...r, bedsByClass: { "kelas-1": beds }, ledger: r.ledger.filter((e) => e.roomClass === "kelas-1") }, { warmupTicks: w });
  return { arrivals, diverted, share: arrivals > 0 ? diverted / arrivals : 0, occupancy: ward.occupancy, marginIdr: ward.marginIdr, bedDays: ward.availableBedDays };
}

/** Smallest size meeting the size rule, or null. `shares` maps size to per-seed diverted shares. */
export function smallestSize(shares: Map<number, number[]>): number | null {
  for (const size of [...shares.keys()].sort((a, b) => a - b)) {
    const xs = shares.get(size)!;
    if (xs.length > 0 && xs.filter((x) => x <= MAX_DIVERTED_SHARE).length / xs.length >= SEED_SHARE) return size;
  }
  return null;
}

export function buildK1Report(files: RunFile[]): string {
  const runs = files.filter((f) => f.layout === "A1" && /^rule-.*-r$/.test(f.routing ?? ""));
  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  const num = (xs: number[]) => uniq(xs).sort((a, b) => a - b);
  const size = (f: RunFile) => f.k1Beds ?? K1_WARD_BEDS;
  const mixes = uniq(runs.map((f) => f.routing!)), sizes = num(runs.map(size)), rates = num(runs.map((f) => f.arrivalsPerDay)), seeds = num(runs.map((f) => f.seed));
  const by = new Map(runs.map((f) => [`${f.routing}|${size(f)}|${f.arrivalsPerDay}|${f.seed}`, k1Result(f)]));
  const cell = (m: string, z: number, r: number) => seeds.map((s) => {
    const x = by.get(`${m}|${z}|${r}|${s}`);
    if (!x) throw new Error(`missing run: ${m}, ${z} beds, rate ${r}, seed ${s}`);
    return x;
  });
  const L: string[] = [];
  const add = (s = "") => L.push(s);
  const table = (m: string, f: (xs: K1Result[], z: number, r: number) => string) => {
    add(`| Kelas 1 beds | ${rates.map((r) => `${r}/day`).join(" | ")} |`);
    add(`|---|${rates.map(() => "---").join("|")}|`);
    for (const z of sizes) add(`| ${z} | ${rates.map((r) => f(cell(m, z, r), z, r)).join(" | ")} |`);
    add();
  };
  const pct = (x: number) => (x * 100).toFixed(0);
  add("# Epic XII 12.4 follow-up: Kelas 1 ward size sweep");
  add();
  add("> **SCENARIO AND SENSITIVITY OUTPUT, NOT A FORECAST.** Not validated against any hospital. The tier mix, costs, tariffs, stay lengths and arrival rates are unsourced or unchecked inputs.");
  add();
  add(`Layout A plus a Kelas 1 ward of ${sizes.join(", ")} beds (2 per room), reserved for the K1 tier of BPJS Kesehatan. ${seeds.length} seeds, ${runs[0]?.days ?? 0} days, first ${WARMUP_DAYS} dropped, arrival rates are for the whole ward block. K1-tier patients use no other class, so the ward does not affect the rest of the layout and **this sweep does not change any A versus B or C comparison**.`);
  add();
  add(`**Size rule (fixed before the results):** smallest tested size at which at least ${pct(SEED_SHARE)}% of seeds divert at most ${pct(MAX_DIVERTED_SHARE)}% of K1-tier arrivals. Both thresholds are assumptions.`);
  add();
  add("## Smallest ward meeting the size rule");
  add();
  add(`| tier mix K3/K2/K1 | ${rates.map((r) => `${r}/day`).join(" | ")} |`);
  add(`|---|${rates.map(() => "---").join("|")}|`);
  for (const m of mixes) add(`| ${m.slice(5, -2).replace(/-/g, "/")} | ${rates.map((r) => smallestSize(new Map(sizes.map((z) => [z, cell(m, z, r).map((x) => x.share)]))) ?? `above ${sizes[sizes.length - 1]}`).join(" | ")} |`);
  add();
  for (const m of mixes) {
    add(`## Tier mix ${m.slice(5, -2).replace(/-/g, "/")}`);
    add();
    add(`K1-tier arrivals counted, median per seed: ${rates.map((r) => `${median(cell(m, sizes[0]!, r).map((x) => x.arrivals))} at ${r}/day`).join(", ")}.`);
    add();
    add("K1-tier arrivals diverted, percent, median (min to max across seeds):");
    add();
    table(m, (xs) => { const v = xs.map((x) => x.share); return `${pct(median(v))} (${pct(Math.min(...v))} to ${pct(Math.max(...v))})`; });
    add("Ward occupancy, percent, median:");
    add();
    table(m, (xs) => pct(median(xs.map((x) => x.occupancy))));
    add("Break-even fixed cost of the whole ward, k IDR per available bed-day, median (ward margin at default money settings divided by its bed-days; the ward loses money above this):");
    add();
    table(m, (xs) => (median(xs.map((x) => x.marginIdr / x.bedDays)) / 1000).toFixed(0));
    add("Break-even fixed cost of the beds added since the previous size, k IDR per added bed-day, median of paired seeds:");
    add();
    table(m, (xs, z, r) => {
      const i = sizes.indexOf(z);
      if (i === 0) return "-";
      const prev = cell(m, sizes[i - 1]!, r);
      return (median(xs.map((x, s) => (x.marginIdr - prev[s]!.marginIdr) / (x.bedDays - prev[s]!.bedDays))) / 1000).toFixed(0);
    });
  }
  return L.join("\n");
}

if (process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("layout-12-4-k1size.ts")) {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) { console.error("usage: layout-12-4-k1size.ts <runDir> <outFile.md>"); process.exit(2); }
  const files = readdirSync(dir).filter((f) => /^A1_r.*\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), "utf-8")) as RunFile);
  writeFileSync(out, buildK1Report(files));
  console.error(`wrote ${out} from ${files.length} runs`);
}
