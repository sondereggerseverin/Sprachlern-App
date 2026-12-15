-- Initial schema for the language-learning app (architecture doc, section 2).
-- Layer 1: global pack content (read-only for learners).
-- Layer 2: per-user knowledge graph and FSRS card state.
-- Layer 3: append-only learning log.

create extension if not exists vector;

-- ---------------------------------------------------------------- pack content
create table language_pack (
  id          text primary key,              -- ISO 639-1, e.g. 'es'
  version     text not null,
  manifest    jsonb not null,                -- validated by LanguagePackManifestSchema
  updated_at  timestamptz not null default now()
);

create table word_family (
  id          uuid primary key default gen_random_uuid(),
  pack_id     text not null references language_pack(id),
  head_lemma  text not null,
  freq_rank   integer not null
);
create index on word_family (pack_id, freq_rank);

create table lexeme (
  id              uuid primary key default gen_random_uuid(),
  pack_id         text not null references language_pack(id),
  lemma           text not null,
  pos             text not null,
  gender          text,
  article         text,                     -- 'el' / 'la' for Spanish nouns
  word_family_id  uuid references word_family(id),
  freq_rank       integer not null,
  cefr            text check (cefr in ('A1','A2','B1','B2','C1','C2')),
  ipa             text,
  variant_tags    text[] not null default '{}',
  features        jsonb not null default '{}',
  unique (pack_id, lemma, pos)
);
create index on lexeme (pack_id, freq_rank);

create table grammar_pattern (
  id                 uuid primary key default gen_random_uuid(),
  pack_id            text not null references language_pack(id),
  key                text not null,          -- e.g. 'ser_estar'
  contrast_group     text,
  short_explanation  text not null check (length(short_explanation) <= 600),
  visual_spec        jsonb,
  error_types        text[] not null default '{}',
  unique (pack_id, key)
);

create table chunk (
  id             uuid primary key default gen_random_uuid(),
  pack_id        text not null references language_pack(id),
  text           text not null,
  normalized     text not null,
  type           text not null check (type in ('collocation','phrasal_verb','fixed_expression','sentence_frame','noun_with_article')),
  lexeme_ids     uuid[] not null default '{}',
  pattern_ids    uuid[] not null default '{}',
  cefr           text,
  freq_rank      integer,
  register       text,
  variant_tags   text[] not null default '{}',
  counterpart_id uuid references chunk(id),  -- spoken/written pair, e.g. "Je sais pas"
  embedding      vector(1024),
  unique (pack_id, normalized)
);

create table chunk_context (
  id             uuid primary key default gen_random_uuid(),
  chunk_id       uuid not null references chunk(id) on delete cascade,
  sentence       text not null,
  translation_de text not null,
  cloze_start    integer not null,
  cloze_end      integer not null,
  audio_path     text,
  word_timings   jsonb,
  variant        text,
  source         text not null check (source in ('curated','generated'))
);
create index on chunk_context (chunk_id);

create table phoneme_contrast (
  id             uuid primary key default gen_random_uuid(),
  pack_id        text not null references language_pack(id),
  phoneme_a      text not null,
  phoneme_b      text not null,
  minimal_pairs  jsonb not null              -- [{a: 'pero', b: 'perro', audio_a, audio_b}]
);

create table content_item (
  id                  uuid primary key default gen_random_uuid(),
  pack_id             text not null references language_pack(id),
  type                text not null check (type in ('story','dialog','podcast')),
  cefr                text,
  variant             text,
  title               text not null,
  body                text not null,
  tokens              jsonb not null,         -- [{surface, lemmaId, kind}]
  lemma_ids           uuid[] not null,        -- for coverage queries
  audio_path          text,
  word_timings        jsonb,
  generated_for_user  uuid references auth.users(id) on delete cascade,
  created_at          timestamptz not null default now()
);
create index on content_item using gin (lemma_ids);

create table scenario (
  id                uuid primary key default gen_random_uuid(),
  pack_id           text not null references language_pack(id),
  key               text not null,
  cefr              text not null,
  mission           text not null,
  success_criteria  jsonb not null,
  persona           jsonb not null,
  target_chunk_ids  uuid[] not null default '{}',
  unique (pack_id, key)
);

-- ------------------------------------------------------ user knowledge + FSRS
create table learner_profile (
  user_id            uuid not null references auth.users(id) on delete cascade,
  pack_id            text not null references language_pack(id),
  variant            text not null,
  cefr_estimate      text,
  cefr_confidence    real,
  daily_minutes      integer not null default 20 check (daily_minutes between 5 and 120),
  desired_retention  real not null default 0.9 check (desired_retention between 0.7 and 0.97),
  fsrs_weights       real[],                  -- null = library defaults
  created_at         timestamptz not null default now(),
  primary key (user_id, pack_id)
);

create table user_lexeme (
  user_id           uuid not null references auth.users(id) on delete cascade,
  lexeme_id         uuid not null references lexeme(id),
  status            text not null check (status in ('unknown','seen','learning','known','mastered')),
  receptive_score   real not null default 0,
  productive_score  real not null default 0,
  exposures         integer not null default 0,
  source            text not null check (source in ('placement','reading','review','inferred')),
  last_seen_at      timestamptz,
  primary key (user_id, lexeme_id)
);

create table card (
  id              uuid primary key,           -- generated on the client
  user_id         uuid not null references auth.users(id) on delete cascade,
  pack_id         text not null references language_pack(id),
  target_type     text not null check (target_type in ('chunk','pattern','phoneme_contrast')),
  target_id       uuid not null,
  card_type       text not null,
  origin          text not null check (origin in ('mined','error','curriculum','placement')),
  origin_ref      uuid,
  created_at      timestamptz not null,
  -- FSRS state, derived from review_log
  due             timestamptz not null,
  stability       real not null default 0,
  difficulty      real not null default 0,
  state           text not null check (state in ('new','learning','review','relearning')),
  reps            integer not null default 0,
  lapses          integer not null default 0,
  learning_steps  integer not null default 0,
  scheduled_days  real not null default 0,
  last_review_at  timestamptz
);
create index on card (user_id, due);

create table review_log (
  id           uuid primary key,              -- generated on the client: idempotent sync
  card_id      uuid not null references card(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  reviewed_at  timestamptz not null,
  rating       smallint not null check (rating between 1 and 4),
  response_ms  integer not null,
  context_id   uuid references chunk_context(id),
  input_mode   text not null check (input_mode in ('typed','spoken','selected')),
  user_answer  text,
  device_id    text not null
);
create index on review_log (card_id, reviewed_at);

-- ------------------------------------------------------------- learning log
create table session (
  id          uuid primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  pack_id     text not null references language_pack(id),
  day         date not null,
  plan        jsonb not null,                 -- planned minutes per strand
  started_at  timestamptz not null,
  ended_at    timestamptz
);

create table activity (
  id              uuid primary key,
  session_id      uuid not null references session(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  module          text not null,
  strand          text not null check (strand in ('input','output','language_focus','fluency')),
  active_seconds  integer not null default 0,
  payload         jsonb
);

create view strand_minutes_7d
with (security_invoker = true) as
select a.user_id, s.pack_id, a.strand, sum(a.active_seconds) / 60.0 as minutes
from activity a join session s on s.id = a.session_id
where s.day > current_date - 7
group by a.user_id, s.pack_id, a.strand;

create table conversation (
  id              uuid primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  scenario_id     uuid references scenario(id),
  mission_status  text not null default 'open' check (mission_status in ('open','completed','abandoned')),
  started_at      timestamptz not null default now()
);

create table conversation_turn (
  id               uuid primary key,
  conversation_id  uuid not null references conversation(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  role             text not null check (role in ('learner','partner')),
  text             text not null,
  stt_confidence   real,
  recast_text      text,
  created_at       timestamptz not null default now()
);

create table error_observation (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  turn_id         uuid not null references conversation_turn(id) on delete cascade,
  original        text not null,
  corrected       text not null,
  error_type      text not null,
  pattern_id      uuid references grammar_pattern(id),
  chunk_id        uuid references chunk(id),
  confidence      real not null,
  status          text not null default 'proposed' check (status in ('proposed','accepted','dismissed')),
  card_id         uuid references card(id)
);

-- ---------------------------------------------------------------------- RLS
-- Pack content: readable by every signed-in user, written only by the service role.
do $$
declare t text;
begin
  foreach t in array array['language_pack','word_family','lexeme','grammar_pattern','chunk',
                           'chunk_context','phoneme_contrast','scenario'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "read pack content" on %I for select to authenticated using (true)', t);
  end loop;

  foreach t in array array['learner_profile','user_lexeme','card','review_log','session',
                           'activity','conversation','conversation_turn','error_observation'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all to authenticated
                    using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- content_item: shared curated texts plus texts generated for the user.
alter table content_item enable row level security;
create policy "curated or own generated content" on content_item for select to authenticated
  using (generated_for_user is null or generated_for_user = auth.uid());

-- review_log is append-only for learners.
revoke update, delete on review_log from authenticated;
