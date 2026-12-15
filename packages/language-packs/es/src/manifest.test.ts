import { describe, expect, it } from "vitest";
import { activePhonemeContrasts, getVariant } from "@sprachlern/core";
import { esManifest } from "./manifest.js";

describe("Spanish pack", () => {
  it("offers both dialect variants", () => {
    expect(esManifest.variants.map((v) => v.id)).toEqual(["es-ES", "es-419"]);
    expect(getVariant(esManifest, "es-ES").pronouns.vosotros).toBe(true);
    expect(getVariant(esManifest, "es-419").pronouns.vosotros).toBe(false);
  });

  it("trains θ/s only in Castilian, where the contrast exists", () => {
    expect(activePhonemeContrasts(esManifest, "es-ES")).toContainEqual(["θ", "s"]);
    expect(activePhonemeContrasts(esManifest, "es-419")).toEqual([["r", "ɾ"]]);
  });

  it("stores nouns with their article", () => {
    expect(esManifest.morphology.nounsCarryArticle).toBe(true);
  });
});
