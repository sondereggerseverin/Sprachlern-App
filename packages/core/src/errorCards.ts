import type { ReviewItem } from "@sprachlern/schema";

export interface ErrorCardDecision {
  /** New cards to create, most useful first. */
  create: ReviewItem[];
  /** Existing chunks the learner got wrong in free production: log an Again review. */
  lapse: { item: ReviewItem; answer: string }[];
  /** Items the review screen shows (at most 3), so feedback stays digestible. */
  highlight: ReviewItem[];
}

export const MIN_CONFIDENCE = 0.7;
export const MAX_NEW_ERROR_CARDS = 5;
export const MAX_HIGHLIGHTS = 3;

const norm = (s: string) => s.normalize("NFC").toLocaleLowerCase().trim();

/**
 * Turns post-task review items into FSRS work (architecture doc, section 3.2):
 * drop low-confidence items, map known chunks to a lapse instead of a duplicate,
 * prefer contrast-pattern errors and errors that repeat, cap new cards per conversation.
 */
export function decideErrorCards(items: readonly ReviewItem[], existingAnswers: readonly string[]): ErrorCardDecision {
  const existing = new Set(existingAnswers.map(norm));
  const usable = items.filter(
    (i) => i.confidence >= MIN_CONFIDENCE && i.chunk.trim() !== "" && norm(i.corrected).includes(norm(i.chunk)),
  );

  const repeats = new Map<string, number>();
  for (const i of usable) repeats.set(i.patternKey ?? i.errorType, (repeats.get(i.patternKey ?? i.errorType) ?? 0) + 1);
  const score = (i: ReviewItem) =>
    (i.patternKey ? 2 : 0) + (repeats.get(i.patternKey ?? i.errorType) ?? 0) + i.confidence;
  const ranked = [...usable].sort((a, b) => score(b) - score(a));

  const create: ReviewItem[] = [];
  const lapse: ErrorCardDecision["lapse"] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    const key = norm(item.chunk);
    if (seen.has(key)) continue;
    seen.add(key);
    if (existing.has(key)) lapse.push({ item, answer: item.chunk });
    else if (create.length < MAX_NEW_ERROR_CARDS) create.push(item);
  }
  return { create, lapse, highlight: ranked.slice(0, MAX_HIGHLIGHTS) };
}
