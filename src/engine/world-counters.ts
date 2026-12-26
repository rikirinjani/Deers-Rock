/**
 * Per-world counters: the holder and its state live once, in packages/core
 * (Epic X M10.6), and are re-exported here so engine imports stay as they are.
 * Rebuilding counters from a state needs the engine's types, so it stays here.
 */
import { createWorldCounters, type WorldCounters } from "@deers-rock/core";
import type { HospitalState } from "./state-store.js";
export { createWorldCounters, cloneCounters, C, withCounters, syncDefaultCounters } from "@deers-rock/core";
export type { WorldCounters } from "@deers-rock/core";

/** ID prefix ("PREFIX-<n>" or "PREFIX-<n>-<patient id>") of each counter that numbers records in the state. */
const ID_PREFIX: Record<string, keyof WorldCounters> = {
  CHG: "charge", SC: "scenario", MICRO: "micro", PATHO: "pathology", HD: "dialysis",
  NUT: "nutAssess", TF: "nutTube", TPN: "nutTpn", BLD: "bbUnit", TX: "bbTx", CYCLE: "cssdCycle",
  IPC: "ipc", RT: "rtPlan", FRAC: "rtFrac", DP: "dischargePlan", MAINT: "biomed",
};

/**
 * Counters that continue after the highest ID stored in a state. For states with
 * no saved counters (older snapshots, hand-built worlds): new records never reuse
 * an ID that is still present. Coder profiles can not be rebuilt and start at base.
 */
export function countersFromState(state: HospitalState): WorldCounters {
  const c = createWorldCounters();
  const raise = (key: keyof WorldCounters, n: number) => {
    if (Number.isFinite(n) && n > (c[key] as number)) (c as unknown as Record<string, number>)[key] = n;
  };
  const note = (id: unknown) => {
    if (typeof id !== "string") return;
    const m = /^([A-Z]+)-(\d+)(?:-|$)/.exec(id);
    const key = m ? ID_PREFIX[m[1]!] : undefined;
    // Respiratory orders are RT-<tick>-<patient>; radiotherapy plans are RT-<n>.
    if (key === "rtPlan" && id !== `RT-${m![2]}`) return;
    if (key) raise(key, Number(m![2]));
  };
  // Record IDs sit in map keys and in `id` fields at most a few levels deep.
  const walk = (v: unknown, depth: number): void => {
    if (v === null || typeof v !== "object" || depth > 4) return;
    if (v instanceof Map) { for (const [k, x] of v) { note(k); walk(x, depth + 1); } return; }
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
    note((v as { id?: unknown }).id);
    for (const x of Object.values(v)) walk(x, depth + 1);
  };
  walk(state, 0);
  for (const p of state.patients.values()) {
    // PAT-<tick>-<random> (later arrivals) are not numbered by the counter.
    const m = /^PAT-(\d+)$/.exec(p.id);
    if (m) raise("patient", Number(m[1]));
    const nid = (p as unknown as { identity?: { mrn?: string; nik?: { serial?: string } } }).identity;
    raise("nik", Number(nid?.nik?.serial));
    if (nid?.mrn) raise("mrn", Number(nid.mrn) - 10_000_000);
  }
  raise("nik", c.patient);
  raise("mrn", c.patient);
  for (const id of state._agentState?.pool?.agents?.keys() ?? []) raise("agent", Number(/-(\d+)$/.exec(id)?.[1]));
  for (const m of (state._mmConferences ?? []) as { id: number }[]) raise("mmConference", m.id);
  return c;
}
