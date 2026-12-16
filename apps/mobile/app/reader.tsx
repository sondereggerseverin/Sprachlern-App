import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { MemoryScheduler, computeCoverage, segmentWords, type TextToken } from "@sprachlern/core";
import { readerKnownLemmas, seedStories } from "@sprachlern/pack-es";
import type { GlossEntry } from "@sprachlern/schema";
import { mineSentence } from "../src/db/repo";
import { useProfile } from "../src/lib/profile";
import { speak, stopSpeaking } from "../src/lib/speech";
import { colors } from "../src/lib/theme";
import { useActiveTime } from "../src/lib/useActiveTime";

const SPEEDS = [0.8, 1, 1.15] as const;

interface Selection {
  sentenceIndex: number;
  surface: string;
  gloss: GlossEntry | undefined;
}

export default function ReaderScreen() {
  useActiveTime("reader");
  const db = useSQLiteContext();
  const scheduler = useMemo(() => new MemoryScheduler(), []);
  const { profile } = useProfile();
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [mined, setMined] = useState<Set<string>>(new Set());
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);
  const seedStory = seedStories[storyIndex] ?? seedStories[0]!;

  const known = useMemo(() => new Set(readerKnownLemmas), []);
  const coverage = useMemo(() => {
    const tokens: TextToken[] = seedStory.sentences.flatMap((s) =>
      segmentWords(s)
        .filter((seg) => seg.isWord)
        .map((seg) => {
          const g = seedStory.glossary[seg.text.toLocaleLowerCase()];
          return { surface: seg.text, lemmaId: g?.lemma ?? null, kind: g?.kind ?? "word" };
        }),
    );
    return computeCoverage(tokens, known);
  }, [known, seedStory]);

  const isUnknown = (surface: string) => {
    const g = seedStory.glossary[surface.toLocaleLowerCase()];
    return g?.kind === "word" && !known.has(g.lemma);
  };

  const playSentence = (index: number) => {
    const sentence = seedStory.sentences[index];
    if (!sentence) return;
    setSpeaking(index);
    speak(sentence, profile?.variant, {
      rate: speed,
      onDone: () => (index + 1 < seedStory.sentences.length ? playSentence(index + 1) : setSpeaking(null)),
      onStopped: () => setSpeaking(null),
    });
  };

  const mine = async () => {
    if (!selection) return;
    const sentence = seedStory.sentences[selection.sentenceIndex] ?? "";
    const key = `${seedStory.key}:${selection.sentenceIndex}:${selection.surface.toLocaleLowerCase()}`;
    await mineSentence(db, {
      answer: selection.surface.toLocaleLowerCase(),
      meaningDe: selection.gloss?.glossDe ?? "",
      sentence: sentence.replace(/^—/, ""),
      memory: scheduler.newMemoryState(new Date()),
    });
    setMined((m) => new Set(m).add(key));
  };

  const selectionKey = selection
    ? `${seedStory.key}:${selection.sentenceIndex}:${selection.surface.toLocaleLowerCase()}`
    : "";

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.page}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
          {seedStories.map((st, i) => (
            <Pressable
              key={st.key}
              onPress={() => {
                stopSpeaking();
                setSpeaking(null);
                setSelection(null);
                setStoryIndex(i);
              }}
              style={[styles.speed, i === storyIndex && styles.speedActive]}
            >
              <Text style={[styles.speedText, i === storyIndex && styles.speedTextActive]}>
                {st.title} · {st.cefr}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={styles.title}>{seedStory.title}</Text>
        <Text style={styles.meta}>
          {seedStory.cefr} · {Math.round(coverage.coverage * 1000) / 10} % bekannte Wörter · Wort antippen für die
          Bedeutung im Kontext
        </Text>

        <View style={styles.controls}>
          <Pressable
            style={styles.play}
            onPress={() => (speaking === null ? playSentence(0) : stopSpeaking())}
            accessibilityRole="button"
          >
            <Text style={styles.playText}>{speaking === null ? "▶ Anhören" : "■ Stopp"}</Text>
          </Pressable>
          {SPEEDS.map((s) => (
            <Pressable key={s} onPress={() => setSpeed(s)} style={[styles.speed, speed === s && styles.speedActive]}>
              <Text style={[styles.speedText, speed === s && styles.speedTextActive]}>{s}×</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.story}>
          {seedStory.sentences.map((sentence, si) => (
            <Text key={si} style={speaking === si && styles.speaking}>
              {segmentWords(sentence).map((seg, wi) =>
                seg.isWord ? (
                  <Text
                    key={wi}
                    onPress={() =>
                      setSelection({
                        sentenceIndex: si,
                        surface: seg.text,
                        gloss: seedStory.glossary[seg.text.toLocaleLowerCase()],
                      })
                    }
                    style={[
                      isUnknown(seg.text) && styles.unknown,
                      selection?.sentenceIndex === si &&
                        selection.surface === seg.text &&
                        styles.selected,
                    ]}
                  >
                    {seg.text}
                  </Text>
                ) : (
                  <Text key={wi}>{seg.text}</Text>
                ),
              )}
              {sentence.startsWith("—") || seedStory.sentences[si + 1]?.startsWith("—") ? "\n" : " "}
            </Text>
          ))}
        </Text>
      </ScrollView>

      {selection && (
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.word}>{selection.surface}</Text>
            {selection.gloss && selection.gloss.lemma.toLocaleLowerCase() !== selection.surface.toLocaleLowerCase() && (
              <Text style={styles.lemma}>von {selection.gloss.lemma}</Text>
            )}
            <Pressable onPress={() => setSelection(null)} hitSlop={12}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <Text style={styles.gloss}>{selection.gloss?.glossDe ?? "Keine Glosse vorhanden."}</Text>
          <Text style={styles.context}>{seedStory.sentences[selection.sentenceIndex]}</Text>
          <Pressable
            style={[styles.mine, mined.has(selectionKey) && styles.mined]}
            disabled={mined.has(selectionKey)}
            onPress={() => void mine()}
          >
            <Text style={styles.mineText}>
              {mined.has(selectionKey) ? "Im Trainer ✓" : "Satz in den Trainer übernehmen"}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stories: { gap: 8, paddingBottom: 4 },
  page: { padding: 20, gap: 12, paddingBottom: 240 },
  title: { fontSize: 26, fontWeight: "700", color: colors.text },
  meta: { color: colors.muted, fontSize: 14 },
  controls: { flexDirection: "row", gap: 8, alignItems: "center" },
  play: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  playText: { color: "#fff", fontWeight: "600" },
  speed: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  speedActive: { backgroundColor: colors.text, borderColor: colors.text },
  speedText: { color: colors.text, fontVariant: ["tabular-nums"] },
  speedTextActive: { color: "#fff" },
  story: { fontSize: 20, lineHeight: 32, color: colors.text },
  speaking: { backgroundColor: "#E8F0FD" },
  unknown: { textDecorationLine: "underline", textDecorationStyle: "dotted", textDecorationColor: colors.accent },
  selected: { backgroundColor: "#FFF1C7" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 20,
    gap: 8,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHeader: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  word: { fontSize: 22, fontWeight: "700", color: colors.text },
  lemma: { color: colors.muted, flex: 1 },
  close: { fontSize: 18, color: colors.muted, marginLeft: "auto" },
  gloss: { fontSize: 17, color: colors.text },
  context: { color: colors.muted, fontStyle: "italic" },
  mine: { backgroundColor: colors.good, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  mined: { opacity: 0.6 },
  mineText: { color: "#fff", fontWeight: "600" },
});
