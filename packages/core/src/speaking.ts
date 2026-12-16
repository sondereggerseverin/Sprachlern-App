import { stripDiacritics } from "./trainer";

/**
 * Compares what speech recognition heard with the sentence the learner tried to say.
 *
 * Recognition is not a pronunciation score, but a word the recogniser did not hear
 * in a known sentence is a good signal that it was not intelligible. Accents are
 * ignored (they are not audible as such) and number words match digits.
 */
export type WordResult = "ok" | "close" | "missed";

export interface SpokenWord {
  /** Word as written in the target sentence, without punctuation. */
  surface: string;
  result: WordResult;
}

export interface SpeakingCheck {
  words: SpokenWord[];
  /** Share of target words heard (close counts half), 0–1. */
  score: number;
}

const NUMBERS: Record<string, string> = {
  "0": "cero", "1": "uno", "2": "dos", "3": "tres", "4": "cuatro", "5": "cinco", "6": "seis", "7": "siete",
  "8": "ocho", "9": "nueve", "10": "diez", "11": "once", "12": "doce", "15": "quince", "20": "veinte",
  "30": "treinta", "100": "cien",
};

const WORD = /[\p{L}\p{N}]+/gu;

function key(word: string): string {
  const lower = word.toLocaleLowerCase();
  return stripDiacritics(NUMBERS[lower] ?? (lower === "un" || lower === "una" ? "uno" : lower));
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j]!;
      prev[j] = Math.min(up + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length]!;
}

const isClose = (a: string, b: string) => a.length >= 5 && b.length >= 5 && editDistance(a, b) <= 1;

/** Aligns target and heard words (LCS, near matches allowed) and grades every target word. */
export function checkSpokenSentence(target: string, heard: string): SpeakingCheck {
  const targetWords = target.match(WORD) ?? [];
  const heardKeys = (heard.match(WORD) ?? []).map(key);
  const targetKeys = targetWords.map(key);
  const n = targetKeys.length;
  const m = heardKeys.length;

  const weight = (i: number, j: number) =>
    targetKeys[i] === heardKeys[j] ? 2 : isClose(targetKeys[i]!, heardKeys[j]!) ? 1 : 0;

  // dp[i][j] = best alignment weight of target[i:] and heard[j:]
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const w = weight(i, j);
      dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!, w > 0 ? w + dp[i + 1]![j + 1]! : 0);
    }
  }

  const words: SpokenWord[] = targetWords.map((surface) => ({ surface, result: "missed" }));
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const w = weight(i, j);
    if (w > 0 && dp[i]![j] === w + dp[i + 1]![j + 1]!) {
      words[i]!.result = w === 2 ? "ok" : "close";
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }

  const points = words.reduce((sum, w) => sum + (w.result === "ok" ? 1 : w.result === "close" ? 0.5 : 0), 0);
  return { words, score: n === 0 ? 0 : points / n };
}
