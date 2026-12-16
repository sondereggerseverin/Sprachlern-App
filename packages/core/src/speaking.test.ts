import { describe, expect, it } from "vitest";
import { checkSpokenSentence } from "./speaking";

const results = (target: string, heard: string) => checkSpokenSentence(target, heard).words.map((w) => w.result);

describe("checkSpokenSentence", () => {
  it("accepts a perfect transcript, ignoring case, punctuation and accents", () => {
    const check = checkSpokenSentence("¿Dónde está la estación?", "donde esta la estacion");
    expect(check.score).toBe(1);
  });

  it("marks words the recogniser did not hear", () => {
    expect(results("Me duele mucho la espalda.", "me duele la espalda")).toEqual(["ok", "ok", "missed", "ok", "ok"]);
  });

  it("treats a one-letter slip in a longer word as close", () => {
    expect(results("Tengo que trabajar", "tengo que trabaja")).toEqual(["ok", "ok", "close"]);
  });

  it("matches digits against number words", () => {
    expect(checkSpokenSentence("El tren sale a las tres y media.", "el tren sale a las 3 y media").score).toBe(1);
  });

  it("does not reward extra or swapped words", () => {
    const check = checkSpokenSentence("pero perro", "perro pero perro");
    expect(check.words.every((w) => w.result !== "missed")).toBe(true);
    expect(checkSpokenSentence("Hola", "").score).toBe(0);
  });

  it("never accepts a minimal pair like pero/perro", () => {
    expect(results("pero", "perro")).toEqual(["missed"]);
  });
});
