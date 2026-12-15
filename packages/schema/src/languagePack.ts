import { z } from "zod";

/** ISO 15924 script code, e.g. "Latn", "Arab", "Jpan". */
export const ScriptSchema = z.object({
  code: z.string().regex(/^[A-Z][a-z]{3}$/),
  direction: z.enum(["ltr", "rtl"]),
  /** Romanisation scheme shown next to the native script, if any (e.g. "hepburn"). */
  transliteration: z.string().nullable(),
});

export const MorphologyTypeSchema = z.enum([
  "isolating",
  "fusional",
  "agglutinative",
  "templatic",
]);

export const MorphologySchema = z.object({
  type: MorphologyTypeSchema,
  grammaticalGender: z.array(z.string()),
  /** Nouns are always taught and stored together with their article (el/la, le/la). */
  nounsCarryArticle: z.boolean(),
});

export const PronounSystemSchema = z.record(z.string(), z.boolean());

export const PackVariantSchema = z.object({
  /** BCP 47 tag, e.g. "es-ES", "es-419", "en-US". */
  id: z.string().min(2),
  label: z.string().min(1),
  pronouns: PronounSystemSchema,
  /** Phoneme realised differently in this variant: canonical phoneme → realisation. */
  phonemeOverrides: z.record(z.string(), z.string()),
  ttsVoices: z.array(z.string()),
});

export const LanguagePackManifestSchema = z
  .object({
    /** ISO 639-1 code of the target language. */
    id: z.string().regex(/^[a-z]{2,3}$/),
    name: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    script: ScriptSchema,
    morphology: MorphologySchema,
    phonemeInventory: z.array(z.string().min(1)).min(1),
    variants: z.array(PackVariantSchema).min(1),
    defaultVariant: z.string(),
    /** Keys of contrastive pattern modules (e.g. "ser_estar"), defined as grammar_pattern rows. */
    contrastModules: z.array(z.string().regex(/^[a-z0-9_]+$/)),
    /** Phoneme pairs that get minimal-pair training. */
    phonemeContrasts: z.array(z.tuple([z.string(), z.string()])),
    /** Pack-specific lexeme feature keys the UI may render (e.g. "gender", "liaison"). */
    lexemeFeatures: z.array(z.string()),
    /** Register axis for spoken vs written pairs (French), or null. */
    registerAxis: z.tuple([z.string(), z.string()]).nullable(),
    nlp: z.object({
      pipeline: z.string(),
      clitics: z.boolean(),
    }),
  })
  .superRefine((pack, ctx) => {
    const variantIds = pack.variants.map((v) => v.id);
    if (!variantIds.includes(pack.defaultVariant)) {
      ctx.addIssue({
        code: "custom",
        path: ["defaultVariant"],
        message: `defaultVariant "${pack.defaultVariant}" is not one of ${variantIds.join(", ")}`,
      });
    }
    if (new Set(variantIds).size !== variantIds.length) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: "variant ids must be unique" });
    }
    const inventory = new Set(pack.phonemeInventory);
    pack.phonemeContrasts.forEach(([a, b], i) => {
      for (const p of [a, b]) {
        if (!inventory.has(p)) {
          ctx.addIssue({
            code: "custom",
            path: ["phonemeContrasts", i],
            message: `phoneme "${p}" is not in phonemeInventory`,
          });
        }
      }
    });
  });

export type LanguagePackManifest = z.infer<typeof LanguagePackManifestSchema>;
export type PackVariant = z.infer<typeof PackVariantSchema>;
