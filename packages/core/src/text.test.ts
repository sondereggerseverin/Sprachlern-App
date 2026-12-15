import { describe, expect, it } from "vitest";
import { segmentWords, splitCloze } from "./text";

describe("splitCloze", () => {
  it("finds the answer regardless of case and keeps the sentence's spelling", () => {
    expect(splitCloze("¿Dónde está la estación?", "dónde está")).toEqual({
      before: "¿",
      gap: "Dónde está",
      after: " la estación?",
    });
  });

  it("returns null when the answer is missing", () => {
    expect(splitCloze("Hola", "adiós")).toBeNull();
  });
});

describe("segmentWords", () => {
  it("keeps punctuation and spacing as non-word segments", () => {
    const segments = segmentWords("—¿Cuánto cuesta al mes?");
    expect(segments.filter((s) => s.isWord).map((s) => s.text)).toEqual(["Cuánto", "cuesta", "al", "mes"]);
    expect(segments.map((s) => s.text).join("")).toBe("—¿Cuánto cuesta al mes?");
  });
});
