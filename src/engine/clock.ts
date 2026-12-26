import { createRng, subStreamRng, streamId } from "@deers-rock/core";
/** The rng helpers live in packages/core (Epic X M10.6); re-exported so engine imports stay as they are. */
export { createRng, subStreamRng, streamId };
export type { RngState } from "@deers-rock/core";

export interface Clock {
  tick: number;
  hospitalTimeMs: number;
  tickIntervalMs: number;
  speedMultiplier: number;
  running: boolean;
  rng: () => number;
  rngSeed: number;
}

export function createClock(speedMultiplier: number = 60, seed?: number): Clock {
  const s = seed ?? Date.now();
  const rng = createRng(s);
  return {
    tick: 0,
    hospitalTimeMs: 0,
    tickIntervalMs: 1000,
    speedMultiplier,
    running: false,
    rng: rng.next,
    rngSeed: rng.seed,
  };
}

export function tick(clock: Clock): Clock {
  const nextTick = clock.tick + 1;
  return {
    ...clock,
    tick: nextTick,
    hospitalTimeMs: nextTick * clock.tickIntervalMs * clock.speedMultiplier,
  };
}

export function cloneClockWithRng(clock: Clock, rngSeed: number): Clock {
  const rng = createRng(rngSeed);
  return { ...clock, rng: rng.next, rngSeed: rng.seed };
}

/** Seed for `restoreRng` when a snapshot recorded none (`_rngSeed` is then 0). Fixed, so every restore gives the same state. */
export const SEEDLESS_SNAPSHOT_SEED = 0;

/**
 * Rng for a sub-state that an older snapshot lacks. It depends only on the world seed and the name, never on the
 * tick, so all snapshots of one run get the same values, and it takes no draw from the world's or a handler's rng.
 */
export function restoreRng(seed: number | undefined, name: string): () => number {
  return subStreamRng(seed || SEEDLESS_SNAPSHOT_SEED, 0, streamId(`restore:${name}`));
}

/** The clock a handler sees: same time fields, rng replaced by its sub-stream. */
export function withSubStream(clock: Clock, name: string): Clock {
  return { ...clock, rng: subStreamRng(clock.rngSeed, clock.tick, streamId(name)) };
}

export function formatHospitalTime(clock: Clock): string {
  const totalMinutes = Math.floor(clock.hospitalTimeMs / 60000);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const days = Math.floor(totalMinutes / 1440);
  return days > 0
    ? `Day ${days} ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
    : `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
