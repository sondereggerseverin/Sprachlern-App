// Supabase Edge Function: role-play partner, phrasing hints and post-task review.
// Deploy: supabase functions deploy studio ; secret: supabase secrets set ANTHROPIC_API_KEY=...
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { HintSchema, PartnerReplySchema, ReviewSchema, StudioRequestSchema, type StudioRequest } from "./schemas.ts";
import { hintSystemPrompt, partnerSystemPrompt, reviewSystemPrompt, transcriptMessage } from "./prompts.ts";

// Models as chosen in the architecture doc: a strong model for the live conversation,
// a small fast one for hints and the review. Override per environment if needed.
const PARTNER_MODEL = Deno.env.get("STUDIO_PARTNER_MODEL") ?? "claude-sonnet-5-5";
const HELPER_MODEL = Deno.env.get("STUDIO_HELPER_MODEL") ?? "claude-haiku-5-5";

const client = new Anthropic();

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const parsed = StudioRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request", detail: parsed.error.issues }, 400);

  try {
    switch (parsed.data.action) {
      case "turn":
        return json(await partnerTurn(parsed.data));
      case "hint":
        return json(await hint(parsed.data));
      case "review":
        return json(await review(parsed.data));
    }
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: "rate_limited" }, 429);
    if (error instanceof Anthropic.APIError) {
      console.error("Claude API error", error.status, error.message);
      return json({ error: "upstream_error" }, 502);
    }
    console.error(error);
    return json({ error: "internal_error" }, 500);
  }
});

async function partnerTurn(req: StudioRequest) {
  const response = await client.beta.messages.parse({
    model: PARTNER_MODEL,
    max_tokens: 2000,
    // Chat is latency-sensitive; low effort keeps replies quick and short.
    output_config: { effort: "low", format: betaZodOutputFormat(PartnerReplySchema) },
    // On a safety decline the API retries on a suitable model instead of ending the conversation.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [{ type: "text", text: partnerSystemPrompt(req.context, req.scenario), cache_control: { type: "ephemeral" } }],
    messages: conversationMessages(req),
  });
  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return { reply: fallbackLine(req), notes: [], missionComplete: false };
  }
  return response.parsed_output;
}

async function hint(req: StudioRequest) {
  const response = await client.beta.messages.parse({
    model: HELPER_MODEL,
    max_tokens: 1000,
    output_config: { effort: "low", format: betaZodOutputFormat(HintSchema) },
    system: hintSystemPrompt(req.context, req.scenario),
    messages: [{ role: "user", content: transcriptMessage(req.turns) || "(The conversation has not started yet.)" }],
  });
  return response.parsed_output ?? { suggestions: [] };
}

async function review(req: StudioRequest) {
  const response = await client.beta.messages.parse({
    model: HELPER_MODEL,
    max_tokens: 4000,
    output_config: { effort: "medium", format: betaZodOutputFormat(ReviewSchema) },
    system: reviewSystemPrompt(req.context, req.scenario),
    messages: [{ role: "user", content: transcriptMessage(req.turns) }],
  });
  return response.parsed_output ?? { summaryDe: "", missionAchieved: false, items: [] };
}

/** The transcript as alternating messages: the learner is the user, the partner the assistant. */
function conversationMessages(req: StudioRequest): Anthropic.Beta.BetaMessageParam[] {
  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const turn of req.turns) {
    messages.push({ role: turn.role === "learner" ? "user" : "assistant", content: turn.text });
  }
  // The API needs a user message first; the partner's opening line is context, not a reply.
  if (messages[0]?.role === "assistant") messages.unshift({ role: "user", content: "(The learner arrives.)" });
  return messages;
}

function fallbackLine(req: StudioRequest): string {
  return req.context.languageName === "Español" ? "Perdona, ¿me lo puedes repetir?" : "…";
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}
