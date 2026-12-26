/**
 * Per-world counters. Module-level ID counters used to be shared by every
 * world in the process, so stepping several worlds interleaved let one world's
 * activity change another's IDs and (microbiology, pathology, blood bank)
 * content. Each World now owns a WorldCounters; step() makes it current for the
 * duration of the tick. Code run outside any world uses the default instance.
 * Deliberately NOT part of HospitalState, so state hashes keep their shape.
 * Snapshots written during step() store them beside the state; a resume without
 * stored counters rebuilds them from the IDs in the state (countersFromState in
 * src/engine/world-counters.ts, which needs the engine's state type).
 */

/** One AI coder's learning state (src/engine/ai-coder.ts). */
export interface CoderProfile {
  name: string;
  specialty: string;
  baseAccuracy: number;
  /** Current learned accuracy (improves with experience) */
  accuracy: number;
  casesProcessed: number;
  correctAssignments: number;
  /** Specialty-biased ICD prefixes */
  icdPrefixes: string[];
}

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
