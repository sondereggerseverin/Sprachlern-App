import { z } from "zod";

/**
 * Contract between the app and the `studio` edge function. The function keeps its own
 * copy (Deno cannot import workspace packages); a test in the function folder checks both stay in sync.
 */

export const StudioScenarioSchema = z.object({
  key: z.string().max(64),
  /** Mission in German, shown to the learner and given to the partner as the goal. */
  missionDe: z.string().max(400),
  /** Who the AI plays, written in the target language. */
  persona: z.string().max(600),
  successCriteria: z.array(z.string().max(200)).max(6),
  targetChunks: z.array(z.string().max(60)).max(10),
});
export type StudioScenario = z.infer<typeof StudioScenarioSchema>;

export const StudioTurnSchema = z.object({
  role: z.enum(["learner", "partner"]),
  text: z.string().max(2000),
});
export type StudioTurn = z.infer<typeof StudioTurnSchema>;

export const StudioContextSchema = z.object({
  languageName: z.string().max(40),
  variant: z.string().max(16),
  variantLabel: z.string().max(60),
  cefr: z.string().max(4),
  /** Pattern keys of the pack's contrast modules, for tagging errors. */
  patternKeys: z.array(z.string().max(40)).max(20),
});
export type StudioContext = z.infer<typeof StudioContextSchema>;

export const StudioRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("turn"),
    context: StudioContextSchema,
    scenario: StudioScenarioSchema,
    turns: z.array(StudioTurnSchema).max(60),
  }),
  z.object({
    action: z.literal("hint"),
    context: StudioContextSchema,
    scenario: StudioScenarioSchema,
    turns: z.array(StudioTurnSchema).max(60),
  }),
  z.object({
    action: z.literal("review"),
    context: StudioContextSchema,
    scenario: StudioScenarioSchema,
    turns: z.array(StudioTurnSchema).max(60),
  }),
]);
export type StudioRequest = z.infer<typeof StudioRequestSchema>;

export const PartnerReplySchema = z.object({
  /** What the partner says, in the target language. Errors are corrected only by recasting. */
  reply: z.string(),
  /** Errors the learner made in their last message, kept silent until the review. */
  notes: z.array(z.object({ learnerText: z.string(), correction: z.string() })),
  missionComplete: z.boolean(),
});
export type PartnerReply = z.infer<typeof PartnerReplySchema>;

export const HintSchema = z.object({
  suggestions: z.array(z.object({ text: z.string(), meaningDe: z.string() })),
});
export type Hint = z.infer<typeof HintSchema>;

export const ReviewItemSchema = z.object({
  original: z.string(),
  corrected: z.string(),
  errorType: z.enum(["grammar", "vocabulary", "word_order", "register", "spelling"]),
  /** One of the context's patternKeys, or null. */
  patternKey: z.string().nullable(),
  /** The short phrase worth training; must occur in `corrected`. */
  chunk: z.string(),
  explanationDe: z.string(),
  confidence: z.number(),
});
export type ReviewItem = z.infer<typeof ReviewItemSchema>;

export const ReviewSchema = z.object({
  /** Two or three sentences in German on what went well, encouraging but specific. */
  summaryDe: z.string(),
  missionAchieved: z.boolean(),
  items: z.array(ReviewItemSchema),
});
export type Review = z.infer<typeof ReviewSchema>;
