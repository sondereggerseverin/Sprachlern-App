import { describe, expect, it } from "vitest";
import { scorePlacement, type PlacementAnswer, type PlacementBand } from "./placement";

const b1: PlacementBand = { from: 1, to: 500 };
const b2: PlacementBand = { from: 501, to: 1000 };
const b3: PlacementBand = { from: 1001, to: 2000 };
const answers = (band: PlacementBand | null, yes: number, no: number): PlacementAnswer[] => [
  ...Array.from({ length: yes }, () => ({ band, saidKnown: true })),
  ...Array.from({ length: no }, () => ({ band, saidKnown: false })),
];

describe("scorePlacement", () => {
  it("treats a learner who knows nothing as A0", () => {
    const r = scorePlacement([...answers(b1, 0, 10), ...answers(null, 0, 5)]);
    expect(r.cefr).toBe("A0");
    expect(r.knownBands).toEqual([]);
  });

  it("marks fully known bands as known and sums the vocabulary", () => {
    const r = scorePlacement([...answers(b1, 10, 0), ...answers(b2, 10, 0), ...answers(b3, 5, 5), ...answers(null, 0, 5)]);
    expect(r.knownBands).toEqual([b1, b2]);
    expect(r.estimatedWordFamilies).toBe(1500);
    expect(r.cefr).toBe("A2");
  });

  it("discounts answers from a learner who also claims pseudo-words", () => {
    const honest = scorePlacement([...answers(b1, 8, 2), ...answers(null, 0, 5)]);
    const guesser = scorePlacement([...answers(b1, 8, 2), ...answers(null, 3, 2)]);
    expect(guesser.bands[0]?.known).toBeLessThan(honest.bands[0]?.known ?? 0);
    expect(guesser.falseAlarmRate).toBeCloseTo(0.6);
  });

  it("gives zero credit when every pseudo-word is claimed", () => {
    const r = scorePlacement([...answers(b1, 10, 0), ...answers(null, 5, 0)]);
    expect(r.estimatedWordFamilies).toBe(0);
  });
});
