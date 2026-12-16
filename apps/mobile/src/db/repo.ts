import type { SQLiteDatabase } from "expo-sqlite";
import { randomUUID } from "expo-crypto";
import type { MemoryState } from "@sprachlern/core";
import type { CardState, Module, Rating, Strand, StrandMinutes } from "@sprachlern/schema";

export const DEVICE_ID = "local-device";

export interface TrainerCard {
  id: string;
  chunkId: string;
  answer: string;
  meaningDe: string;
  patternKey: string | null;
  memory: MemoryState;
}

export interface ContextRow {
  id: string;
  sentence: string;
  translationDe: string | null;
}

interface CardRow {
  id: string;
  chunk_id: string;
  answer: string;
  meaning_de: string;
  pattern_key: string | null;
  due: string;
  stability: number;
  difficulty: number;
  state: CardState;
  reps: number;
  lapses: number;
  learning_steps: number;
  scheduled_days: number;
  last_review_at: string | null;
}

function toTrainerCard(row: CardRow): TrainerCard {
  return {
    id: row.id,
    chunkId: row.chunk_id,
    answer: row.answer,
    meaningDe: row.meaning_de,
    patternKey: row.pattern_key,
    memory: {
      due: new Date(row.due),
      stability: row.stability,
      difficulty: row.difficulty,
      state: row.state,
      reps: row.reps,
      lapses: row.lapses,
      learningSteps: row.learning_steps,
      scheduledDays: row.scheduled_days,
      lastReviewAt: row.last_review_at ? new Date(row.last_review_at) : null,
    },
  };
}

/** Cards whose chunk belongs to the learner's dialect variant (or to every variant). */
export async function loadCards(db: SQLiteDatabase, variant: string): Promise<TrainerCard[]> {
  const rows = await db.getAllAsync<CardRow>(
    `SELECT card.*, chunk.answer, chunk.meaning_de, chunk.pattern_key
     FROM card JOIN chunk ON chunk.id = card.chunk_id
     WHERE chunk.variants = '' OR instr(',' || chunk.variants || ',', ',' || ? || ',') > 0
     ORDER BY card.created_at, card.id`,
    variant,
  );
  return rows.map(toTrainerCard);
}

export async function loadContexts(db: SQLiteDatabase, chunkId: string): Promise<ContextRow[]> {
  return db.getAllAsync<ContextRow>(
    "SELECT id, sentence, translation_de AS translationDe FROM chunk_context WHERE chunk_id = ? ORDER BY id",
    chunkId,
  );
}

/** Context ids shown for this card, oldest first. */
export async function loadContextHistory(db: SQLiteDatabase, cardId: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ context_id: string }>(
    "SELECT context_id FROM review_log WHERE card_id = ? AND context_id IS NOT NULL ORDER BY reviewed_at",
    cardId,
  );
  return rows.map((r) => r.context_id);
}

export interface ReviewInput {
  card: TrainerCard;
  next: MemoryState;
  rating: Rating;
  reviewedAt: Date;
  responseMs: number;
  contextId: string | null;
  inputMode: "typed" | "spoken" | "selected";
  userAnswer: string | null;
}

/** Appends the review and stores the derived card state in one transaction. */
export async function saveReview(db: SQLiteDatabase, input: ReviewInput): Promise<void> {
  const { next } = input;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO review_log (id, card_id, reviewed_at, rating, response_ms, context_id, input_mode, user_answer, device_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(), input.card.id, input.reviewedAt.toISOString(), input.rating, input.responseMs,
      input.contextId, input.inputMode, input.userAnswer, DEVICE_ID,
    );
    await db.runAsync(
      `UPDATE card SET due = ?, stability = ?, difficulty = ?, state = ?, reps = ?, lapses = ?,
                       learning_steps = ?, scheduled_days = ?, last_review_at = ?
       WHERE id = ?`,
      next.due.toISOString(), next.stability, next.difficulty, next.state, next.reps, next.lapses,
      next.learningSteps, next.scheduledDays, next.lastReviewAt?.toISOString() ?? null, input.card.id,
    );
  });
}

/**
 * Stores a phrase as a chunk with the sentence as its first context and a new card due
 * now. Used by 1-tap mining in the reader and by error cards from the studio.
 * Returns false if that phrase is already stored for that sentence.
 */
export async function mineSentence(
  db: SQLiteDatabase,
  args: { answer: string; meaningDe: string; sentence: string; memory: MemoryState; origin?: "mined" | "error"; patternKey?: string | null },
): Promise<boolean> {
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT chunk_context.id FROM chunk_context JOIN chunk ON chunk.id = chunk_context.chunk_id
     WHERE chunk_context.sentence = ? AND lower(chunk.answer) = lower(?)`,
    args.sentence, args.answer,
  );
  if (existing) return false;

  const chunkId = randomUUID();
  const now = new Date().toISOString();
  const m = args.memory;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "INSERT INTO chunk (id, seed_key, answer, meaning_de, pattern_key) VALUES (?, NULL, ?, ?, ?)",
      chunkId, args.answer, args.meaningDe, args.patternKey ?? null,
    );
    await db.runAsync(
      "INSERT INTO chunk_context (id, chunk_id, sentence, translation_de) VALUES (?, ?, ?, NULL)",
      randomUUID(), chunkId, args.sentence,
    );
    await db.runAsync(
      `INSERT INTO card (id, chunk_id, origin, created_at, due, stability, difficulty, state, reps,
                         lapses, learning_steps, scheduled_days, last_review_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      randomUUID(), chunkId, args.origin ?? "mined", now, m.due.toISOString(), m.stability, m.difficulty, m.state, m.reps,
      m.lapses, m.learningSteps, m.scheduledDays,
    );
  });
  return true;
}

export function localDay(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function recordActivity(
  db: SQLiteDatabase,
  module: Module,
  strand: Strand,
  activeSeconds: number,
): Promise<void> {
  if (activeSeconds < 5) return;
  await db.runAsync(
    "INSERT INTO activity (id, day, module, strand, active_seconds) VALUES (?, ?, ?, ?, ?)",
    randomUUID(), localDay(), module, strand, Math.round(activeSeconds),
  );
}

/** Active minutes per strand for the 7 days before today (today is excluded so the plan stays stable). */
export async function strandMinutesLast7Days(db: SQLiteDatabase, today = new Date()): Promise<StrandMinutes> {
  const start = new Date(today);
  start.setDate(start.getDate() - 7);
  const rows = await db.getAllAsync<{ strand: Strand; seconds: number }>(
    "SELECT strand, SUM(active_seconds) AS seconds FROM activity WHERE day >= ? AND day < ? GROUP BY strand",
    localDay(start), localDay(today),
  );
  const minutes = { input: 0, output: 0, language_focus: 0, fluency: 0 };
  for (const r of rows) minutes[r.strand] = r.seconds / 60;
  return minutes;
}

export async function strandMinutesToday(db: SQLiteDatabase): Promise<StrandMinutes> {
  const rows = await db.getAllAsync<{ strand: Strand; seconds: number }>(
    "SELECT strand, SUM(active_seconds) AS seconds FROM activity WHERE day = ? GROUP BY strand",
    localDay(),
  );
  const minutes = { input: 0, output: 0, language_focus: 0, fluency: 0 };
  for (const r of rows) minutes[r.strand] = r.seconds / 60;
  return minutes;
}

export interface LearnerProfile {
  variant: string;
  dailyMinutes: number;
  cefr: string;
  wordFamilies: number;
  listeningLevel: string;
}

export async function loadProfile(db: SQLiteDatabase): Promise<LearnerProfile | null> {
  return db.getFirstAsync<LearnerProfile>(
    `SELECT variant, daily_minutes AS dailyMinutes, cefr, word_families AS wordFamilies,
            listening_level AS listeningLevel
     FROM learner_profile WHERE id = 1`,
  );
}

export async function saveProfile(db: SQLiteDatabase, p: LearnerProfile): Promise<void> {
  await db.runAsync(
    `INSERT INTO learner_profile (id, variant, daily_minutes, cefr, word_families, listening_level, created_at)
     VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET variant = excluded.variant, daily_minutes = excluded.daily_minutes,
       cefr = excluded.cefr, word_families = excluded.word_families, listening_level = excluded.listening_level`,
    p.variant, p.dailyMinutes, p.cefr, p.wordFamilies, p.listeningLevel, new Date().toISOString(),
  );
}

export interface ChunkProgress {
  seedKey: string | null;
  reps: number;
  stability: number;
}

/** Per-chunk progress, used to unlock fluency material made only of familiar language. */
export async function loadChunkProgress(db: SQLiteDatabase): Promise<ChunkProgress[]> {
  return db.getAllAsync<ChunkProgress>(
    `SELECT chunk.seed_key AS seedKey, MAX(card.reps) AS reps, MAX(card.stability) AS stability
     FROM chunk JOIN card ON card.chunk_id = chunk.id GROUP BY chunk.id`,
  );
}

/** Sentences of chunks the learner has already recalled successfully: material for shadowing. */
export async function loadFamiliarSentences(db: SQLiteDatabase, variant: string, limit = 12): Promise<ContextRow[]> {
  return db.getAllAsync<ContextRow>(
    `SELECT chunk_context.id, chunk_context.sentence, chunk_context.translation_de AS translationDe
     FROM chunk_context
     JOIN chunk ON chunk.id = chunk_context.chunk_id
     JOIN card ON card.chunk_id = chunk.id
     WHERE card.reps > 0 AND card.lapses < card.reps
       AND (chunk.variants = '' OR instr(',' || chunk.variants || ',', ',' || ? || ',') > 0)
     GROUP BY chunk_context.id
     ORDER BY MAX(card.stability) DESC
     LIMIT ?`,
    variant, limit,
  );
}

/** Finds the card for a chunk by its answer text, case-insensitively. */
export async function findCardByAnswer(db: SQLiteDatabase, answer: string): Promise<TrainerCard | null> {
  const row = await db.getFirstAsync<CardRow>(
    `SELECT card.*, chunk.answer, chunk.meaning_de, chunk.pattern_key
     FROM card JOIN chunk ON chunk.id = card.chunk_id
     WHERE lower(chunk.answer) = lower(?) LIMIT 1`,
    answer,
  );
  return row ? toTrainerCard(row) : null;
}

export async function allChunkAnswers(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ answer: string }>("SELECT answer FROM chunk");
  return rows.map((r) => r.answer);
}

export async function loadSettings(db: SQLiteDatabase): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM setting");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function saveSetting(db: SQLiteDatabase, key: string, value: string | null): Promise<void> {
  if (value === null) await db.runAsync("DELETE FROM setting WHERE key = ?", key);
  else
    await db.runAsync(
      "INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      key, value,
    );
}
