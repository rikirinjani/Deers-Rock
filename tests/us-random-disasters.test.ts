/**
 * Random disasters are a country setting (ICalendar.randomDisasters): on in Indonesia, off by default in US worlds
 * (owner decision 2026-12-26). Disasters started on purpose work everywhere.
 */
import { describe, it, expect, afterEach } from "vitest";
import { USCalendar } from "@deers-rock/adapter-us";
import { configureCountry } from "../src/locale/configure-country.js";
import { useCalendar } from "../src/locale/registry.js";
import { createWorld, runWorld, step } from "../src/engine/world.js";
import { scenarioHandler, type ActiveScenario } from "../src/engine/scenario.js";
import { withSubStream } from "../src/engine/clock.js";
import { runSeedWorld } from "../src/experiment/runner.js";

afterEach(() => { configureCountry("ID"); });

const SEED = 7;
const starts = (list: ActiveScenario[]) => list.map(s => `${s.type}@${s.startTick}`);

/** The scenario handler alone, on the ticks and rng sub-stream the world gives it; returns every disaster it started. */
function disastersOver(ticks: number): string[] {
  const w = createWorld(1, undefined, SEED);
  let state = w.state;
  for (let tick = 5; tick <= ticks; tick += 5) {
    state = scenarioHandler(state, withSubStream({ ...w.clock, tick }, "scenarioHandler"), w.queue);
  }
  return starts([...state._scenario.history, ...(state._scenario.active ? [state._scenario.active] : [])]);
}

describe("random disasters by country", () => {
  it("a US world run has none; the same run with the switch on has some", () => {
    const run = () => {
      const s = runWorld(createWorld(10, undefined, SEED), 1000).state._scenario;
      return s.history.length + (s.active ? 1 : 0);
    };
    configureCountry("US");
    expect(run()).toBe(0);
    useCalendar(new USCalendar(true));
    expect(run()).toBeGreaterThan(0);
  });

  it("Indonesia gets them, the US gets none in 30 days, and switching back restores the same ones", () => {
    const indonesia = disastersOver(43_200);
    expect(indonesia.length).toBeGreaterThan(5);
    configureCountry("US");
    expect(disastersOver(43_200)).toEqual([]);
    configureCountry("ID");
    expect(disastersOver(43_200)).toEqual(indonesia);
  });

  it("the explicit switch gives a US world the disasters it had before, and choosing the US again switches them off", () => {
    const before = disastersOver(14_400);
    expect(before.length).toBeGreaterThan(0);
    configureCountry("US");
    useCalendar(new USCalendar(true));
    expect(disastersOver(14_400)).toEqual(before);
    configureCountry("US");
    expect(disastersOver(14_400)).toEqual([]);
  });

  it("the switch leaves the US calendar events as they are", () => {
    const july4 = { year: 2026, month: 7, day: 4, hour: 12, minute: 0, dayOfWeek: 6, dayName: "Saturday", monthName: "July", totalDays: 19 };
    expect(new USCalendar().events(july4)).toEqual(new USCalendar(true).events(july4));
    expect(new USCalendar().events(july4).map(e => e.name)).toContain("Independence Day");
  });
});

describe("disasters started on purpose in a US world", () => {
  it("a macro disaster starts, runs to its end, and nothing follows it", () => {
    configureCountry("US");
    let w = createWorld(5, undefined, SEED);
    w.queue.schedule("active_disaster", 1, { disasterType: "mass-casualty" });
    for (let i = 0; i < 10; i++) w = step(w);
    const active = w.state._scenario.active!;
    expect(active.type).toBe("mass_casualty");

    w.queue.schedule("active_disaster", w.clock.tick + 1, { disasterType: undefined });
    w = runWorld(w, active.durationTicks + 300);
    expect(w.state._scenario.active).toBeNull();
    expect(starts(w.state._scenario.history)).toEqual([`mass_casualty@${active.startTick}`]);
    expect(w.state._scenario.history[0]!.phase).toBe("resolved");
  });

  it("a scenario forced by the experiment runner is active, then ends", () => {
    configureCountry("US");
    const during = runSeedWorld(SEED, 200, 5, "earthquake").state._scenario;
    expect(during.active?.type).toBe("earthquake");
    expect(during.active!.currentSurge).toBeGreaterThan(0);
    const after = runSeedWorld(SEED, 400, 5, "earthquake").state._scenario;
    expect(after.active).toBeNull();
    expect(starts(after.history)).toEqual(["earthquake@100"]);
  });
});
