import { describe, expect, it } from "vitest";
import type { ReviewItem } from "@sprachlern/schema";
import { decideErrorCards } from "./errorCards";

const item = (over: Partial<ReviewItem>): ReviewItem => ({
  original: "Soy cansado",
  corrected: "Estoy cansado",
  errorType: "grammar",
  patternKey: "ser_estar",
  chunk: "estoy cansado",
  explanationDe: "Zustand: estar.",
  confidence: 0.9,
  ...over,
});

describe("decideErrorCards", () => {
  it("drops low-confidence items and chunks that are not in the correction", () => {
    const d = decideErrorCards([item({ confidence: 0.5 }), item({ chunk: "por favor" })], []);
    expect(d.create).toEqual([]);
  });

  it("turns a known chunk into a lapse instead of a duplicate card", () => {
    const d = decideErrorCards([item({ chunk: "estoy" })], ["Estoy"]);
    expect(d.create).toEqual([]);
    expect(d.lapse.map((l) => l.answer)).toEqual(["estoy"]);
  });

  it("creates at most five new cards, contrast-pattern errors first, and highlights three", () => {
    const items = [
      ...Array.from({ length: 4 }, (_, i) =>
        item({ patternKey: null, errorType: "vocabulary", chunk: `palabra${i}`, corrected: `la palabra${i}` }),
      ),
      ...Array.from({ length: 3 }, (_, i) => item({ chunk: `estoy ${i}`, corrected: `Estoy ${i} aquí` })),
    ];
    const d = decideErrorCards(items, []);
    expect(d.create).toHaveLength(5);
    expect(d.create.slice(0, 3).every((i) => i.patternKey === "ser_estar")).toBe(true);
    expect(d.highlight).toHaveLength(3);
  });

  it("does not create the same chunk twice", () => {
    const d = decideErrorCards([item({}), item({ original: "soy cansado otra vez" })], []);
    expect(d.create).toHaveLength(1);
  });
});
