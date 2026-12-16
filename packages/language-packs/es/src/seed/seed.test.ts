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

describe("placement items", () => {
  it("has eight items per band and eight pseudo-words", async () => {
    const { placementItems } = await import("./placement");
    const counts = new Map<string, number>();
    for (const item of placementItems) {
      const key = item.band ? `${item.band.from}` : "pseudo";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect([...counts.values()].every((n) => n === 8)).toBe(true);
    expect(counts.size).toBe(6);
  });
});

describe("fluency topics", () => {
  it("only reference existing seed chunks", async () => {
    const { fluencyTopics } = await import("./fluency");
    const keys = new Set(seedChunks.map((c) => c.key));
    for (const topic of fluencyTopics) for (const k of topic.chunkKeys) expect(keys.has(k), `${topic.key}/${k}`).toBe(true);
  });
});

describe("minimal pairs", () => {
  it("differ only in the contrast and are unique", async () => {
    const { minimalPairs } = await import("./minimalPairs");
    const words = minimalPairs.flatMap((p) => [p.a[0], p.b[0]]);
    expect(new Set(words).size).toBe(words.length);
    for (const p of minimalPairs) {
      const norm = p.contrast === "r-ɾ" ? p.a[0].replace("rr", "r") : p.a[0].replace(/z|c(?=[ei])/g, "s");
      expect(norm, p.a[0]).toBe(p.b[0]);
    }
  });
});

describe("reader stories", () => {
  it("gloss every word and stay readable for an A1 learner", async () => {
    const { seedStories, readerKnownLemmas } = await import("./stories");
    const known = new Set(readerKnownLemmas);
    expect(new Set(seedStories.map((s) => s.key)).size).toBe(seedStories.length);
    for (const story of seedStories) {
      const tokens: TextToken[] = story.sentences.flatMap(words).map((surface) => {
        const entry = story.glossary[surface.toLocaleLowerCase()];
        if (!entry) throw new Error(`${story.key}: missing gloss for "${surface}"`);
        return { surface, lemmaId: entry.lemma, kind: entry.kind };
      });
      const { coverage } = computeCoverage(tokens, known);
      expect(coverage, story.key).toBeGreaterThanOrEqual(0.8);
    }
  });
});

describe("guided dialogues", () => {
  it("belong to existing scenarios and have model answers", async () => {
    const { guidedDialogues } = await import("./guided");
    const { scenarios } = await import("./scenarios");
    for (const d of guidedDialogues) {
      expect(scenarios.some((s) => s.key === d.scenarioKey), d.scenarioKey).toBe(true);
      for (const turn of d.turns) expect(turn.answers.length).toBeGreaterThan(0);
    }
  });
});
