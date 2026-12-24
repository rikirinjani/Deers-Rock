import { describe, it, expect } from "vitest";
import { layoutFor, runOne } from "../src/experiment/layout-12-4.js";
import { pairRuns } from "../src/experiment/layout-12-4-report.js";
import { buildK1Report, k1Result, k1Rows, smallestSize, K1_KEY } from "../src/experiment/layout-12-4-k1size.js";

const MODE = "rule-50-30-20-r" as const;

describe("Epic XII Kelas 1 ward size sweep", () => {
  it("sizes only the Kelas 1 ward, and defaults to 4 beds", () => {
    expect(layoutFor("A1")).toEqual(layoutFor("A1", 4));
    expect(layoutFor("B1", 8).wards.map((w) => w.beds)).toEqual([10, 40, 8]);
    expect(layoutFor("A", 8)).toEqual(layoutFor("A"));
    expect(() => layoutFor("A1", 3)).toThrow(/even/);
    expect(() => layoutFor("A1", 0)).toThrow(/even/);
  });

  it("the reserved ward behaves the same in every base layout, and size changes nothing else", () => {
    const a = runOne("A1", 14, 1, 9, undefined, MODE, 2), b = runOne("B1", 14, 1, 9, undefined, MODE, 2);
    const big = runOne("A1", 14, 1, 9, undefined, MODE, 12);
    expect(a.record.ledger.some((e) => e.roomClass === "kelas-1")).toBe(true);
    expect(k1Rows(a.record)).toBe(k1Rows(b.record));
    const rest = (r: typeof a) => r.record.ledger.filter((e) => e.roomClass !== "kelas-1");
    expect(rest(a)).toEqual(rest(big));
    expect(k1Result(a).diverted).toBeGreaterThan(k1Result(big).diverted);
    expect(a.k1Beds).toBe(2);
    expect(pairRuns([a, b], "B1", MODE)).toEqual([]);
    expect(buildK1Report([a, big])).toMatch(/\| 12 \|/);
  });

  it("counts diversion by arrival cohort", () => {
    const D = 1440, end = 28 * D;
    const arrivalTicks = [6 * D, 8 * D, 9 * D, end - 100];
    const f = { layout: "A1", routing: MODE, arrivalsPerDay: 1, seed: 1, days: 28, waitLimitMinutes: D, wallSeconds: 0, record: {
      endTick: end, bedsByClass: { "kelas-1": 4 }, ledger: [], arrivalTicks, arrivalKeys: arrivalTicks.map(() => K1_KEY), arrivalDigest: "",
      divertedLog: [6 * D, 8 * D].map((t) => ({ tick: t + D + 1, payer: "BPJS Kesehatan", routeKey: K1_KEY })), stillQueued: 1,
    } } as const;
    expect(k1Result(f as never)).toMatchObject({ arrivals: 2, diverted: 1, share: 0.5 });
  });

  it("applies the size rule", () => {
    const ok = [0, 0, 0, 0.05, 0.5], bad = [0, 0, 0, 0.06, 0.5];
    expect(smallestSize(new Map([[8, ok], [2, bad], [4, ok]]))).toBe(4);
    expect(smallestSize(new Map([[2, bad]]))).toBeNull();
  });

  it("a mix with no Kelas 1 share produces no K1-tier arrivals", () => {
    const r = runOne("A", 14, 1, 5, undefined, "rule-70-20-0-r").record;
    expect(r.arrivalKeys!.length).toBeGreaterThan(20);
    expect(r.arrivalKeys).not.toContain(K1_KEY);
  });
});
