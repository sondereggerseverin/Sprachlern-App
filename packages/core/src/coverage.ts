/** A token of a lemmatised text, as produced by the language pack's NLP pipeline. */
export interface TextToken {
  surface: string;
  /** Lexeme id, or null when the pipeline could not resolve the token. */
  lemmaId: string | null;
  /**
   * Tokens that never count against comprehension: names, numbers and cognates the pack
   * marks as transparent. Punctuation is not passed in at all.
   */
  kind: "word" | "proper_noun" | "number" | "transparent_cognate";
}

export interface CoverageResult {
  /** Share of counted tokens whose lemma is known (0–1). 1 for an empty text. */
  coverage: number;
  totalTokens: number;
  knownTokens: number;
  /** Distinct unknown lemma ids, in order of first appearance. */
  unknownLemmas: string[];
  /** Surface forms that could not be lemmatised; they count as unknown. */
  unresolved: string[];
}

export type CoverageBand = "too_hard" | "input" | "fluency" | "too_easy_for_input";

/** i+1 corridor for meaning-focused input (Nation: 95–98 % known tokens). */
export const INPUT_CORRIDOR = { min: 0.95, max: 0.98 } as const;

export function computeCoverage(tokens: readonly TextToken[], known: ReadonlySet<string>): CoverageResult {
  let total = 0;
  let knownCount = 0;
  const unknown = new Set<string>();
  const unresolved = new Set<string>();

  for (const token of tokens) {
    total += 1;
    if (token.kind !== "word") {
      knownCount += 1;
    } else if (token.lemmaId === null) {
      unresolved.add(token.surface);
    } else if (known.has(token.lemmaId)) {
      knownCount += 1;
    } else {
      unknown.add(token.lemmaId);
    }
  }

  return {
    coverage: total === 0 ? 1 : knownCount / total,
    totalTokens: total,
    knownTokens: knownCount,
    unknownLemmas: [...unknown],
    unresolved: [...unresolved],
  };
}

/**
 * Classifies a text for the strand planner. `known` is every known lemma; `mastered`
 * is the stricter set used for fluency material, which must be 100 % familiar.
 */
export function classifyText(
  tokens: readonly TextToken[],
  known: ReadonlySet<string>,
  mastered: ReadonlySet<string>,
): CoverageBand {
  if (computeCoverage(tokens, mastered).coverage === 1) return "fluency";
  const { coverage } = computeCoverage(tokens, known);
  if (coverage < INPUT_CORRIDOR.min) return "too_hard";
  if (coverage > INPUT_CORRIDOR.max) return "too_easy_for_input";
  return "input";
}
