import type { SQLiteDatabase } from "expo-sqlite";
import { randomUUID } from "expo-crypto";
import { MemoryScheduler } from "@sprachlern/core";
import { seedChunks } from "@sprachlern/pack-es";

const SCHEMA_VERSION = 2;

/** Key-value app settings (speech tempo, chosen voice, ...). */
const SCHEMA_V2 = `
CREATE TABLE IF NOT EXISTS setting (
  key    TEXT PRIMARY KEY NOT NULL,
  value  TEXT NOT NULL
);
`;

/**
 * Local-first store. Mirrors the server schema closely so PowerSync can take over the
 * sync later; review_log stays append-only and card state is derived from it.
 */
const SCHEMA_V1 = `
CREATE TABLE chunk (
  id           TEXT PRIMARY KEY NOT NULL,
  seed_key     TEXT UNIQUE,
  answer       TEXT NOT NULL,
  meaning_de   TEXT NOT NULL,
  pattern_key  TEXT,
  variants     TEXT NOT NULL DEFAULT ''   -- comma-separated; empty = every variant
);

CREATE TABLE chunk_context (
  id              TEXT PRIMARY KEY NOT NULL,
  chunk_id        TEXT NOT NULL REFERENCES chunk(id) ON DELETE CASCADE,
  sentence        TEXT NOT NULL,
  translation_de  TEXT
);
CREATE INDEX chunk_context_chunk ON chunk_context(chunk_id);

CREATE TABLE card (
  id              TEXT PRIMARY KEY NOT NULL,
  chunk_id        TEXT NOT NULL REFERENCES chunk(id) ON DELETE CASCADE,
  origin          TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  due             TEXT NOT NULL,
  stability       REAL NOT NULL,
  difficulty      REAL NOT NULL,
  state           TEXT NOT NULL,
  reps            INTEGER NOT NULL,
  lapses          INTEGER NOT NULL,
  learning_steps  INTEGER NOT NULL,
  scheduled_days  REAL NOT NULL,
  last_review_at  TEXT
);
CREATE INDEX card_due ON card(due);

CREATE TABLE review_log (
  id           TEXT PRIMARY KEY NOT NULL,
  card_id      TEXT NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  reviewed_at  TEXT NOT NULL,
  rating       INTEGER NOT NULL,
  response_ms  INTEGER NOT NULL,
  context_id   TEXT,
  input_mode   TEXT NOT NULL,
  user_answer  TEXT,
  device_id    TEXT NOT NULL
);
CREATE INDEX review_log_card ON review_log(card_id, reviewed_at);

CREATE TABLE activity (
  id              TEXT PRIMARY KEY NOT NULL,
  day             TEXT NOT NULL,
  module          TEXT NOT NULL,
  strand          TEXT NOT NULL,
  active_seconds  INTEGER NOT NULL
);
CREATE INDEX activity_day ON activity(day);

CREATE TABLE learner_profile (
  id                  INTEGER PRIMARY KEY CHECK (id = 1),
  variant             TEXT NOT NULL,
  daily_minutes       INTEGER NOT NULL,
  cefr                TEXT NOT NULL,
  word_families       INTEGER NOT NULL,
  listening_level     TEXT NOT NULL,
  created_at          TEXT NOT NULL
);
`;

export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  // Connection settings: must run outside a transaction (WAL cannot be enabled inside one).
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const version = row?.user_version ?? 0;
  if (version < SCHEMA_VERSION) {
    await db.withTransactionAsync(async () => {
      if (version < 1) await db.execAsync(SCHEMA_V1);
      if (version < 2) await db.execAsync(SCHEMA_V2);
      await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    });
  }
  await syncSeedChunks(db);
}

/**
 * Adds seed chunks that this install does not have yet (new app versions ship more
 * content). Existing cards and their history stay untouched. New cards keep the
 * curriculum order through staggered created_at timestamps.
 */
export async function syncSeedChunks(db: SQLiteDatabase): Promise<number> {
  const existing = new Set(
    (await db.getAllAsync<{ seed_key: string }>("SELECT seed_key FROM chunk WHERE seed_key IS NOT NULL")).map((r) => r.seed_key),
  );
  const missing = seedChunks.filter((c) => !existing.has(c.key));
  if (missing.length === 0) return 0;
  const now = Date.now();
  const memory = new MemoryScheduler().newMemoryState(new Date(now));
  await db.withTransactionAsync(async () => {
    for (const [index, chunk] of missing.entries()) {
      const chunkId = randomUUID();
      await db.runAsync(
        "INSERT INTO chunk (id, seed_key, answer, meaning_de, pattern_key, variants) VALUES (?, ?, ?, ?, ?, ?)",
        chunkId, chunk.key, chunk.answer, chunk.meaningDe, chunk.patternKey, chunk.variants.join(","),
      );
      for (const ctx of chunk.contexts) {
        await db.runAsync(
          "INSERT INTO chunk_context (id, chunk_id, sentence, translation_de) VALUES (?, ?, ?, ?)",
          randomUUID(), chunkId, ctx.sentence, ctx.translationDe,
        );
      }
      await db.runAsync(
        `INSERT INTO card (id, chunk_id, origin, created_at, due, stability, difficulty, state, reps,
                           lapses, learning_steps, scheduled_days, last_review_at)
         VALUES (?, ?, 'curriculum', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        randomUUID(), chunkId, new Date(now + index).toISOString(), memory.due.toISOString(), memory.stability,
        memory.difficulty, memory.state, memory.reps, memory.lapses, memory.learningSteps, memory.scheduledDays,
      );
    }
  });
  return missing.length;
}
