import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { loadFamiliarSentences, type ContextRow } from "../../src/db/repo";
import { useProfile } from "../../src/lib/profile";
import { speak, stopSpeaking } from "../../src/lib/speech";
import { colors } from "../../src/lib/theme";
import { SpeakCheck } from "../../src/components/SpeakCheck";
import { useActiveTime } from "../../src/lib/useActiveTime";

/** Each sentence runs through these speeds, twice each, so the learner ends above native pace. */
const LADDER = [0.8, 0.8, 1, 1, 1.15, 1.15] as const;
/** Pause between passes. Shadowing means speaking along with the voice, so only a short breath. */
const GAP_MS = 900;

export default function Shadowing() {
  useActiveTime("fluency_lab");
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const [sentences, setSentences] = useState<ContextRow[] | null>(null);
  const [index, setIndex] = useState(0);
  const [pass, setPass] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<{ start: number; end: number } | null>(null);
  const cancelled = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadFamiliarSentences(db, profile?.variant ?? "es-ES").then(setSentences);
      return () => stop();
    }, [db, profile?.variant]),
  );

  useEffect(() => () => stop(), []);

  const sentence = sentences?.[index];

  function stop() {
    cancelled.current = true;
    if (pending.current) clearTimeout(pending.current);
    stopSpeaking();
    setPass(null);
    setHighlight(null);
  }

  const run = (step: number) => {
    const rate = LADDER[step];
    if (!sentence || rate === undefined || cancelled.current) {
      setPass(null);
      setHighlight(null);
      return;
    }
    setPass(step);
    speak(sentence.sentence, profile?.variant, {
      rate,
      onBoundary: (ev: unknown) => {
        const e = ev as { charIndex?: number; charLength?: number };
        if (typeof e.charIndex === "number") setHighlight({ start: e.charIndex, end: e.charIndex + (e.charLength ?? 0) });
      },
      onDone: () => {
        setHighlight(null);
        pending.current = setTimeout(() => run(step + 1), GAP_MS);
      },
    });
  };

  const start = () => {
    stop();
    cancelled.current = false;
    run(0);
  };

  if (sentences === null) return null;
  if (!sentence) {
    return (
      <View style={styles.center}>
        <Text style={styles.body}>
          Shadowing nutzt nur Sätze, die du im Trainer schon richtig abgerufen hast. Mach zuerst eine Trainer-Session.
        </Text>
      </View>
    );
  }

  const text = sentence.sentence;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.progress}>
        Satz {index + 1} / {sentences.length}
        {pass !== null ? ` · Durchgang ${pass + 1}/${LADDER.length} · ${LADDER[pass]}×` : ""}
      </Text>
      <View style={styles.card}>
        <Text style={styles.sentence}>
          {highlight ? (
            <>
              {text.slice(0, highlight.start)}
              <Text style={styles.current}>{text.slice(highlight.start, highlight.end)}</Text>
              {text.slice(highlight.end)}
            </>
          ) : (
            text
          )}
        </Text>
        {sentence.translationDe && <Text style={styles.translation}>{sentence.translationDe}</Text>}
      </View>
      <Text style={styles.body}>
        Sprich gleichzeitig mit der Stimme mit, nicht danach. Sechs Durchgänge: zweimal langsam, zweimal normal, zweimal
        schneller.
      </Text>
      <Pressable style={styles.primary} onPress={pass === null ? start : stop}>
        <Text style={styles.primaryText}>{pass === null ? "▶ Loop starten" : "■ Stopp"}</Text>
      </Pressable>
      {pass === null ? <SpeakCheck sentence={text} variant={profile?.variant ?? "es-ES"} /> : null}
      <View style={styles.row}>
        <Pressable
          style={styles.secondary}
          disabled={index === 0}
          onPress={() => {
            stop();
            setIndex(index - 1);
          }}
        >
          <Text style={styles.secondaryText}>Zurück</Text>
        </Pressable>
        <Pressable
          style={styles.secondary}
          disabled={index + 1 >= sentences.length}
          onPress={() => {
            stop();
            setIndex(index + 1);
          }}
        >
          <Text style={styles.secondaryText}>Nächster Satz</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  center: { flex: 1, padding: 24, justifyContent: "center" },
  progress: { color: colors.muted, fontVariant: ["tabular-nums"] },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 18, gap: 10, borderWidth: 1, borderColor: colors.border },
  sentence: { fontSize: 24, lineHeight: 34, color: colors.text },
  current: { backgroundColor: "#FCE7CF", color: colors.text },
  translation: { color: colors.muted, fontSize: 15 },
  body: { fontSize: 15, color: colors.muted, lineHeight: 21 },
  primary: { backgroundColor: colors.strand.fluency, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", gap: 10 },
  secondary: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  secondaryText: { color: colors.text, fontSize: 15 },
});
