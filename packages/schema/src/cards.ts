import { z } from "zod";

export const CardTargetTypeSchema = z.enum(["chunk", "pattern", "phoneme_contrast"]);
export const CardTypeSchema = z.enum([
  "cloze_production",
  "listening_recall",
  "dictation",
  "spoken_answer",
  "sentence_build",
  "minimal_pair",
]);
export const CardOriginSchema = z.enum(["mined", "error", "curriculum", "placement"]);
export const CardStateSchema = z.enum(["new", "learning", "review", "relearning"]);
/** FSRS grades: 1 = Again, 2 = Hard, 3 = Good, 4 = Easy. */
export const RatingSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export const InputModeSchema = z.enum(["typed", "spoken", "selected"]);

export const CardSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  packId: z.string(),
  targetType: CardTargetTypeSchema,
  targetId: z.uuid(),
  cardType: CardTypeSchema,
  origin: CardOriginSchema,
  originRef: z.uuid().nullable(),
  createdAt: z.date(),
  // FSRS memory state (derived from the review log; never edited directly).
  due: z.date(),
  stability: z.number().nonnegative(),
  difficulty: z.number().nonnegative(),
  state: CardStateSchema,
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  learningSteps: z.number().int().nonnegative(),
  scheduledDays: z.number().nonnegative(),
  lastReviewAt: z.date().nullable(),
});
export type Card = z.infer<typeof CardSchema>;
export type CardType = z.infer<typeof CardTypeSchema>;
export type CardState = z.infer<typeof CardStateSchema>;
export type Rating = z.infer<typeof RatingSchema>;

/** Append-only. The id is generated on the client so offline writes are idempotent. */
export const ReviewLogEntrySchema = z.object({
  id: z.uuid(),
  cardId: z.uuid(),
  userId: z.uuid(),
  reviewedAt: z.date(),
  rating: RatingSchema,
  responseMs: z.number().int().nonnegative(),
  contextId: z.uuid().nullable(),
  inputMode: InputModeSchema,
  userAnswer: z.string().nullable(),
  deviceId: z.string(),
});
export type ReviewLogEntry = z.infer<typeof ReviewLogEntrySchema>;
