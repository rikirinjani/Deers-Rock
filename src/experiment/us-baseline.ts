/**
 * US baseline worker (Epic X M10.5c): one seeded world under the full US locale and US billing adapter,
 * writing per-ICD inpatient stays, length of stay and deaths so the simulator's case mix can be compared
 * with the HCUP targets in docs/us-calibration-targets.md (T-CASE-1, T-LOS-1).
 *
 *   npx tsx src/experiment/us-baseline.ts --seed 0 --ticks 14400 --patients 50 --result out.json
 *
 * Reads outcome records (append-only, one per closed inpatient encounter), so cleanup pruning does not bias them.
 * --holdout switches on the hold-out evaluation mode (the categories in US_CCSR_HOLDOUT of the US pack use the all-stay
 * averages); --pooled-suppressed gives categories with a suppressed HCUP death rate a pooled body-system rate instead of 0.
 * --random-disasters switches random disasters on again (off by default in US worlds since 2026-12-26), to reproduce earlier results.
 * Without them the US pack runs as usual. byIcd uses the diagnosis in the outcome record (the patient's first
 * listed one); byCcsr uses the encounter's principal diagnosis, which is what the stay-outcomes seam used.
 * Does not change the default (Indonesian) world; locale is set only inside this process.
 */
import { writeFileSync } from "node:fs";
import { createWorld, step } from "../engine/world.js";
import { configureCountry } from "../locale/configure-country.js";
import { useCalendar, useStayOutcomes } from "../locale/registry.js";
import { US_CCSR_MAPPING_VERSION, USCalendar, USStayOutcomes, US_CCSR_HOLDOUT } from "@deers-rock/adapter-us";
import { principalDiagnosis, summariseByCcsr, summariseSuppressed, type ClosedStay } from "./us-ccsr-output.js";

const TICKS_PER_DAY = 1440;

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1]! : fallback;
}

const seed = Number(arg("seed", "0"));
const ticks = Number(arg("ticks", "14400"));
const patients = Number(arg("patients", "50"));
const file = arg("result", "us-baseline.json");

configureCountry("US");
if (process.argv.includes("--random-disasters")) useCalendar(new USCalendar(true));

const holdout = process.argv.includes("--holdout");
if (holdout && process.argv.includes("--measure-tier")) throw new Error("--holdout and --measure-tier cannot be combined");
const pooledSuppressed = process.argv.includes("--pooled-suppressed");
if (pooledSuppressed && (holdout || process.argv.includes("--measure-tier"))) throw new Error("--pooled-suppressed cannot be combined with --holdout or --measure-tier");
if (pooledSuppressed) useStayOutcomes(new USStayOutcomes(new Set(), true));
if (holdout) useStayOutcomes(new USStayOutcomes(new Set(US_CCSR_HOLDOUT.codes)));

// --measure-tier: record the engine's risk-tier death probability per principal diagnosis (3-character ICD) at every
// discharge, with the original stay model's death roll (tier probability unchanged), to fit the US tier scaling.
const tierByIcd: Record<string, { n: number; sum: number; byRisk: Record<string, number> }> = {};
if (process.argv.includes("--measure-tier")) {
  const us = new USStayOutcomes();
  useStayOutcomes({
    config: us.config,
    dischargeDelayMinutes: (icd, u) => us.dischargeDelayMinutes(icd, u),
    deathProbability: (icd, tierProbability, risk) => {
      const e = (tierByIcd[icd.slice(0, 3)] ??= { n: 0, sum: 0, byRisk: { low: 0, moderate: 0, high: 0 } });
      e.n += 1; e.sum += tierProbability; e.byRisk[risk] = (e.byRisk[risk] ?? 0) + 1;
      return tierProbability;
    },
  });
}
const started = Date.now();
let world = createWorld(patients, undefined, seed);
// Same loop as runWorld. The principal diagnosis is read from the state before the step: the engine's clean-up (every
// 10 ticks, encounter cap) can remove a closed encounter in the tick that closed it.
const closedStays: ClosedStay[] = [];
let recordedUnderOtherIcd = 0;
let unattributedStays = 0;
let seen = world.state._outcomeRecords?.length ?? 0;
for (let i = 0; i < ticks; i++) {
  const before = world.state.encounters;
  world = step(world);
  const all = world.state._outcomeRecords ?? [];
  for (; seen < all.length; seen++) {
    const r = all[seen]!;
    if (!r.encounterId.startsWith("ENC-")) continue;
    const icd = principalDiagnosis(r.encounterId, before, world.state.encounters);
    if (icd === undefined) unattributedStays += 1;
    if (icd !== r.icdCode) recordedUnderOtherIcd += 1;
    closedStays.push({ icd: icd ?? "UNKNOWN", tick: r.dischargeTick, losDays: r.losTicks / TICKS_PER_DAY, died: r.outcome === "deceased" });
  }
}
const s = world.state;
const scenarioWindows = [...(s._scenario?.history ?? []), ...(s._scenario?.active ? [s._scenario.active] : [])]
  .map(x => ({ type: x.type, start: x.startTick, end: x.startTick + x.durationTicks }));

const records = (s._outcomeRecords ?? []).filter(r => r.encounterId.startsWith("ENC-"));
const byIcd: Record<string, { stays: number; losDaysSum: number; deaths: number; label: string }> = {};
for (const r of records) {
  const e = (byIcd[r.icdCode] ??= { stays: 0, losDaysSum: 0, deaths: 0, label: r.primaryDiagnosis });
  e.stays += 1;
  e.losDaysSum += r.losTicks / TICKS_PER_DAY;
  if (r.outcome === "deceased") e.deaths += 1;
}
const claims = Array.from(s.insuranceClaims.values());
const payerClaims: Record<string, number> = {};
for (const c of claims) payerClaims[c.payer] = (payerClaims[c.payer] ?? 0) + 1;

writeFileSync(file, JSON.stringify({
  seed, ticks, patients, simDays: ticks / TICKS_PER_DAY,
  inpatientStays: records.length,
  deaths: records.filter(r => r.outcome === "deceased").length,
  edEncounters: Array.from(s.encounters.values()).filter(e => e.id.startsWith("ED-")).length,
  totalBeds: s.beds.size,
  bedsOccupiedEnd: Array.from(s.beds.values()).filter(b => b.patientId).length,
  byIcd,
  tierByIcd,
  // scenario windows (the engine adds scenario mortalityBoost to the death roll while one is active) and every discharge,
  // so deaths inside and outside scenarios can be separated
  scenarioWindows,
  discharges: records.map(r => [r.dischargeTick, r.outcome === "deceased" ? 1 : 0]),
  // per CCSR category, by the encounter's principal diagnosis, with the held-out mark; holdoutMode says whether the
  // held-out categories really ran on the all-stay averages
  holdoutMode: holdout,
  holdoutSeed: US_CCSR_HOLDOUT.seed,
  ccsrMapping: US_CCSR_MAPPING_VERSION,
  recordedUnderOtherIcd,
  unattributedStays,
  byCcsr: summariseByCcsr(closedStays, scenarioWindows),
  // codes whose HCUP death rate is suppressed: rate used (0 by default), stays and share of stays
  suppressedDeathRates: summariseSuppressed(closedStays, scenarioWindows, pooledSuppressed),
  // claims are pruned (MAX_CLAIMS), so this is a sample of the latest claims, not the run total
  prunedClaimSamplePayers: payerClaims,
  wallSeconds: Math.round((Date.now() - started) / 1000),
}));
