import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import * as Speech from "expo-speech";
import { MemoryScheduler, decideErrorCards, type ErrorCardDecision } from "@sprachlern/core";
import { scenarios } from "@sprachlern/pack-es";
import type { Hint, Review, ReviewItem, StudioTurn } from "@sprachlern/schema";
import { allChunkAnswers, findCardByAnswer, mineSentence, saveReview } from "../../src/db/repo";
import { speechLanguage, useProfile } from "../../src/lib/profile";
import {
  StudioError,
  askHint,
  partnerTurn,
  reviewConversation,
  studioContext,
  toStudioScenario,
} from "../../src/lib/studio";
import { colors } from "../../src/lib/theme";
import { useActiveTime } from "../../src/lib/useActiveTime";

type Phase = "briefing" | "talking" | "reviewing" | "review";

const ERROR_TEXT: Record<StudioError["kind"], string> = {
  offline: "Keine Internetverbindung. Gespräche brauchen das Netz, Trainer und Reader gehen offline.",
  not_configured: "Das Studio ist noch nicht mit dem Backend verbunden.",
  server: "Der Server antwortet gerade nicht. Versuch es gleich noch einmal.",
};

export default function ConversationScreen() {
  useActiveTime("studio");
  const { scenario: key } = useLocalSearchParams<{ scenario: string }>();
  const scenario = scenarios.find((s) => s.key === key);
  const db = useSQLiteContext();
  const router = useRouter();
  const { profile } = useProfile();
  const variant = profile?.variant ?? "es-ES";
  const context = useMemo(() => studioContext(variant, profile?.cefr ?? "A1"), [variant, profile?.cefr]);

  const [phase, setPhase] = useState<Phase>("briefing");
  const [turns, setTurns] = useState<StudioTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<Hint | null>(null);
  const [voice, setVoice] = useState(true);
  const [missionDone, setMissionDone] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [decision, setDecision] = useState<ErrorCardDecision | null>(null);
  const [accepted, setAccepted] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  if (!scenario) return <Text style={styles.body}>Szenario nicht gefunden.</Text>;
  const args = (t: StudioTurn[]) => ({ context, scenario: toStudioScenario(scenario), turns: t });

  const say = (text: string) => {
    if (!voice) return;
    Speech.stop();
    Speech.speak(text, { language: speechLanguage(variant), rate: profile?.cefr === "B1" ? 1 : 0.9 });
  };

  const fail = (e: unknown) => setError(e instanceof StudioError ? ERROR_TEXT[e.kind] : "Etwas ist schiefgelaufen.");

  const begin = () => {
    const opening: StudioTurn = { role: "partner", text: scenario.opening };
    setTurns([opening]);
    setPhase("talking");
    say(opening.text);
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const next = [...turns, { role: "learner" as const, text }];
    setTurns(next);
    setDraft("");
    setHint(null);
    setError(null);
    setBusy(true);
    try {
      const reply = await partnerTurn(args(next));
      setTurns([...next, { role: "partner", text: reply.reply }]);
      if (reply.missionComplete) setMissionDone(true);
      say(reply.reply);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  const requestHint = async () => {
    setBusy(true);
    setError(null);
    try {
      setHint(await askHint(args(turns)));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    Speech.stop();
    setPhase("reviewing");
    setError(null);
    try {
      const r = await reviewConversation(args(turns));
      const d = decideErrorCards(r.items, await allChunkAnswers(db));
      setReview(r);
      setDecision(d);
      setAccepted(new Set(d.create.map((_, i) => i)));
      setPhase("review");
    } catch (e) {
      fail(e);
      setPhase("talking");
    }
  };

  const saveCards = async () => {
    if (!decision) return;
    const scheduler = new MemoryScheduler();
    const now = new Date();
    for (const [i, item] of decision.create.entries()) {
      if (!accepted.has(i)) continue;
      await mineSentence(db, {
        answer: item.chunk,
        meaningDe: item.explanationDe,
        sentence: item.corrected,
        memory: scheduler.newMemoryState(now),
        origin: "error",
        patternKey: item.patternKey,
      });
    }
    // A known chunk used wrongly in free speech is a failed retrieval (rated Again),
    // unless it was already reviewed today.
    for (const { answer } of decision.lapse) {
      const card = await findCardByAnswer(db, answer);
      if (!card || !card.memory.lastReviewAt) continue;
      if (now.getTime() - card.memory.lastReviewAt.getTime() < 86_400_000) continue;
      await saveReview(db, {
        card,
        next: scheduler.review(card.memory, 1, now),
        rating: 1,
        reviewedAt: now,
        responseMs: 0,
        contextId: null,
        inputMode: "spoken",
        userAnswer: null,
      });
    }
    setSaved(true);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: scenario.titleDe }} />

      {phase === "briefing" && (
        <ScrollView contentContainerStyle={styles.page}>
          <Text style={styles.label}>Deine Mission</Text>
          <Text style={styles.mission}>{scenario.missionDe}</Text>
          <Text style={styles.label}>Nützliche Wendungen</Text>
          <View style={styles.chips}>
            {scenario.targetChunks.map((c) => (
              <Text key={c} style={styles.chip}>
                {c}
              </Text>
            ))}
          </View>
          <Text style={styles.body}>
            Fehler sind erwünscht: Sie zeigen, was du als Nächstes lernen kannst. Wenn du nicht weiterweißt, tippe auf
            „Hilf mir“.
          </Text>
          <Pressable style={styles.primary} onPress={begin}>
            <Text style={styles.primaryText}>Gespräch beginnen</Text>
          </Pressable>
        </ScrollView>
      )}

      {(phase === "talking" || phase === "reviewing") && (
        <>
          <ScrollView ref={scroll} contentContainerStyle={styles.chat}>
            {turns.map((t, i) => (
              <Pressable
                key={i}
                onPress={() => t.role === "partner" && say(t.text)}
                style={[styles.bubble, t.role === "learner" ? styles.learner : styles.partner]}
              >
                <Text style={[styles.bubbleText, t.role === "learner" && styles.learnerText]}>{t.text}</Text>
              </Pressable>
            ))}
            {busy && <ActivityIndicator style={styles.spinner} />}
            {missionDone && (
              <Text style={styles.missionDone}>Mission erfüllt. Du kannst weiterreden oder das Gespräch beenden.</Text>
            )}
            {hint && (
              <View style={styles.hint}>
                {hint.suggestions.map((s) => (
                  <Pressable key={s.text} onPress={() => setDraft(s.text)}>
                    <Text style={styles.hintText}>{s.text}</Text>
                    <Text style={styles.hintMeaning}>{s.meaningDe}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {error && <Text style={styles.error}>{error}</Text>}
            {phase === "reviewing" && <Text style={styles.body}>Rückmeldung wird erstellt …</Text>}
          </ScrollView>
          <View style={styles.toolbar}>
            <Pressable onPress={() => void requestHint()} disabled={busy}>
              <Text style={styles.tool}>Hilf mir</Text>
            </Pressable>
            <Pressable onPress={() => setVoice(!voice)}>
              <Text style={styles.tool}>{voice ? "Ton an" : "Ton aus"}</Text>
            </Pressable>
            <Pressable onPress={() => void finish()} disabled={busy || turns.length < 3}>
              <Text style={[styles.tool, (busy || turns.length < 3) && styles.toolDisabled]}>Beenden</Text>
            </Pressable>
          </View>
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => void send()}
              placeholder="Auf Spanisch antworten …"
              style={styles.input}
              autoCorrect={false}
              returnKeyType="send"
              editable={phase === "talking"}
            />
            <Pressable style={[styles.send, (!draft.trim() || busy) && styles.toolDisabled]} onPress={() => void send()}>
              <Text style={styles.sendText}>Senden</Text>
            </Pressable>
          </View>
        </>
      )}

      {phase === "review" && review && decision && (
        <ScrollView contentContainerStyle={styles.page}>
          <Text style={styles.mission}>{review.missionAchieved ? "Mission erfüllt." : "Mission noch offen."}</Text>
          <Text style={styles.body}>{review.summaryDe}</Text>

          {decision.highlight.length > 0 && <Text style={styles.label}>Deine Sätze, richtig gesagt</Text>}
          {decision.highlight.map((item) => (
            <ReviewCard key={item.original + item.corrected} item={item} />
          ))}

          {decision.create.length > 0 && (
            <>
              <Text style={styles.label}>In den Trainer übernehmen</Text>
              {decision.create.map((item, i) => (
                <Pressable
                  key={item.chunk}
                  disabled={saved}
                  onPress={() => {
                    const next = new Set(accepted);
                    if (next.has(i)) next.delete(i);
                    else next.add(i);
                    setAccepted(next);
                  }}
                  style={styles.checkRow}
                >
                  <Text style={styles.check}>{accepted.has(i) ? "☑" : "☐"}</Text>
                  <View style={styles.flex}>
                    <Text style={styles.chunk}>{item.chunk}</Text>
                    <Text style={styles.hintMeaning}>{item.corrected}</Text>
                  </View>
                </Pressable>
              ))}
            </>
          )}

          {saved ? (
            <Pressable style={styles.primary} onPress={() => router.back()}>
              <Text style={styles.primaryText}>Fertig</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.primary} onPress={() => void saveCards()}>
              <Text style={styles.primaryText}>
                {accepted.size > 0 ? `${accepted.size} Karten speichern` : "Ohne Karten weiter"}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

function ReviewCard({ item }: { item: ReviewItem }) {
  return (
    <View style={styles.reviewCard}>
      <Text style={styles.original}>{item.original}</Text>
      <Text style={styles.corrected}>{item.corrected}</Text>
      <Text style={styles.hintMeaning}>{item.explanationDe}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 20, gap: 12 },
  label: { fontSize: 13, fontWeight: "600", color: colors.muted, textTransform: "uppercase", marginTop: 8 },
  mission: { fontSize: 19, lineHeight: 27, color: colors.text, fontWeight: "500" },
  body: { fontSize: 15, color: colors.muted, lineHeight: 21, padding: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: "#EFE7FB", color: colors.strand.output, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, overflow: "hidden" },
  primary: { backgroundColor: colors.strand.output, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  chat: { padding: 16, gap: 10 },
  bubble: { maxWidth: "85%", borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 },
  partner: { alignSelf: "flex-start", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  learner: { alignSelf: "flex-end", backgroundColor: colors.strand.output },
  bubbleText: { fontSize: 17, lineHeight: 24, color: colors.text },
  learnerText: { color: "#fff" },
  spinner: { alignSelf: "flex-start", margin: 8 },
  missionDone: { color: colors.good, fontWeight: "600", textAlign: "center", padding: 8 },
  hint: { backgroundColor: "#FFF8E6", borderRadius: 12, padding: 12, gap: 10 },
  hintText: { fontSize: 16, color: colors.text, fontWeight: "500" },
  hintMeaning: { fontSize: 14, color: colors.muted },
  error: { color: colors.bad, padding: 8 },
  toolbar: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8, borderTopWidth: 1, borderColor: colors.border },
  tool: { color: colors.accent, fontSize: 15, fontWeight: "500" },
  toolDisabled: { opacity: 0.4 },
  inputRow: { flexDirection: "row", gap: 8, padding: 12, paddingBottom: 24 },
  input: { flex: 1, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, fontSize: 17 },
  send: { backgroundColor: colors.strand.output, borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
  sendText: { color: "#fff", fontWeight: "600" },
  reviewCard: { backgroundColor: colors.card, borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.border },
  original: { fontSize: 15, color: colors.muted, textDecorationLine: "line-through" },
  corrected: { fontSize: 17, color: colors.text, fontWeight: "600" },
  checkRow: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.card, borderRadius: 12, padding: 12 },
  check: { fontSize: 22, color: colors.strand.output },
  chunk: { fontSize: 17, color: colors.text, fontWeight: "600" },
});
