import { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import {
  MemoryScheduler,
  buildSessionQueue,
  checkTypedAnswer,
  pickContext,
  planExercise,
  splitCloze,
  type AnswerCheck,
  type ClozeParts,
  type ExercisePlan,
} from "@sprachlern/core";
import type { Rating } from "@sprachlern/schema";
import {
  loadCards,
  loadContextHistory,
  loadContexts,
  saveReview,
  type ContextRow,
  type TrainerCard,
} from "../src/db/repo";
import { formatInterval } from "../src/lib/format";
import { useProfile } from "../src/lib/profile";
import { speak as speakText } from "../src/lib/speech";
import { SpeakCheck } from "../src/components/SpeakCheck";
import { colors } from "../src/lib/theme";
import { useActiveTime } from "../src/lib/useActiveTime";

const SESSION_LIMITS = { maxNew: 5, maxReviews: 30 };
/** A card due again within this window is shown once more in the same session. */
const REQUEUE_WINDOW_MS = 15 * 60_000;

const RATINGS: { rating: Rating; label: string; color: string }[] = [
  { rating: 1, label: "Nochmal", color: colors.bad },
  { rating: 2, label: "Schwer", color: colors.warn },
  { rating: 3, label: "Gut", color: colors.good },
  { rating: 4, label: "Leicht", color: colors.accent },
];

const MATCH_TEXT: Record<AnswerCheck["match"], string> = {
  exact: "Richtig.",
  accent: "Fast: Achte auf Akzente und ñ.",
  typo: "Fast: ein Buchstabe stimmt nicht.",
  wrong: "Noch nicht. So heißt es richtig:",
};

interface Exercise {
  card: TrainerCard;
  context: ContextRow;
  cloze: ClozeParts;
  plan: ExercisePlan;
  shownAt: number;
}

export default function TrainerScreen() {
  useActiveTime("trainer");
  const db = useSQLiteContext();
  const router = useRouter();
  const scheduler = useMemo(() => new MemoryScheduler(), []);
  const { profile } = useProfile();
  const variant = profile?.variant ?? "es-ES";
  const speak = (text: string, rate: number) => {
    speakText(text, variant, { rate });
  };

  const [queue, setQueue] = useState<TrainerCard[] | null>(null);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [answer, setAnswer] = useState("");
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [reviewed, setReviewed] = useState({ total: 0, correct: 0 });
  const answeredAt = useRef(0);

  useEffect(() => {
    void loadCards(db, variant).then((cards) => setQueue(buildSessionQueue(cards, scheduler, new Date(), SESSION_LIMITS)));
  }, [db, scheduler, variant]);

  // Prepare the next exercise whenever the head of the queue changes.
  useEffect(() => {
    const card = queue?.[0];
    if (!card) {
      setExercise(null);
      return;
    }
    let active = true;
    void (async () => {
      const [contexts, history] = await Promise.all([loadContexts(db, card.chunkId), loadContextHistory(db, card.id)]);
      const context = pickContext(contexts, history);
      const cloze = context ? splitCloze(context.sentence, card.answer) : null;
      if (!active || !context || !cloze) return;
      const plan = planExercise(card.memory);
      setExercise({ card, context, cloze, plan, shownAt: Date.now() });
      setAnswer("");
      setCheck(null);
      if (plan.cardType === "dictation") {
        speakText(context.sentence, variant, { rate: 0.9 });
      }
    })();
    return () => {
      active = false;
    };
  }, [db, queue, variant]);

  const previews = useMemo(() => {
    if (!exercise || !check) return null;
    const now = new Date();
    return Object.fromEntries(
      RATINGS.map(({ rating }) => [rating, formatInterval(now, scheduler.review(exercise.card.memory, rating, now).due)]),
    ) as Record<Rating, string>;
  }, [exercise, check, scheduler]);

  if (queue === null) return null;

  if (!exercise) {
    return (
      <View style={styles.center}>
        <Text style={styles.doneTitle}>{reviewed.total === 0 ? "Gerade ist nichts fällig." : "Session fertig."}</Text>
        {reviewed.total > 0 && (
          <Text style={styles.muted}>
            {reviewed.total} Abrufe, davon {reviewed.correct} auf Anhieb richtig.
          </Text>
        )}
        <Pressable style={styles.primary} onPress={() => router.back()}>
          <Text style={styles.primaryText}>Zurück zu Heute</Text>
        </Pressable>
      </View>
    );
  }

  const { card, context, cloze, plan } = exercise;
  const hideSentence = plan.cardType === "dictation";

  const submit = () => {
    if (check || answer.trim() === "") return;
    answeredAt.current = Date.now();
    setCheck(checkTypedAnswer(card.answer, answer, answeredAt.current - exercise.shownAt));
    // Audio-first: always hear the complete, correct sentence right after answering.
    speak(exercise.context.sentence, 1);
  };

  const rate = async (rating: Rating) => {
    const now = new Date();
    const next = scheduler.review(card.memory, rating, now);
    await saveReview(db, {
      card,
      next,
      rating,
      reviewedAt: now,
      responseMs: answeredAt.current - exercise.shownAt,
      contextId: context.id,
      inputMode: "typed",
      userAnswer: answer,
    });
    setReviewed((r) => ({ total: r.total + 1, correct: r.correct + (check?.match === "exact" ? 1 : 0) }));
    setQueue((q) => {
      const rest = (q ?? []).slice(1);
      const again = next.due.getTime() - now.getTime() <= REQUEUE_WINDOW_MS;
      return again ? [...rest, { ...card, memory: next }] : rest;
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={styles.progress}>Noch {queue.length} · {instruction(plan)}</Text>

        <View style={styles.card}>
          {check ? (
            <Text style={styles.sentence}>
              {cloze.before}
              <Text style={[styles.gapFilled, { color: check.match === "exact" ? colors.good : colors.bad }]}>
                {cloze.gap}
              </Text>
              {cloze.after}
            </Text>
          ) : hideSentence ? (
            <Text style={styles.sentence}>… <Text style={styles.gap}>{"_".repeat(8)}</Text> …</Text>
          ) : (
            <Text style={styles.sentence}>
              {cloze.before}
              <Text style={styles.gap}>{"_".repeat(Math.max(4, cloze.gap.length))}</Text>
              {cloze.after}
            </Text>
          )}

          {(!hideSentence || check) && context.translationDe && (
            <Text style={styles.translation}>{context.translationDe}</Text>
          )}

          {(plan.audioHint || hideSentence || check) && (
            <View style={styles.row}>
              <SmallButton label="Anhören" onPress={() => speak(context.sentence, 1)} />
              <SmallButton label="Langsam" onPress={() => speak(context.sentence, 0.8)} />
            </View>
          )}
        </View>

        {!check ? (
          <>
            <TextInput
              value={answer}
              onChangeText={setAnswer}
              onSubmitEditing={submit}
              placeholder="Fehlende Wörter"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              returnKeyType="done"
              style={styles.input}
            />
            <Pressable style={[styles.primary, answer.trim() === "" && styles.disabled]} onPress={submit}>
              <Text style={styles.primaryText}>Prüfen</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.feedback}>
              <Text style={styles.feedbackText}>{MATCH_TEXT[check.match]}</Text>
              {check.match !== "exact" && (
                <Text style={styles.muted}>
                  Deine Antwort: {answer} · richtig: {cloze.gap}
                </Text>
              )}
              <Text style={styles.muted}>
                {card.answer} = {card.meaningDe}
              </Text>
            </View>
            {plan.cardType === "spoken_answer" && <SpeakCheck sentence={context.sentence} variant={variant} />}
            <View style={styles.ratings}>
              {RATINGS.map(({ rating, label, color }) => (
                <Pressable
                  key={rating}
                  onPress={() => void rate(rating)}
                  style={[
                    styles.rating,
                    { borderColor: color },
                    rating === check.suggestedRating && { backgroundColor: color },
                  ]}
                  accessibilityLabel={`${label}, wieder in ${previews?.[rating] ?? ""}`}
                >
                  <Text style={[styles.ratingLabel, rating === check.suggestedRating && styles.ratingSelected]}>
                    {label}
                  </Text>
                  <Text style={[styles.ratingInterval, rating === check.suggestedRating && styles.ratingSelected]}>
                    {previews?.[rating]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function instruction(plan: ExercisePlan): string {
  switch (plan.cardType) {
    case "dictation":
      return "Hör zu und schreib die fehlenden Wörter";
    case "spoken_answer":
      return "Sag den ganzen Satz laut, dann tippe die Lücke";
    default:
      return "Ergänze die Lücke";
  }
}

function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.small}>
      <Text style={styles.smallText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 20, gap: 14 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  progress: { color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 18, gap: 12, borderWidth: 1, borderColor: colors.border },
  sentence: { fontSize: 22, lineHeight: 32, color: colors.text },
  gap: { color: colors.accent, fontWeight: "600" },
  gapFilled: { fontWeight: "700" },
  translation: { color: colors.muted, fontSize: 15 },
  row: { flexDirection: "row", gap: 8 },
  small: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 },
  smallText: { color: colors.text, fontSize: 14 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
  },
  primary: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  feedback: { gap: 4 },
  feedbackText: { fontSize: 17, fontWeight: "600", color: colors.text },
  muted: { color: colors.muted, fontSize: 15 },
  ratings: { flexDirection: "row", gap: 8 },
  rating: { flex: 1, borderWidth: 1.5, borderRadius: 12, paddingVertical: 10, alignItems: "center", gap: 2 },
  ratingLabel: { fontSize: 15, fontWeight: "600", color: colors.text },
  ratingInterval: { fontSize: 12, color: colors.muted },
  ratingSelected: { color: "#fff" },
  doneTitle: { fontSize: 22, fontWeight: "600", color: colors.text },
});
