import type { CardType, Rating } from "@sprachlern/schema";
import type { MemoryScheduler, MemoryState } from "./fsrs";

// ------------------------------------------------------------ answer checking

export type AnswerMatch = "exact" | "accent" | "typo" | "wrong";

export interface AnswerCheck {
  match: AnswerMatch;
  /** Rating the UI pre-selects; the learner can override it with one tap. */
  suggestedRating: Rating;
}

const PUNCTUATION = /[.,;:!?¡¿"«»“”()…]/g;

/** Lower-cases, trims, collapses whitespace and drops punctuation. Keeps accents. */
export function normalizeAnswer(text: string): string {
  return text.normalize("NFC").toLocaleLowerCase().replace(PUNCTUATION, " ").replace(/\s+/g, " ").trim();
}

/** Removes diacritics (á → a, ñ → n). Used only to classify near misses, never to accept them silently. */
export function stripDiacritics(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
}

/**
 * Grades a typed cloze answer.
 *
 * - exact and fast → Easy, exact → Good
 * - right except for accents or ñ → Hard (shown as a correction, since sí/si and año/ano differ)
 * - one typo in a word of 5+ letters → Hard
 * - anything else → Again
 *
 * `fastMs` is the response time under which a correct answer counts as effortless.
 */
export function checkTypedAnswer(expected: string, given: string, responseMs: number, fastMs = 4000): AnswerCheck {
  const want = normalizeAnswer(expected);
  const got = normalizeAnswer(given);
  if (got === want) return { match: "exact", suggestedRating: responseMs <= fastMs ? 4 : 3 };

  const wantBare = stripDiacritics(want);
  const gotBare = stripDiacritics(got);
  if (gotBare === wantBare) return { match: "accent", suggestedRating: 2 };
  if (wantBare.length >= 5 && levenshtein(wantBare, gotBare) === 1) return { match: "typo", suggestedRating: 2 };
  return { match: "wrong", suggestedRating: 1 };
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = prev[0] ?? 0;
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = prev[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(above + 1, (prev[j - 1] ?? 0) + 1, diagonal + cost);
      diagonal = above;
    }
  }
  return prev[b.length] ?? 0;
}

// --------------------------------------------------- exercise type progression

export interface ExercisePlan {
  cardType: CardType;
  /** Play the sentence audio before the learner answers (scaffold for young cards). */
  audioHint: boolean;
}

/**
 * Harder retrieval as memory gets stronger (architecture doc, section 3.4):
 * under 3 days a cloze with audio, 3–21 days alternating cloze and dictation,
 * above 21 days a spoken answer.
 */
export function planExercise(memory: Pick<MemoryState, "stability" | "reps" | "state">): ExercisePlan {
  if (memory.state === "new" || memory.state === "learning" || memory.stability < 3) {
    return { cardType: "cloze_production", audioHint: true };
  }
  if (memory.stability <= 21) {
    return { cardType: memory.reps % 2 === 0 ? "cloze_production" : "dictation", audioHint: false };
  }
  return { cardType: "spoken_answer", audioHint: false };
}

// ----------------------------------------------------------- context rotation

export interface ContextRef {
  id: string;
}

/**
 * Interleaving: picks a context sentence the card has not shown in its last `avoid`
 * reviews, rotating through the pool so the same chunk keeps appearing in new sentences.
 * Falls back to the least recently used context when the pool is too small.
 */
export function pickContext<T extends ContextRef>(
  contexts: readonly T[],
  recentContextIds: readonly string[],
  avoid = 2,
): T | undefined {
  if (contexts.length === 0) return undefined;
  const blocked = new Set(recentContextIds.slice(-avoid));
  const fresh = contexts.filter((c) => !blocked.has(c.id));
  if (fresh.length > 0) {
    const neverShown = fresh.find((c) => !recentContextIds.includes(c.id));
    return neverShown ?? leastRecentlyUsed(fresh, recentContextIds);
  }
  return leastRecentlyUsed(contexts, recentContextIds);
}

function leastRecentlyUsed<T extends ContextRef>(contexts: readonly T[], history: readonly string[]): T | undefined {
  const lastUse = (c: T) => history.lastIndexOf(c.id);
  return [...contexts].sort((a, b) => lastUse(a) - lastUse(b))[0];
}

// ------------------------------------------------------------- session queue

export interface QueueCard {
  id: string;
  memory: MemoryState;
}

export interface SessionLimits {
  /** New cards introduced per session. */
  maxNew: number;
  /** Reviews per session; a 5–10 minute session fits about 20–40. */
  maxReviews: number;
}

/**
 * Builds a trainer session: due reviews first, the most-at-risk (lowest retrievability)
 * at the front, then a capped number of new cards.
 */
export function buildSessionQueue<T extends QueueCard>(
  cards: readonly T[],
  scheduler: MemoryScheduler,
  now: Date,
  limits: SessionLimits,
): T[] {
  const due = cards
    .filter((c) => c.memory.state !== "new" && c.memory.due.getTime() <= now.getTime())
    .map((c) => ({ card: c, r: scheduler.retrievability(c.memory, now) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, limits.maxReviews)
    .map((x) => x.card);
  const fresh = cards.filter((c) => c.memory.state === "new").slice(0, limits.maxNew);
  return [...due, ...fresh];
}
