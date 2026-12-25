/** Older snapshots can lack the infection-control and equipment state; restoring them must not depend on chance. */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createWorld, resumeWorld, runWorld } from "../src/engine/world.js";
import { closeJournal, initJournal, loadNearestSnapshot, saveSnapshot } from "../src/engine/journal.js";
import { biomedHandler } from "../src/engine/biomedical-engineering.js";
import { ipcHandler } from "../src/engine/ipc.js";
import { createClock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";
import type { HospitalState } from "../src/engine/state-store.js";

const TICK = 30;
let dir = "";
let db = "";

/** Writes one snapshot of a seeded run, without the named top-level keys. Returns the state that was saved. */
function writeSnapshot(...without: string[]): HospitalState {
  const w = runWorld(createWorld(20, undefined, 42), TICK);
  initJournal(db);
  saveSnapshot(TICK, w.state, w.queue, undefined, w.counters);
  closeJournal();
  const raw = new Database(db);
  const row = raw.prepare("SELECT state FROM world_snapshots").get() as { state: string };
  const d = JSON.parse(row.state);
  for (const k of without) { expect(d).toHaveProperty(k); delete d[k]; }
  raw.prepare("UPDATE world_snapshots SET state = ?").run(JSON.stringify(d));
  raw.close();
  return w.state;
}

function restore(): HospitalState {
  initJournal(db);
  const state = loadNearestSnapshot(TICK).state!;
  closeJournal();
  return state;
}

/** Restores and runs on; the journal stays closed so nothing is written back. */
const restoreAndRun = (ticks = 40) => runWorld(resumeWorld(restore(), TICK, null as never), ticks).state;

beforeEach(() => {
  closeJournal();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "dr-restore-"));
  db = path.join(dir, "j.db");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); closeJournal(); fs.rmSync(dir, { recursive: true, force: true }); });

describe("restoring a snapshot without infection-control and equipment state", () => {
  it("gives the same state every time, also after running on", () => {
    writeSnapshot("biomed", "ipc");
    const random = vi.spyOn(Math, "random");
    expect(restore()).toEqual(restore());
    expect(restoreAndRun()).toEqual(restoreAndRun());
    expect(random).not.toHaveBeenCalled();
  });

  it("works the same way when the snapshot has no seed", () => {
    writeSnapshot("biomed", "ipc", "rngSeed");
    expect(restore()).toEqual(restore());
    expect(restoreAndRun()).toEqual(restoreAndRun());
  });

  it("does not shift any other draw", () => {
    writeSnapshot();
    const complete = restoreAndRun();
    fs.rmSync(db, { force: true });
    writeSnapshot("biomed", "ipc");
    const filled = restoreAndRun();
    const others = (s: HospitalState) => ({ ...s, _biomed: null, _ipc: null });
    expect(others(filled)).toEqual(others(complete));
  });

  it("restores a complete snapshot as it was saved", () => {
    const saved = writeSnapshot();
    const back = restore();
    expect(back._biomed).toEqual(saved._biomed);
    expect(back._ipc).toEqual(saved._ipc);
  });

  it("fills a gap in a running world from the clock's seed, without extra handler draws", () => {
    const run = (handler: typeof ipcHandler | typeof biomedHandler) => {
      const state = { ...createWorld(5, undefined, 7).state, _biomed: undefined, _ipc: undefined } as unknown as HospitalState;
      state._agentState = { ...state._agentState, pool: { ...state._agentState.pool, agents: new Map() } };
      state.encounters = new Map();
      let draws = 0;
      const out = handler(state, { ...createClock(60, 7), tick: 5, rng: () => { draws++; return 0.6; } }, new EventQueue());
      return { biomed: out._biomed, ipc: out._ipc, draws };
    };
    expect(run(biomedHandler)).toEqual(run(biomedHandler));
    expect(run(biomedHandler).draws).toBe(0);
    expect(run(ipcHandler)).toEqual(run(ipcHandler));
    expect(run(ipcHandler).draws).toBe(1);
  });
});
