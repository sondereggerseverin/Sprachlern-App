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
 * All voices of the target language, best first.
 * @param preferredLocales in order of preference, e.g. ["es-MX", "es-US", "es-419"].
 */
export function rankVoices(voices: readonly TtsVoice[], preferredLocales: readonly string[]): VoiceChoice[] {
  const prefs = preferredLocales.map(normalizeTag);
  const base = baseLanguage(preferredLocales[0] ?? "");
  return voices
    .filter((voice) => baseLanguage(voice.language) === base)
    .map((voice) => {
      const rank = prefs.indexOf(normalizeTag(voice.language));
      const exact = rank >= 0;
      return { voice, exactLocale: exact, score: (exact ? 1000 - rank * 100 : 0) + qualityScore(voice) };
    })
    .sort((a, b) => b.score - a.score || a.voice.identifier.localeCompare(b.voice.identifier))
    .map(({ voice, exactLocale }) => ({ voice, exactLocale }));
}

/** The best voice, or null if no voice of the target language exists. */
export function pickVoice(voices: readonly TtsVoice[], preferredLocales: readonly string[]): VoiceChoice | null {
  return rankVoices(voices, preferredLocales)[0] ?? null;
}
