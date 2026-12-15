import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { fluencyTopics, seedChunks, type FluencyTopic } from "@sprachlern/pack-es";
import { loadChunkProgress } from "../../src/db/repo";
import { colors } from "../../src/lib/theme";
import { useActiveTime } from "../../src/lib/useActiveTime";

const ROUNDS = [240, 180, 120] as const;

type Phase = { kind: "pick" } | { kind: "ready"; round: number } | { kind: "talking"; round: number } | { kind: "done" };

export default function FourThreeTwo() {
  useActiveTime("fluency_lab");
  const db = useSQLiteContext();
  const router = useRouter();
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [topic, setTopic] = useState<FluencyTopic | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "pick" });
  const [remaining, setRemaining] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadChunkProgress(db).then((rows) => {
        const recalled = new Set(rows.filter((r) => r.reps > 0 && r.seedKey).map((r) => r.seedKey as string));
        setUnlocked(new Set(fluencyTopics.filter((t) => t.chunkKeys.every((k) => recalled.has(k))).map((t) => t.key)));
      });
    }, [db]),
  );

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const start = (round: number) => {
    const seconds = ROUNDS[round] ?? 0;
    setRemaining(seconds);
    setPhase({ kind: "talking", round });
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setRemaining((r) => {
        if (r > 1) return r - 1;
        if (timer.current) clearInterval(timer.current);
        setPhase(round + 1 < ROUNDS.length ? { kind: "ready", round: round + 1 } : { kind: "done" });
        return 0;
      });
    }, 1000);
  };

  const stopEarly = (round: number) => {
    if (timer.current) clearInterval(timer.current);
    setPhase(round + 1 < ROUNDS.length ? { kind: "ready", round: round + 1 } : { kind: "done" });
  };

  if (phase.kind === "pick" || !topic) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.lead}>
          Wähle ein Thema. Freigeschaltet sind Themen, deren Wendungen du im Trainer schon abgerufen hast.
        </Text>
        {fluencyTopics.map((t) => {
          const open = unlocked.has(t.key);
          return (
            <Pressable
              key={t.key}
              disabled={!open}
              onPress={() => {
                setTopic(t);
                setPhase({ kind: "ready", round: 0 });
              }}
              style={[styles.card, !open && styles.locked]}
            >
              <Text style={styles.title}>{t.titleDe}</Text>
              <Text style={styles.body}>{t.prompt}</Text>
              {!open && <Text style={styles.hint}>Erst im Trainer üben: {chunkAnswers(t).join(", ")}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={styles.center}>
      <Text style={styles.prompt}>{topic.prompt}</Text>
      <Text style={styles.support}>Hilfreich: {chunkAnswers(topic).join(" · ")}</Text>

      {phase.kind === "ready" && (
        <>
          <Text style={styles.roundLabel}>
            Runde {phase.round + 1} von 3 · {(ROUNDS[phase.round] ?? 0) / 60} Minuten
          </Text>
          <Text style={styles.body}>
            {phase.round === 0
              ? "Erzähle laut. Suche nicht nach perfekten Sätzen, bleib im Fluss."
              : "Dieselbe Geschichte noch einmal, mit weniger Zeit. Sag alles Wichtige, nur schneller."}
          </Text>
          <Pressable style={styles.primary} onPress={() => start(phase.round)}>
            <Text style={styles.primaryText}>Start</Text>
          </Pressable>
        </>
      )}

      {phase.kind === "talking" && (
        <>
          <Text style={styles.clock}>
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
          </Text>
          <Pressable style={styles.secondary} onPress={() => stopEarly(phase.round)}>
            <Text style={styles.secondaryText}>Fertig erzählt</Text>
          </Pressable>
        </>
      )}

      {phase.kind === "done" && (
        <>
          <Text style={styles.roundLabel}>Geschafft: 9 Minuten freies Sprechen.</Text>
          <Text style={styles.body}>
            In der letzten Runde klingt meist alles am flüssigsten. Genau das trainiert die Übung.
          </Text>
          <Pressable style={styles.primary} onPress={() => router.back()}>
            <Text style={styles.primaryText}>Zurück</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function chunkAnswers(topic: FluencyTopic): string[] {
  return topic.chunkKeys.map((k) => seedChunks.find((c) => c.key === k)?.answer ?? k);
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  center: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.border },
  locked: { opacity: 0.55 },
  title: { fontSize: 17, fontWeight: "600", color: colors.text },
  body: { fontSize: 15, color: colors.muted, lineHeight: 21 },
  hint: { fontSize: 13, color: colors.warn },
  prompt: { fontSize: 22, lineHeight: 30, color: colors.text, fontWeight: "500" },
  support: { fontSize: 14, color: colors.muted },
  roundLabel: { fontSize: 18, fontWeight: "600", color: colors.text },
  clock: { fontSize: 72, fontWeight: "200", textAlign: "center", color: colors.strand.fluency, fontVariant: ["tabular-nums"] },
  primary: { backgroundColor: colors.strand.fluency, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondary: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  secondaryText: { color: colors.text, fontSize: 15 },
});
