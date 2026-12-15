import { describe, expect, it } from "vitest";
import type { ReviewLogEntry } from "@sprachlern/schema";
import { MemoryScheduler } from "./fsrs.js";

const DAY = 86_400_000;
const t0 = new Date("2027-01-04T08:00:00Z");

function entry(id: string, at: Date, rating: ReviewLogEntry["rating"]): ReviewLogEntry {
  return {
    id: `00000000-0000-4000-8000-${id.padStart(12, "0")}`,
    cardId: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    reviewedAt: at,
    rating,
    responseMs: 3000,
    contextId: null,
    inputMode: "typed",
    userAnswer: null,
    deviceId: "test",
  };
}

describe("MemoryScheduler", () => {
  const scheduler = new MemoryScheduler();

  it("starts new cards due now with zero retrievability", () => {
    const state = scheduler.newMemoryState(t0);
    expect(state.state).toBe("new");
    expect(state.due.getTime()).toBe(t0.getTime());
    expect(scheduler.retrievability(state, t0)).toBe(0);
  });

  it("schedules Easy further out than Good, and Good further than Hard", () => {
    const start = scheduler.newMemoryState(t0);
    const due = (r: 2 | 3 | 4) => scheduler.review(start, r, t0).due.getTime();
    expect(due(4)).toBeGreaterThan(due(3));
    expect(due(3)).toBeGreaterThan(due(2));
  });

  it("counts a lapse when a review card is forgotten", () => {
    let state = scheduler.review(scheduler.newMemoryState(t0), 4, t0);
    expect(state.state).toBe("review");
    state = scheduler.review(state, 1, new Date(t0.getTime() + 10 * DAY));
    expect(state.lapses).toBe(1);
    expect(state.state).toBe("relearning");
  });

  it("lets retrievability decay over time", () => {
    const state = scheduler.review(scheduler.newMemoryState(t0), 3, t0);
    const soon = scheduler.retrievability(state, new Date(t0.getTime() + 1 * DAY));
    const later = scheduler.retrievability(state, new Date(t0.getTime() + 30 * DAY));
    expect(soon).toBeGreaterThan(later);
    expect(later).toBeGreaterThan(0);
  });

  it("replays merged logs from two devices deterministically, ignoring duplicates", () => {
    const a = entry("1", new Date(t0.getTime()), 3);
    const b = entry("2", new Date(t0.getTime() + 2 * DAY), 3);
    const c = entry("3", new Date(t0.getTime() + 9 * DAY), 2);
    const deviceOrder = scheduler.replay(t0, [c, a, b, a]);
    const timeOrder = scheduler.replay(t0, [a, b, c]);
    expect(deviceOrder).toEqual(timeOrder);
    expect(timeOrder.reps).toBe(3);
  });

  it("respects a higher desired retention with shorter intervals", () => {
    const strict = new MemoryScheduler({ desiredRetention: 0.95 });
    const relaxed = new MemoryScheduler({ desiredRetention: 0.8 });
    const grow = (s: MemoryScheduler) => {
      let state = s.review(s.newMemoryState(t0), 4, t0);
      state = s.review(state, 3, state.due);
      return state.scheduledDays;
    };
    expect(grow(strict)).toBeLessThan(grow(relaxed));
  });
});
