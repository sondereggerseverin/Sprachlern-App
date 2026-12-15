import { describe, expect, it } from "vitest";
import { LanguagePackManifestSchema } from "./languagePack.js";

const base = {
  id: "ar",
  name: "العربية",
  version: "0.1.0",
  script: { code: "Arab", direction: "rtl", transliteration: "din-31635" },
  morphology: { type: "templatic", grammaticalGender: ["m", "f"], nounsCarryArticle: false },
  phonemeInventory: ["s", "sˤ", "h", "ħ"],
  variants: [{ id: "ar-EG", label: "Ägypten", pronouns: {}, phonemeOverrides: {}, ttsVoices: [] }],
  defaultVariant: "ar-EG",
  contrastModules: [],
  phonemeContrasts: [["s", "sˤ"]],
  lexemeFeatures: ["root"],
  registerAxis: ["ʿāmmiyya", "fuṣḥā"],
  nlp: { pipeline: "camel-tools", clitics: true },
};

describe("LanguagePackManifestSchema", () => {
  it("accepts a right-to-left, templatic language without core changes", () => {
    expect(LanguagePackManifestSchema.safeParse(base).success).toBe(true);
  });

  it("rejects a default variant that does not exist", () => {
    expect(LanguagePackManifestSchema.safeParse({ ...base, defaultVariant: "ar-MA" }).success).toBe(false);
  });

  it("rejects contrasts with phonemes outside the inventory", () => {
    const result = LanguagePackManifestSchema.safeParse({ ...base, phonemeContrasts: [["s", "z"]] });
    expect(result.success).toBe(false);
  });
});
