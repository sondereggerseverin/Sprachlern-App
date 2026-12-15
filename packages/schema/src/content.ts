/** Sample-content shapes shared by packs and the app until the content pipeline delivers real data. */

export interface SeedContext {
  key: string;
  /** Full sentence. The cloze answer must occur in it exactly once. */
  sentence: string;
  translationDe: string;
}

export interface SeedChunk {
  key: string;
  /** What the learner has to produce; the cloze gap in every context. */
  answer: string;
  meaningDe: string;
  /** Contrast module the chunk belongs to, e.g. "ser_estar". */
  patternKey: string | null;
  /** Empty = all variants. */
  variants: string[];
  contexts: SeedContext[];
}

export interface GlossEntry {
  lemma: string;
  /** Meaning in this text's context, in German. */
  glossDe: string;
  kind: "word" | "proper_noun" | "number" | "transparent_cognate";
}

export interface SeedStory {
  key: string;
  title: string;
  cefr: string;
  variant: string;
  /** One sentence per entry, so mining can grab the whole sentence. */
  sentences: string[];
  /** Lower-cased surface form → gloss. Every word of the story must have one. */
  glossary: Record<string, GlossEntry>;
}
