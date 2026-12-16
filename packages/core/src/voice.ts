/**
 * Picks the best text-to-speech voice for a learner's target variant.
 *
 * Device TTS engines expose many voices of very different quality. Picking
 * none explicitly lets the engine fall back to the device language, which
 * makes Spanish sound like German-accented gibberish. This ranks the
 * available voices by locale fit first and by audio quality second.
 */
export interface TtsVoice {
  identifier: string;
  name: string;
  /** "Enhanced" or "Default" (expo-speech VoiceQuality). */
  quality: string;
  /** BCP-47 tag such as "es-ES" (case varies by platform). */
  language: string;
}

export interface VoiceChoice {
  voice: TtsVoice;
  /** True when the voice's locale is one of the preferred locales. */
  exactLocale: boolean;
}

const normalizeTag = (tag: string) => tag.replace(/_/g, "-").toLowerCase();
const baseLanguage = (tag: string) => normalizeTag(tag).split("-")[0] ?? "";

/** Novelty / formant voices that sound robotic (iOS Eloquence, macOS speech.synthesis). */
const ROBOTIC = /eloquence|speech\.synthesis|novelty|compact/i;

function qualityScore(v: TtsVoice): number {
  const id = `${v.identifier} ${v.name}`;
  let score = 0;
  if (/premium/i.test(id)) score += 30;
  if (v.quality === "Enhanced" || /enhanced/i.test(id)) score += 20;
  if (ROBOTIC.test(id)) score -= 50;
  // Android network voices need connectivity; local ones work offline with similar quality.
  if (/-local$/i.test(v.identifier)) score += 5;
  if (/network/i.test(v.identifier)) score -= 3;
  return score;
}

/**
 * @param preferredLocales in order of preference, e.g. ["es-MX", "es-US", "es-419"].
 * @returns the best voice, or null if no voice of the base language exists.
 */
export function pickVoice(voices: readonly TtsVoice[], preferredLocales: readonly string[]): VoiceChoice | null {
  const prefs = preferredLocales.map(normalizeTag);
  const base = baseLanguage(preferredLocales[0] ?? "");
  let best: { voice: TtsVoice; score: number; exact: boolean } | null = null;
  for (const voice of voices) {
    const tag = normalizeTag(voice.language);
    if (baseLanguage(tag) !== base) continue;
    const rank = prefs.indexOf(tag);
    const exact = rank >= 0;
    const localeScore = exact ? 1000 - rank * 100 : 0;
    const score = localeScore + qualityScore(voice);
    if (!best || score > best.score) best = { voice, score, exact };
  }
  return best ? { voice: best.voice, exactLocale: best.exact } : null;
}
