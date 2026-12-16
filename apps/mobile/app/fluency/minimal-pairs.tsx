import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { VoiceChoice } from "@sprachlern/core";
import { CONTRAST_LABEL, minimalPairs, type MinimalPair } from "@sprachlern/pack-es";
import { useProfile } from "../../src/lib/profile";
import { listVoices, speak, stopSpeaking } from "../../src/lib/speech";
import { colors } from "../../src/lib/theme";
import { useActiveTime } from "../../src/lib/useActiveTime";

interface Round {
  pair: MinimalPair;
  target: "a" | "b";
  voice: VoiceChoice | null;
  /** Button order, shuffled so the answer is not always on the same side. */
  order: ("a" | "b")[];
}

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;

export default function MinimalPairs() {
  useActiveTime("minimal_pairs");
  const { profile } = useProfile();
  const variant = profile?.variant ?? "es-ES";
  const pairs = useMemo(
    () => minimalPairs.filter((p) => p.variants.length === 0 || p.variants.includes(variant)),
    [variant],
  );
  const [voices, setVoices] = useState<VoiceChoice[]>([]);
  const [round, setRound] = useState<Round | null>(null);
  const [answer, setAnswer] = useState<"a" | "b" | null>(null);
  const [stats, setStats] = useState<Record<string, { right: number; total: number }>>({});

  useEffect(() => {
    void listVoices(variant).then((all) => {
      const exact = all.filter((v) => v.exactLocale);
      setVoices(exact.length > 0 ? exact : all.slice(0, 1));
    });
    return () => stopSpeaking();
  }, [variant]);

  const play = (r: Round, side: "a" | "b", rate = 0.85) =>
    speak(r.pair[side][0], variant, { rate, ...(r.voice ? { voice: r.voice.voice } : {}) });

  const next = () => {
    const r: Round = {
      pair: pick(pairs),
      target: Math.random() < 0.5 ? "a" : "b",
      voice: voices.length > 0 ? pick(voices) : null,
      order: Math.random() < 0.5 ? ["a", "b"] : ["b", "a"],
    };
    setRound(r);
    setAnswer(null);
    play(r, r.target);
  };

  const choose = (side: "a" | "b") => {
    if (!round || answer) return;
    setAnswer(side);
    const c = round.pair.contrast;
    setStats((s) => ({
      ...s,
      [c]: { right: (s[c]?.right ?? 0) + (side === round.target ? 1 : 0), total: (s[c]?.total ?? 0) + 1 },
    }));
  };

  const contrasts = [...new Set(pairs.map((p) => p.contrast))];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.lead}>
        Du hörst ein Wort, mal von dieser, mal von jener Stimme. Wähle, welches es war. So lernt dein Ohr Laute zu
        unterscheiden, die es im Deutschen nicht gibt.
        {variant === "es-419" ? " In Lateinamerika klingen z und s gleich, darum übst du hier nur r und rr." : ""}
      </Text>

      <View style={styles.statsRow}>
        {contrasts.map((c) => {
          const s = stats[c];
          return (
            <View key={c} style={styles.stat}>
              <Text style={styles.statValue}>{s ? `${Math.round((s.right / s.total) * 100)} %` : "–"}</Text>
              <Text style={styles.statLabel}>
                {CONTRAST_LABEL[c].title}
                {s ? ` · ${s.right}/${s.total}` : ""}
              </Text>
            </View>
          );
        })}
      </View>

      {!round ? (
        <Pressable style={styles.primary} onPress={next}>
          <Text style={styles.primaryText}>▶ Start</Text>
        </Pressable>
      ) : (
        <>
          <Pressable style={styles.replay} onPress={() => play(round, round.target)}>
            <Text style={styles.replayText}>🔊 Nochmal hören</Text>
          </Pressable>
          <View style={styles.choices}>
            {round.order.map((side) => {
              const [word, gloss] = round.pair[side];
              const isTarget = side === round.target;
              const state = !answer ? null : isTarget ? "right" : side === answer ? "wrong" : null;
              return (
                <Pressable
                  key={side}
                  onPress={() => (answer ? play(round, side) : choose(side))}
                  style={[styles.choice, state === "right" && styles.right, state === "wrong" && styles.wrong]}
                  accessibilityRole="button"
                >
                  <Text style={styles.word}>{word}</Text>
                  <Text style={styles.gloss}>{gloss}</Text>
                  {answer ? <Text style={styles.gloss}>🔊 antippen zum Anhören</Text> : null}
                </Pressable>
              );
            })}
          </View>
          {answer ? (
            <>
              <Text style={[styles.feedback, { color: answer === round.target ? colors.good : colors.bad }]}>
                {answer === round.target ? "Richtig!" : `Es war „${round.pair[round.target][0]}“.`}{" "}
                {round.pair.contrast === "r-ɾ"
                  ? "Das rr ist ein mehrfach gerolltes r, das einfache r nur ein kurzer Zungenschlag."
                  : "z und c vor e/i werden in Spanien wie das englische th in „think“ gesprochen."}
              </Text>
              <Pressable style={styles.primary} onPress={next}>
                <Text style={styles.primaryText}>Weiter</Text>
              </Pressable>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  statsRow: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 20, fontWeight: "600", color: colors.text },
  statLabel: { color: colors.muted, fontSize: 13 },
  primary: { backgroundColor: colors.strand.fluency, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  replay: { alignSelf: "center", paddingVertical: 8, paddingHorizontal: 16 },
  replayText: { color: colors.strand.fluency, fontSize: 16, fontWeight: "600" },
  choices: { flexDirection: "row", gap: 12 },
  choice: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 22,
    alignItems: "center",
    gap: 4,
    borderWidth: 2,
    borderColor: colors.border,
  },
  right: { borderColor: colors.good, backgroundColor: "#EAF6EF" },
  wrong: { borderColor: colors.bad, backgroundColor: "#FBEDEC" },
  word: { fontSize: 26, fontWeight: "600", color: colors.text },
  gloss: { color: colors.muted, fontSize: 14 },
  feedback: { fontSize: 15, lineHeight: 21 },
});
