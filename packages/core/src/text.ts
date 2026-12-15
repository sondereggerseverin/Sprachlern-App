export interface ClozeParts {
  before: string;
  /** The answer as written in the sentence (keeps its capitalisation). */
  gap: string;
  after: string;
}

/** Splits a sentence around the first case-insensitive occurrence of the answer. */
export function splitCloze(sentence: string, answer: string): ClozeParts | null {
  const index = sentence.toLocaleLowerCase().indexOf(answer.toLocaleLowerCase());
  if (index < 0 || answer.length === 0) return null;
  return {
    before: sentence.slice(0, index),
    gap: sentence.slice(index, index + answer.length),
    after: sentence.slice(index + answer.length),
  };
}

export interface TextSegment {
  text: string;
  isWord: boolean;
}

/**
 * Splits text into word and non-word segments (spaces, punctuation, dashes), so a reader
 * can make every word tappable without losing the original spacing. Works for any script
 * that separates words with spaces or punctuation; packs for scripts without spaces
 * (Japanese) supply their own segmentation.
 */
export function segmentWords(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  for (const match of text.matchAll(/(\p{L}[\p{L}\p{M}'’-]*)|([^\p{L}]+)/gu)) {
    segments.push({ text: match[0], isWord: match[1] !== undefined });
  }
  return segments;
}
