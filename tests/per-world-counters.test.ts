import { describe, it, expect, afterEach } from "vitest";
import { createWorld, step, type World } from "../src/engine/world.js";

function norm(v: unknown): unknown {
  if (v instanceof Map) return { __map: [...v.entries()].map(([k, x]) => [k, norm(x)]) };
  if (v instanceof Set) return { __set: [...v].map(norm) };
  if (Array.isArray(v)) return v.map(norm);
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v as object).sort()) o[k] = norm((v as Record<string, unknown>)[k]);
    return o;
  }
  return v;
}
const json = (w: World) => JSON.stringify(norm(w.state));

function runInterleaved(inject: boolean, steps: number): string[] {
  const W = [0, 1, 2].map((i) => createWorld(45, undefined, 42 + i));
  if (inject) {
    W[0]!.queue.schedule("supply_chain_pressure", 0, { pressure: 0.8 });
    W[0]!.queue.schedule("active_disaster", 0, { disasterType: "natural-disaster" });
  }
  for (let s = 0; s < steps; s++) for (let i = 0; i < 3; i++) W[i] = step(W[i]!);
  return W.map(json);
}

function runAlone(seed: number, steps: number): string {
  let w = createWorld(45, undefined, seed);
  for (let s = 0; s < steps; s++) w = step(w);
  return json(w);
}

describe("per-world counters: worlds in one process do not affect each other", () => {
  const saved = process.env.DR_ADMISSION_PROB;
  afterEach(() => {
    if (saved === undefined) delete process.env.DR_ADMISSION_PROB; else process.env.DR_ADMISSION_PROB = saved;
  });

  for (const gate of ["default", "1"]) {
    it(`intervention in world A leaves B and C identical (DR_ADMISSION_PROB=${gate})`, () => {
      if (gate === "1") process.env.DR_ADMISSION_PROB = "1"; else delete process.env.DR_ADMISSION_PROB;
      const base = runInterleaved(false, 200);
      const inj = runInterleaved(true, 200);
      expect(inj[0]).not.toEqual(base[0]); // the injection really changed A
      expect(inj[1]).toEqual(base[1]);
      expect(inj[2]).toEqual(base[2]);
    }, 120_000);
  }

  it("a world run alone equals the same world run interleaved with others", () => {
    delete process.env.DR_ADMISSION_PROB;
    const inter = runInterleaved(false, 120);
    for (let i = 0; i < 3; i++) expect(runAlone(42 + i, 120)).toEqual(inter[i]);
  }, 120_000);
});
