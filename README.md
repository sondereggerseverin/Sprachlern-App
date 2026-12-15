# Sprachlern-App

Wissenschaftlich fundierte Sprachlern-App: Four Strands (Nation), FSRS, Active Recall, TBLT, Audio-First.
MVP: Spanisch (es-ES und es-419), danach Englisch und Französisch als Language Packs.

Architektur und MVP-Plan: [Claude Doc](https://claude.ai/artifact/7SsVcjfxdmaDdjZGMLLqdo)

## Struktur

| Pfad | Inhalt |
| --- | --- |
| `packages/schema` | Zod-Schemas, geteilt von App, Edge Functions und Pipeline |
| `packages/core` | Sprachagnostische Engine: FSRS-Adapter (ts-fsrs, FSRS-6), Text-Abdeckung (i+1), Four-Strands-Planer |
| `packages/language-packs/es` | Spanisch-Manifest mit Dialekt-Varianten |
| `supabase/migrations` | Postgres-Schema mit Row Level Security |
| `apps/` | Expo-App (folgt in Arbeitspaket 2) |

`packages/core` darf keine konkreten Language Packs importieren; ESLint erzwingt das.

## Entwicklung

```sh
pnpm install
pnpm test        # Vitest
pnpm typecheck
pnpm lint
```

Node ≥ 20, pnpm 10.
