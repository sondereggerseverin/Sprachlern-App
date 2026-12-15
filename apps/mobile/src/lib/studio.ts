import {
  HintSchema,
  PartnerReplySchema,
  ReviewSchema,
  type Hint,
  type PartnerReply,
  type Review,
  type StudioContext,
  type StudioRequest,
  type StudioScenario,
  type StudioTurn,
} from "@sprachlern/schema";
import { esManifest, type Scenario } from "@sprachlern/pack-es";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** The studio needs the backend; everything else in the app works offline. */
export const studioConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export class StudioError extends Error {
  constructor(
    message: string,
    readonly kind: "offline" | "not_configured" | "server",
  ) {
    super(message);
  }
}

export function studioContext(variant: string, cefr: string): StudioContext {
  const v = esManifest.variants.find((x) => x.id === variant);
  return {
    languageName: esManifest.name,
    variant,
    variantLabel: v?.label ?? variant,
    cefr: cefr === "A0" ? "A1" : cefr,
    patternKeys: esManifest.contrastModules,
  };
}

export function toStudioScenario(s: Scenario): StudioScenario {
  return {
    key: s.key,
    missionDe: s.missionDe,
    persona: s.persona,
    successCriteria: s.successCriteria,
    targetChunks: s.targetChunks,
  };
}

async function call(body: StudioRequest): Promise<unknown> {
  if (!studioConfigured) throw new StudioError("Backend nicht konfiguriert", "not_configured");
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/studio`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY ?? "",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new StudioError("Keine Verbindung", "offline");
  }
  if (!res.ok) throw new StudioError(`Serverfehler ${res.status}`, "server");
  return res.json();
}

type Args = { context: StudioContext; scenario: StudioScenario; turns: StudioTurn[] };

export async function partnerTurn(args: Args): Promise<PartnerReply> {
  return PartnerReplySchema.parse(await call({ action: "turn", ...args }));
}

export async function askHint(args: Args): Promise<Hint> {
  return HintSchema.parse(await call({ action: "hint", ...args }));
}

export async function reviewConversation(args: Args): Promise<Review> {
  return ReviewSchema.parse(await call({ action: "review", ...args }));
}
