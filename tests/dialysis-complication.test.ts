/** The complication pick uses a fixed number of random draws, so it does not depend on the JavaScript engine's sort. */
import { describe, it, expect } from "vitest";
import { COMPLICATIONS, dialysisHandler, initDialysisState } from "../src/engine/dialysis.js";
import { createWorld } from "../src/engine/world.js";
import { createClock } from "../src/engine/clock.js";
import { EventQueue } from "../src/engine/event-queue.js";

/** Completes one running session with scripted draws; nothing else in the handler draws in this state. */
function complete(...script: number[]) {
  const s = createWorld(5, undefined, 2).state;
  s.encounters = new Map();
  s._agentState!.pool.agents = new Map();
  s._dialysis = {
    machines: initDialysisState().machines,
    sessions: [{
      id: "HD-1", encounterId: "E", patientId: "P", machineId: "HD-01", type: "hd", durationMinutes: 240, ultrafiltrationMl: 1500,
      status: "in_progress", scheduledAt: 0, startedAt: 0, completedAt: null, complication: null, nephrologistId: null, nurseId: null,
    }],
  };
  let draws = 0;
  const rng = () => {
    if (draws >= script.length) throw new Error("more draws than scripted");
    return script[draws++]!;
  };
  const session = dialysisHandler(s, { ...createClock(60, 2), tick: 5, rng }, new EventQueue())._dialysis!.sessions[0]!;
  expect(session.status).toBe("completed");
  return { complication: session.complication, draws };
}

describe("dialysis complication", () => {
  it("takes one draw when there is no complication", () => {
    expect(complete(0.5, 0.5)).toEqual({ complication: null, draws: 1 });
    expect(complete(0.9, 0.5)).toEqual({ complication: null, draws: 1 });
  });

  it("takes exactly two draws when there is one, and reaches all five", () => {
    const seen = COMPLICATIONS.map((_, i) => complete(0.95, (i + 0.5) / COMPLICATIONS.length, 0.5));
    expect(seen).toEqual(COMPLICATIONS.map(complication => ({ complication, draws: 2 })));
    expect(new Set(seen.map(r => r.complication)).size).toBe(5);
    expect(complete(0.95, 0).complication).toBe("Hypotension");
    expect(complete(0.95, 0.999999).complication).toBe("Chest pain");
  });
});
