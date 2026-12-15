import type { LanguagePackManifest, PackVariant } from "@sprachlern/schema";

export function getVariant(pack: LanguagePackManifest, variantId?: string): PackVariant {
  const id = variantId ?? pack.defaultVariant;
  const variant = pack.variants.find((v) => v.id === id);
  if (!variant) throw new Error(`Pack "${pack.id}" has no variant "${id}"`);
  return variant;
}

/**
 * Phoneme contrasts worth training in a variant. A contrast disappears when the variant
 * merges both phonemes into one sound (e.g. θ → s in Latin American seseo).
 */
export function activePhonemeContrasts(
  pack: LanguagePackManifest,
  variantId?: string,
): [string, string][] {
  const { phonemeOverrides } = getVariant(pack, variantId);
  const realise = (p: string) => phonemeOverrides[p] ?? p;
  return pack.phonemeContrasts.filter(([a, b]) => realise(a) !== realise(b));
}
