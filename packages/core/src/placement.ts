/**
 * Yes/No vocabulary test with pseudo-words (in the style of LexTALE / X-Lex).
 * Learners say whether they know each item; pseudo-words catch guessing.
 */

export interface PlacementBand {
  /** Inclusive frequency-rank range, e.g. [1, 500]. */
  from: number;
  to: number;
}

export interface PlacementAnswer {
  /** null for a pseudo-word. */
  band: PlacementBand | null;
  saidKnown: boolean;
}

export interface BandEstimate {
  band: PlacementBand;
  /** Share of the band the learner knows after correcting for guessing (0–1). */
  known: number;
}

export interface PlacementResult {
  bands: BandEstimate[];
  /** Share of pseudo-words claimed as known. */
  falseAlarmRate: number;
  estimatedWordFamilies: number;
  cefr: "A0" | "A1" | "A2" | "B1" | "B2" | "C1";
  /** Bands to mark as known in the knowledge graph (≥ 90 % estimated). */
  knownBands: PlacementBand[];
}

/**
 * Rough vocabulary-size thresholds per CEFR level for the first 5,000 word families.
 * Orientation values in the range reported for European languages (Milton & Alexiou 2009);
 * replace with calibrated values once beta data exists.
 */
const CEFR_THRESHOLDS: [number, PlacementResult["cefr"]][] = [
  [3750, "C1"],
  [3250, "B2"],
  [2750, "B1"],
  [1500, "A2"],
  [300, "A1"],
  [0, "A0"],
];

export const KNOWN_BAND_THRESHOLD = 0.9;

export function scorePlacement(answers: readonly PlacementAnswer[]): PlacementResult {
  const pseudo = answers.filter((a) => a.band === null);
  const falseAlarmRate = pseudo.length === 0 ? 0 : pseudo.filter((a) => a.saidKnown).length / pseudo.length;

  const byBand = new Map<string, { band: PlacementBand; hits: number; total: number }>();
  for (const a of answers) {
    if (!a.band) continue;
    const key = `${a.band.from}-${a.band.to}`;
    const entry = byBand.get(key) ?? { band: a.band, hits: 0, total: 0 };
    entry.total += 1;
    if (a.saidKnown) entry.hits += 1;
    byBand.set(key, entry);
  }

  const bands = [...byBand.values()]
    .sort((a, b) => a.band.from - b.band.from)
    .map(({ band, hits, total }) => ({ band, known: correctForGuessing(hits / total, falseAlarmRate) }));

  const estimatedWordFamilies = Math.round(
    bands.reduce((sum, { band, known }) => sum + known * (band.to - band.from + 1), 0),
  );
  const cefr = CEFR_THRESHOLDS.find(([min]) => estimatedWordFamilies >= min)?.[1] ?? "A0";

  return {
    bands,
    falseAlarmRate,
    estimatedWordFamilies,
    cefr,
    knownBands: bands.filter((b) => b.known >= KNOWN_BAND_THRESHOLD).map((b) => b.band),
  };
}

/** Classic correction: (hits − false alarms) / (1 − false alarms), clamped to 0–1. */
function correctForGuessing(hitRate: number, falseAlarmRate: number): number {
  if (falseAlarmRate >= 1) return 0;
  return Math.min(1, Math.max(0, (hitRate - falseAlarmRate) / (1 - falseAlarmRate)));
}
