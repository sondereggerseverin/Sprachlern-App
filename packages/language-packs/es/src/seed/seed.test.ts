import { describe, expect, it } from "vitest";
import { classifyText, computeCoverage, type TextToken } from "@sprachlern/core";
import { seedChunks } from "./chunks";
import { seedKnownLemmas, seedStory } from "./story";

const words = (sentence: string) => sentence.match(/\p{L}+/gu) ?? [];
const occurrences = (haystack: string, needle: string) =>
  haystack.toLocaleLowerCase().split(needle.toLocaleLowerCase()).length - 1;

describe("seed chunks", () => {
  it("have unique keys and three contexts each", () => {
    expect(new Set(seedChunks.map((c) => c.key)).size).toBe(seedChunks.length);
    for (const chunk of seedChunks) expect(chunk.contexts).toHaveLength(3);
  });

  it("contain the cloze answer exactly once in every sentence", () => {
    for (const chunk of seedChunks) {
      for (const ctx of chunk.contexts) {
        expect(occurrences(ctx.sentence, chunk.answer), `${chunk.key}/${ctx.key}`).toBe(1);
      }
    }
  });
});

describe("seed story", () => {
  const tokens: TextToken[] = seedStory.sentences.flatMap(words).map((surface) => {
    const entry = seedStory.glossary[surface.toLocaleLowerCase()];
    if (!entry) throw new Error(`missing gloss for "${surface}"`);
    return { surface, lemmaId: entry.lemma, kind: entry.kind };
  });

  it("has a gloss for every word", () => {
    expect(tokens.length).toBeGreaterThan(80);
  });

  it("sits in the i+1 corridor for the seed learner", () => {
    const known = new Set(seedKnownLemmas);
    const { coverage, unknownLemmas } = computeCoverage(tokens, known);
    expect(coverage).toBeGreaterThanOrEqual(0.95);
    expect(coverage).toBeLessThanOrEqual(0.98);
    expect(unknownLemmas).toEqual(["siguiente", "luz", "amueblado", "hogar"]);
    expect(classifyText(tokens, known, new Set())).toBe("input");
  });
});
