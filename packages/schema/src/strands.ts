import { z } from "zod";

/** Paul Nation's four strands. Every activity counts towards exactly one. */
export const StrandSchema = z.enum(["input", "output", "language_focus", "fluency"]);
export type Strand = z.infer<typeof StrandSchema>;
export const STRANDS: readonly Strand[] = StrandSchema.options;

export const ModuleSchema = z.enum(["reader", "audio_feed", "trainer", "studio", "fluency_lab", "minimal_pairs"]);
export type Module = z.infer<typeof ModuleSchema>;

/** Fixed module → strand mapping (architecture doc, section 3.3). */
export const MODULE_STRAND: Readonly<Record<Module, Strand>> = {
  reader: "input",
  audio_feed: "input",
  studio: "output",
  trainer: "language_focus",
  minimal_pairs: "language_focus",
  fluency_lab: "fluency",
};

export type StrandMinutes = Readonly<Record<Strand, number>>;
