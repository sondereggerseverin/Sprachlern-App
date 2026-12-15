import { LanguagePackManifestSchema, type LanguagePackManifest } from "@sprachlern/schema";

/**
 * Spanish language pack (flagship). Content (lexemes, chunks, contexts) is imported by the
 * content pipeline; this manifest only describes the language to the core engine.
 */
export const esManifest: LanguagePackManifest = LanguagePackManifestSchema.parse({
  id: "es",
  name: "Español",
  version: "0.1.0",
  script: { code: "Latn", direction: "ltr", transliteration: null },
  morphology: { type: "fusional", grammaticalGender: ["m", "f"], nounsCarryArticle: true },
  phonemeInventory: [
    "a", "e", "i", "o", "u",
    "p", "b", "t", "d", "k", "ɡ",
    "f", "θ", "s", "x", "ʝ", "tʃ",
    "m", "n", "ɲ", "l", "ʎ", "r", "ɾ",
  ],
  variants: [
    {
      id: "es-ES",
      label: "Spanien (Castellano)",
      pronouns: { vosotros: true, ustedes: true, vos: false },
      phonemeOverrides: {},
      ttsVoices: [],
    },
    {
      id: "es-419",
      label: "Lateinamerika",
      pronouns: { vosotros: false, ustedes: true, vos: false },
      // Seseo and yeísmo: θ is pronounced s, ʎ merges with ʝ.
      phonemeOverrides: { "θ": "s", "ʎ": "ʝ" },
      ttsVoices: [],
    },
  ],
  defaultVariant: "es-ES",
  contrastModules: ["ser_estar", "por_para", "indefinido_imperfecto", "subjuntivo_triggers"],
  phonemeContrasts: [
    ["r", "ɾ"], // perro / pero
    ["θ", "s"], // caza / casa (only where θ exists)
  ],
  lexemeFeatures: ["gender", "article"],
  registerAxis: null,
  nlp: { pipeline: "spacy:es_core_news_md", clitics: true },
});
