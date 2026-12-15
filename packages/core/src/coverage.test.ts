import { describe, expect, it } from "vitest";
import { classifyText, computeCoverage, type TextToken } from "./coverage.js";

const w = (lemmaId: string): TextToken => ({ surface: lemmaId, lemmaId, kind: "word" });
const text = (known: number, unknown: number): TextToken[] => [
  ...Array.from({ length: known }, (_, i) => w(`k${i}`)),
  ...Array.from({ length: unknown }, (_, i) => w(`u${i}`)),
];
const knownSet = new Set(Array.from({ length: 100 }, (_, i) => `k${i}`));

describe("computeCoverage", () => {
  it("counts names, numbers and transparent cognates as understood", () => {
    const tokens: TextToken[] = [
      w("k1"),
      { surface: "María", lemmaId: null, kind: "proper_noun" },
      { surface: "3", lemmaId: null, kind: "number" },
      { surface: "hotel", lemmaId: "hotel", kind: "transparent_cognate" },
    ];
    expect(computeCoverage(tokens, knownSet).coverage).toBe(1);
  });

  it("reports unknown and unresolved words", () => {
    const tokens = [w("k1"), w("u1"), w("u1"), { surface: "xyz", lemmaId: null, kind: "word" as const }];
    const result = computeCoverage(tokens, knownSet);
    expect(result.coverage).toBe(0.25);
    expect(result.unknownLemmas).toEqual(["u1"]);
    expect(result.unresolved).toEqual(["xyz"]);
  });
});

describe("classifyText", () => {
  it("places texts in the i+1 corridor as input", () => {
    expect(classifyText(text(96, 4), knownSet, new Set())).toBe("input");
  });

  it("rejects texts under 95 % coverage", () => {
    expect(classifyText(text(90, 10), knownSet, new Set())).toBe("too_hard");
  });

  it("uses only fully mastered texts for fluency", () => {
    expect(classifyText(text(50, 0), knownSet, knownSet)).toBe("fluency");
    expect(classifyText(text(99, 1), knownSet, knownSet)).toBe("too_easy_for_input");
  });
});
