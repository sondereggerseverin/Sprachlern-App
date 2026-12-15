import { describe, expect, it } from "vitest";
import { MemoryScheduler, type MemoryState } from "./fsrs";
import { buildSessionQueue, checkTypedAnswer, pickContext, planExercise } from "./trainer";

describe("checkTypedAnswer", () => {
  it("rates a fast exact answer Easy and a slow one Good", () => {
    expect(checkTypedAnswer("me pone", "Me pone", 2000).suggestedRating).toBe(4);
    expect(checkTypedAnswer("me pone", "me  pone.", 9000).suggestedRating).toBe(3);
  });

  it("ignores Spanish punctuation marks", () => {
    expect(checkTypedAnswer("¿Qué tal?", "que tal", 9000).match).toBe("accent");
    expect(checkTypedAnswer("¿Qué tal?", "qué tal", 9000).match).toBe("exact");
  });

  it("marks missing accents or ñ as Hard, not correct", () => {
    expect(checkTypedAnswer("año", "ano", 1000)).toEqual({ match: "accent", suggestedRating: 2 });
  });

  it("tolerates one typo in longer words only", () => {
    expect(checkTypedAnswer("necesito", "necesto", 1000).match).toBe("typo");
    expect(checkTypedAnswer("por", "par", 1000).match).toBe("wrong");
  });

  it("treats a different word as wrong", () => {
    expect(checkTypedAnswer("estoy", "soy", 1000)).toEqual({ match: "wrong", suggestedRating: 1 });
  });
});

describe("planExercise", () => {
  const mem = (state: MemoryState["state"], stability: number, reps: number) => ({ state, stability, reps });

  it("scaffolds young cards with an audio hint", () => {
    expect(planExercise(mem("new", 0, 0))).toEqual({ cardType: "cloze_production", audioHint: true });
    expect(planExercise(mem("review", 2, 3)).audioHint).toBe(true);
  });

  it("alternates cloze and dictation in the middle range", () => {
    expect(planExercise(mem("review", 10, 4)).cardType).toBe("cloze_production");
    expect(planExercise(mem("review", 10, 5)).cardType).toBe("dictation");
  });

  it("asks for spoken production once memory is stable", () => {
    expect(planExercise(mem("review", 30, 6)).cardType).toBe("spoken_answer");
  });
});

describe("pickContext", () => {
  const contexts = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("prefers a sentence the learner has never seen", () => {
    expect(pickContext(contexts, ["a", "b"])?.id).toBe("c");
  });

  it("avoids the last two sentences and rotates otherwise", () => {
    expect(pickContext(contexts, ["a", "b", "c", "b", "c"])?.id).toBe("a");
  });

  it("falls back to the least recently used when the pool is small", () => {
    expect(pickContext([{ id: "a" }, { id: "b" }], ["b", "a"])?.id).toBe("b");
  });

  it("returns undefined for an empty pool", () => {
    expect(pickContext([], [])).toBeUndefined();
  });
});

describe("buildSessionQueue", () => {
  const scheduler = new MemoryScheduler();
  const now = new Date("2027-02-01T08:00:00Z");
  const reviewed = (id: string, daysAgo: number) => {
    const at = new Date(now.getTime() - daysAgo * 86_400_000);
    return { id, memory: { ...scheduler.review(scheduler.newMemoryState(at), 3, at), due: at } };
  };
  const fresh = (id: string) => ({ id, memory: scheduler.newMemoryState(now) });

  it("puts the most forgotten due cards first, then a capped number of new cards", () => {
    const queue = buildSessionQueue(
      [fresh("n1"), reviewed("recent", 1), reviewed("old", 20), fresh("n2"), fresh("n3")],
      scheduler,
      now,
      { maxNew: 2, maxReviews: 10 },
    );
    expect(queue.map((c) => c.id)).toEqual(["old", "recent", "n1", "n2"]);
  });

  it("leaves out cards that are not yet due", () => {
    const notDue = { id: "later", memory: { ...reviewed("x", 1).memory, due: new Date(now.getTime() + 86_400_000) } };
    expect(buildSessionQueue([notDue], scheduler, now, { maxNew: 5, maxReviews: 5 })).toEqual([]);
  });
});
