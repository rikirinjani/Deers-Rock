/**
 * Per-world counters. Module-level ID counters used to be shared by every
 * world in the process, so stepping several worlds interleaved let one world's
 * activity change another's IDs and (microbiology, pathology, blood bank)
 * content. Each World now owns a WorldCounters; step() makes it current for the
 * duration of the tick. Code run outside any world uses the default instance.
 * Deliberately NOT part of HospitalState, so state hashes keep their shape.
 * Snapshots written during step() store them beside the state; a resume without
 * stored counters rebuilds them from the IDs in the state (countersFromState).
 */
import type { CoderProfile } from "./ai-coder.js";
import type { HospitalState } from "./state-store.js";

export interface WorldCounters {
  agent: number; patient: number; nik: number; mrn: number;
  charge: number; scenario: number; micro: number; pathology: number;
  dialysis: number; nutAssess: number; nutTube: number; nutTpn: number;
  bbUnit: number; bbTx: number; cssdCycle: number; cssdTray: number;
  ipc: number; rtPlan: number; rtFrac: number; mmConference: number;
  dischargePlan: number; biomed: number;
  /** AI coder learned accuracy, keyed by coder name; null = base values. */
  coderProfiles: CoderProfile[] | null;
}

export function createWorldCounters(): WorldCounters {
  return {
    agent: 0, patient: 0, nik: 0, mrn: 0, charge: 0, scenario: 0, micro: 0, pathology: 0,
    dialysis: 0, nutAssess: 0, nutTube: 0, nutTpn: 0, bbUnit: 0, bbTx: 0,
    cssdCycle: 0, cssdTray: 0, ipc: 0, rtPlan: 0, rtFrac: 0, mmConference: 0,
    dischargePlan: 0, biomed: 0, coderProfiles: null,
  };
}

/** Independent copy (coder profiles are mutated in place). */
export function cloneCounters(c: WorldCounters): WorldCounters {
  return { ...c, coderProfiles: c.coderProfiles?.map(p => ({ ...p, icdPrefixes: [...p.icdPrefixes] })) ?? null };
}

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

let current: WorldCounters = createWorldCounters();

/** Counters of the world currently executing (or the default context). */
export function C(): WorldCounters { return current; }

/** Run fn with `c` as the current counters; restores the previous ones. */
export function withCounters<T>(c: WorldCounters, fn: () => T): T {
  const prev = current;
  current = c;
  try { return fn(); } finally { current = prev; }
}

const defaultCounters = current;

/**
 * Legacy path: code that calls handlers directly on a world's state (unit tests,
 * tools) without step() runs on the default context. createWorld copies its
 * post-creation counters there so such callers continue where creation left
 * off, exactly as when the counters were module globals. step() never uses it.
 */
export function syncDefaultCounters(c: WorldCounters): void {
  Object.assign(defaultCounters, c);
  defaultCounters.coderProfiles = null;
}
