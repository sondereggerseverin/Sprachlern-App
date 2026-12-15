# Sprachlern-App

Wissenschaftlich fundierte Sprachlern-App: Four Strands (Nation), FSRS, Active Recall, TBLT, Audio-First.
MVP: Spanisch (es-ES und es-419), danach Englisch und Französisch als Language Packs.

Architektur und MVP-Plan: [Claude Doc](https://claude.ai/artifact/7SsVcjfxdmaDdjZGMLLqdo)

## Struktur

| Pfad | Inhalt |
| --- | --- |
| `packages/schema` | Zod-Schemas, geteilt von App, Edge Functions und Pipeline |
| `packages/core` | Sprachagnostische Engine: FSRS-Adapter (ts-fsrs, FSRS-6), Text-Abdeckung (i+1), Four-Strands-Planer, Antwortprüfung, Einstufung, Fehler → Karten |
| `packages/language-packs/es` | Spanisch-Manifest mit Dialekt-Varianten, Startinhalte (Chunks, Story, Einstufungstest, Szenarien, Fluency-Themen) |
| `apps/mobile` | Expo-App (iOS, Android): Onboarding, Heute, Trainer, Reader, KI-Studio, Fluency-Lab |
| `supabase/migrations` | Postgres-Schema mit Row Level Security (für den späteren Sync) |
| `supabase/functions/studio` | Edge Function für Rollenspiel, Formulierungshilfe und Post-Task-Review (Claude) |

`packages/core` darf keine konkreten Language Packs importieren; ESLint erzwingt das.

## Entwicklung

```sh
pnpm install
pnpm test        # Vitest
pnpm typecheck
pnpm lint
```

Node ≥ 20, pnpm 10.

## APK herunterladen

Jeder Push auf `main` baut die Android-App und veröffentlicht sie unter
[Releases](../../releases/latest). Direktlink zur neuesten Version:
`https://github.com/sondereggerseverin/Sprachlern-App/releases/latest/download/Sprachlern-App.apk`

## App starten

```sh
cd apps/mobile
npx expo start   # QR-Code mit Expo Go (SDK 58) scannen, oder a / i für Emulator
```

Onboarding, Trainer, Reader und Fluency-Lab laufen komplett offline auf dem Gerät (SQLite, Sprachausgabe des Systems).

## KI-Studio einrichten

Das Studio braucht ein Supabase-Projekt und einen Claude-API-Schlüssel:

```sh
supabase link --project-ref <projekt>
supabase secrets set ANTHROPIC_API_KEY=<schlüssel>
supabase functions deploy studio
cp apps/mobile/.env.example apps/mobile/.env   # URL und anon key eintragen
```

Modelle: `claude-sonnet-5-5` für das Gespräch, `claude-haiku-5-5` für Hilfe und Review (änderbar über
`STUDIO_PARTNER_MODEL` / `STUDIO_HELPER_MODEL`).
