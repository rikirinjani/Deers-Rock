/**
 * Epic XII 12.4: the friend's example. SCENARIO AND SENSITIVITY RUN, NOT A FORECAST.
 *
 * Reading of the example (owner chose beds per room on 2026-11-17):
 *   A: 10 Kelas 2 rooms x 2 beds                          = 20 K2 beds
 *   B:  5 Kelas 2 rooms x 2 beds + 10 Kelas 3 rooms x 4   = 10 K2 beds + 40 K3 beds
 *   C (sensitivity, bed-matched): 10 K2 beds + 10 K3 beds = 20 beds, the same capacity as A.
 *      B has 2.5 times A's beds, so A vs B mixes the class mix with extra capacity; A vs C
 *      isolates the class mix.
 * Each layout is a standalone general ward (it serves every specialty); the rest of the
 * hospital is not simulated. Same demand (own rng stream per seed and arrival rate), so the
 * two layouts are paired by seed and rate.
 *
 * One process = one (layout, rate, seed) run; it writes its RunRecord as JSON when finished,
 * so a timeout keeps the runs that completed. Long runs are heavy: Kaggle or a VPS, never the
 * laptop (owner rule).
 *
 * CLI: npx tsx src/experiment/layout-12-4.ts <A|B|C|A1|B1|C1> <arrivalsPerDay> <seed> <days> <outDir> [strict|rule-K3-K2-K1[-r]] [k1Beds]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runWorld } from "../engine/world.js";
import { createLiteScenarioWorld } from "./scenario-lite.js";
import type { HospitalLayout } from "../engine/state-store.js";
import { runRecord, type RunRecord } from "../engine/scenario-money.js";
import { STRICT_ROUTING, ruleAwareRouting, type RoutingPolicy } from "../engine/scenario-routing.js";

export type BaseLayoutKey = "A" | "B" | "C";
/** A, B, C as before (no Kelas 1 beds); A1, B1, C1 = the same plus an identical small Kelas 1 ward (ASSUMPTION: 4 beds, 2 rooms x 2 beds). */
export type LayoutKey = BaseLayoutKey | "A1" | "B1" | "C1";
export const LAYOUT_KEYS: readonly LayoutKey[] = ["A", "B", "C", "A1", "B1", "C1"];
export const K1_WARD_BEDS = 4;

export const BEDS_PER_ROOM = { "kelas-2": 2, "kelas-3": 4 } as const;

/** `k1Beds` sizes the Kelas 1 ward of A1, B1, C1 (default 4, whole 2-bed rooms); ignored for A, B, C. */
export function layoutFor(key: LayoutKey, k1Beds: number = K1_WARD_BEDS): HospitalLayout {
  if (key.endsWith("1")) {
    if (!Number.isInteger(k1Beds) || k1Beds < 2 || k1Beds % 2 !== 0) throw new Error(`k1Beds must be a positive even number, got ${k1Beds}`);
    const base = layoutFor(key.slice(0, 1) as BaseLayoutKey);
    return { ...base, name: `${base.name} + ${k1Beds} K1 beds`, wards: [...base.wards, { ward: "General K1", roomClass: "kelas-1", specialties: "general", beds: k1Beds, bedsPerRoom: 2 }] };
  }
  const room = (rooms: number, cls: "kelas-2" | "kelas-3") => rooms * BEDS_PER_ROOM[cls];
  if (key === "C") {
    return { name: "C: 10 K2 + 10 K3 beds (bed-matched to A)", wards: [
      { ward: "General K2", roomClass: "kelas-2", specialties: "general", beds: 10, bedsPerRoom: 2 },
      { ward: "General K3", roomClass: "kelas-3", specialties: "general", beds: 10, bedsPerRoom: 4 },
    ] };
  }
  return key === "A"
    ? { name: "A: 10 K2 rooms", wards: [{ ward: "General K2", roomClass: "kelas-2", specialties: "general", beds: room(10, "kelas-2"), bedsPerRoom: 2 }] }
    : { name: "B: 5 K2 + 10 K3 rooms", wards: [
        { ward: "General K2", roomClass: "kelas-2", specialties: "general", beds: room(5, "kelas-2"), bedsPerRoom: 2 },
        { ward: "General K3", roomClass: "kelas-3", specialties: "general", beds: room(10, "kelas-3"), bedsPerRoom: 4 },
      ] };
}

/** Arrivals per day: with about 5-day stays, beds demanded is about 5 x rate (A has 20 beds, B has 50). */
export const RATES = [1, 2, 3, 4, 4.5, 5, 5.5, 6, 8, 10, 14];
export const WAIT_LIMIT_MINUTES = 1440;
export const WARMUP_DAYS = 7;

/**
 * Standard scenario routing: rule-aware (BPJS Kesehatan by entitlement tier, own class first,
 * forced spill one class up, hospital absorbs). The run default is the 70/20/10 placeholder mix
 * only because a default is needed; the tier mix is UNSOURCED and results are shown across all
 * three mixes (70/20/10, 85/10/5, 50/30/20), none is "the" mix. "spill" and "strict" stay as
 * labelled sensitivities.
 */
export const STANDARD_MODE = "rule-70-20-10-r" as const;
export const TIER_MIXES = ["rule-70-20-10-r", "rule-85-10-5-r", "rule-50-30-20-r"] as const;

/** "spill" = DEFAULT_ROUTING, "strict" = own class only, "rule-70-20-10" = rule-aware with BPJS tier mix K3/K2/K1 (UNSOURCED); suffix "-r" = Kelas 1 beds reserved for the K1 tier. */
export type RoutingMode = "spill" | "strict" | `rule-${number}-${number}-${number}` | `rule-${number}-${number}-${number}-r`;

/** Parse a CLI routing label; undefined means spill. Throws on an unknown label. */
export function parseRoutingMode(label?: string): RoutingMode {
  if (!label) return STANDARD_MODE;
  if (label === "spill") return "spill";
  if (label === "strict" || /^rule-\d+-\d+-\d+(-r)?$/.test(label)) return label as RoutingMode;
  throw new Error(`unknown routing mode ${label}`);
}

export function routingFor(mode: RoutingMode): RoutingPolicy | undefined {
  if (mode === "spill") return undefined;
  if (mode === "strict") return STRICT_ROUTING;
  const m = /^rule-(\d+)-(\d+)-(\d+)(-r)?$/.exec(mode);
  if (!m) throw new Error(`unknown routing mode ${mode}`);
  return ruleAwareRouting({ "kelas-3": Number(m[1]), "kelas-2": Number(m[2]), "kelas-1": Number(m[3]) }, { reserveK1: m[4] === "-r" });
}

export interface RunFile {
  layout: LayoutKey;
  /** Routing table: "spill" = DEFAULT_ROUTING (default, also when absent in older files), "strict" = own class only. */
  routing?: RoutingMode;
  /** Kelas 1 ward size of A1, B1, C1 when it is not the default 4 (absent = 4). */
  k1Beds?: number;
  arrivalsPerDay: number;
  seed: number;
  days: number;
  waitLimitMinutes: number;
  wallSeconds: number;
  record: RunRecord;
}

export function runOne(layout: LayoutKey, arrivalsPerDay: number, seed: number, days: number, onDay?: (d: number, wallS: number) => void, routing: RoutingMode = STANDARD_MODE, k1Beds: number = K1_WARD_BEDS): RunFile {
  const t0 = Date.now();
  let w = createLiteScenarioWorld(seed, layoutFor(layout, k1Beds), { arrivalsPerDay, waitLimitMinutes: WAIT_LIMIT_MINUTES, ...(routingFor(routing) ? { routing: routingFor(routing) } : {}) });
  for (let d = 1; d <= days; d++) {
    w = runWorld(w, 1440);
    onDay?.(d, (Date.now() - t0) / 1000);
  }
  return { layout, routing, ...(layout.endsWith("1") && k1Beds !== K1_WARD_BEDS ? { k1Beds } : {}), arrivalsPerDay, seed, days, waitLimitMinutes: WAIT_LIMIT_MINUTES, wallSeconds: (Date.now() - t0) / 1000, record: runRecord(w.state) };
}

if (process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("layout-12-4.ts")) {
  const [key, rate, seed, days, outDir, mode, k1] = process.argv.slice(2);
  const routing: RoutingMode = parseRoutingMode(mode);
  if (!key || !rate || !seed || !days || !outDir || !(LAYOUT_KEYS as readonly string[]).includes(key)) {
    console.error("usage: layout-12-4.ts <A|B|C|A1|B1|C1> <arrivalsPerDay> <seed> <days> <outDir> [mode] [k1Beds]");
    process.exit(2);
  }
  const k1Beds = k1 === undefined ? K1_WARD_BEDS : Number(k1);
  const f = runOne(key as LayoutKey, Number(rate), Number(seed), Number(days), (d, s) => console.error(`${key} rate=${rate} seed=${seed} day ${d}/${days} wall ${s.toFixed(0)}s`), routing, k1Beds);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${key}_r${rate}_s${seed}${routing === "spill" ? "" : `_${routing}`}${f.k1Beds ? `_k${f.k1Beds}` : ""}.json`), JSON.stringify(f));
  console.error(`done ${key} r${rate} s${seed} in ${f.wallSeconds.toFixed(0)}s, admitted ${f.record.ledger.length}`);
}
