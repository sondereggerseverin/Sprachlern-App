import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { scorePlacement, type PlacementAnswer, type PlacementResult } from "@sprachlern/core";
import { esManifest, listeningItems, placementItems } from "@sprachlern/pack-es";
import { speechLanguage, useProfile } from "../src/lib/profile";
import { colors } from "../src/lib/theme";

type Step = "welcome" | "variant" | "minutes" | "vocab" | "listening" | "result";
const MINUTE_OPTIONS = [10, 20, 30] as const;

/** Spreads bands and pseudo-words evenly instead of presenting them in blocks. */
function interleave<T>(items: readonly T[]): T[] {
  const n = items.length;
  const step = 7; // coprime with the 48 items, so every index is visited once
  return Array.from({ length: n }, (_, i) => items[(i * step) % n] as T);
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { update } = useProfile();
  const [step, setStep] = useState<Step>("welcome");
  const [variant, setVariant] = useState(esManifest.defaultVariant);
  const [minutes, setMinutes] = useState<number>(20);
  const items = useMemo(() => interleave(placementItems), []);
  const [vocabAnswers, setVocabAnswers] = useState<PlacementAnswer[]>([]);
  const [listeningIndex, setListeningIndex] = useState(0);
  const [listeningCorrect, setListeningCorrect] = useState<boolean[]>([]);
  const [result, setResult] = useState<PlacementResult | null>(null);

  const answerVocab = (saidKnown: boolean) => {
    const item = items[vocabAnswers.length];
    if (!item) return;
    const next = [...vocabAnswers, { band: item.band, saidKnown }];
    setVocabAnswers(next);
    if (next.length === items.length) {
      setResult(scorePlacement(next));
      setStep("listening");
    }
  };

  const listeningItem = listeningItems[listeningIndex];
  const play = (rate: number) => {
    if (!listeningItem) return;
    Speech.stop();
    Speech.speak(listeningItem.sentence, { language: speechLanguage(variant), rate });
  };

  const answerListening = (choice: number) => {
    if (!listeningItem) return;
    const next = [...listeningCorrect, choice === listeningItem.correct];
    setListeningCorrect(next);
    if (listeningIndex + 1 < listeningItems.length) setListeningIndex(listeningIndex + 1);
    else setStep("result");
  };

  // Highest level reached without a miss on the way up.
  const firstMiss = listeningCorrect.indexOf(false);
  const passed = firstMiss === -1 ? listeningCorrect.length : firstMiss;
  const listeningLevel = passed === 0 ? "unter A1" : (listeningItems[passed - 1]?.cefr ?? "A1");

  const finish = async () => {
    if (!result) return;
    await update({
      variant,
      dailyMinutes: minutes,
      cefr: result.cefr,
      wordFamilies: result.estimatedWordFamilies,
      listeningLevel,
    });
    router.replace("/");
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      {step === "welcome" && (
        <>
          <Text style={styles.h1}>Spanisch lernen, wie das Gehirn lernt</Text>
          <Text style={styles.p}>
            Du liest und hörst Texte, die du fast ganz verstehst, trainierst ganze Wendungen statt einzelner Vokabeln und
            sprichst in echten Situationen. Fehler gehören dazu: Hier gibt es keine Leben, die du verlieren kannst.
          </Text>
          <Text style={styles.p}>Zuerst ein kurzer Test, damit die App weiß, wo du stehst. Dauer: etwa 5 Minuten.</Text>
          <Primary label="Los geht's" onPress={() => setStep("variant")} />
        </>
      )}

      {step === "variant" && (
        <>
          <Text style={styles.h1}>Welches Spanisch?</Text>
          <Text style={styles.p}>Bestimmt Aussprache, Wortschatz (piso oder departamento) und ob du vosotros lernst.</Text>
          {esManifest.variants.map((v) => (
            <Choice
              key={v.id}
              label={v.label}
              detail={v.pronouns.vosotros ? "mit vosotros, Aussprache θ (z wie engl. th)" : "ustedes statt vosotros, Seseo"}
              selected={variant === v.id}
              onPress={() => setVariant(v.id)}
            />
          ))}
          <Primary label="Weiter" onPress={() => setStep("minutes")} />
        </>
      )}

      {step === "minutes" && (
        <>
          <Text style={styles.h1}>Wie viel Zeit pro Tag?</Text>
          <Text style={styles.p}>Die Zeit wird auf Lesen/Hören, Sprechen, gezieltes Üben und Flüssigkeit verteilt.</Text>
          {MINUTE_OPTIONS.map((m) => (
            <Choice key={m} label={`${m} Minuten`} selected={minutes === m} onPress={() => setMinutes(m)} />
          ))}
          <Primary label="Zum Einstufungstest" onPress={() => setStep("vocab")} />
        </>
      )}

      {step === "vocab" && items[vocabAnswers.length] && (
        <>
          <Text style={styles.progress}>
            Wortschatz {vocabAnswers.length + 1} / {items.length}
          </Text>
          <Text style={styles.p}>
            Kennst du dieses Wort? Antworte ehrlich: Einige Wörter gibt es gar nicht, sie zeigen, ob geraten wird.
          </Text>
          <View style={styles.wordCard}>
            <Text style={styles.word}>{items[vocabAnswers.length]?.word}</Text>
          </View>
          <View style={styles.row}>
            <Pressable style={[styles.yesNo, styles.no]} onPress={() => answerVocab(false)}>
              <Text style={styles.yesNoText}>Kenne ich nicht</Text>
            </Pressable>
            <Pressable style={[styles.yesNo, styles.yes]} onPress={() => answerVocab(true)}>
              <Text style={styles.yesNoText}>Kenne ich</Text>
            </Pressable>
          </View>
        </>
      )}

      {step === "listening" && listeningItem && (
        <>
          <Text style={styles.progress}>
            Hörverstehen {listeningIndex + 1} / {listeningItems.length}
          </Text>
          <Text style={styles.p}>Hör dir den Satz an und wähle, was gemeint ist. Du kannst ihn beliebig oft abspielen.</Text>
          <View style={styles.row}>
            <Primary label="▶ Anhören" onPress={() => play(1)} />
            <Primary label="Langsam" onPress={() => play(0.8)} />
          </View>
          {listeningItem.options.map((option, i) => (
            <Choice key={option} label={option} selected={false} onPress={() => answerListening(i)} />
          ))}
          <Pressable onPress={() => answerListening(-1)}>
            <Text style={styles.link}>Verstehe ich nicht</Text>
          </Pressable>
        </>
      )}

      {step === "result" && result && (
        <>
          <Text style={styles.h1}>Dein Startpunkt</Text>
          <View style={styles.resultRow}>
            <Metric value={result.cefr} label="geschätztes Niveau" />
            <Metric value={`~${result.estimatedWordFamilies}`} label="Wortfamilien" />
            <Metric value={listeningLevel} label="Hörverstehen" />
          </View>
          <Text style={styles.p}>
            {result.knownBands.length > 0
              ? `Die ${result.knownBands.at(-1)?.to} häufigsten Wörter gelten als bekannt und tauchen nicht als neue Karten auf.`
              : "Du startest bei den häufigsten Wendungen des Alltags."}{" "}
            Die Schätzung wird mit jeder Lektion genauer.
          </Text>
          {result.falseAlarmRate > 0.25 && (
            <Text style={styles.note}>
              Du hast einige erfundene Wörter als bekannt markiert. Die Schätzung ist deshalb vorsichtiger.
            </Text>
          )}
          <Primary label="Zum Tagesplan" onPress={() => void finish()} />
        </>
      )}
    </ScrollView>
  );
}

function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.primary} onPress={onPress} accessibilityRole="button">
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

function Choice(props: { label: string; detail?: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.choice, props.selected && styles.choiceSelected]} onPress={props.onPress}>
      <Text style={styles.choiceLabel}>{props.label}</Text>
      {props.detail && <Text style={styles.choiceDetail}>{props.detail}</Text>}
    </Pressable>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 72, gap: 16 },
  h1: { fontSize: 28, fontWeight: "700", color: colors.text },
  p: { fontSize: 16, lineHeight: 23, color: colors.muted },
  note: { fontSize: 15, color: colors.warn },
  progress: { color: colors.muted, fontVariant: ["tabular-nums"] },
  primary: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 20, alignItems: "center", flexGrow: 1 },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  choice: { backgroundColor: colors.card, borderRadius: 12, padding: 16, borderWidth: 1.5, borderColor: colors.border, gap: 4 },
  choiceSelected: { borderColor: colors.accent },
  choiceLabel: { fontSize: 17, color: colors.text, fontWeight: "500" },
  choiceDetail: { fontSize: 14, color: colors.muted },
  wordCard: { backgroundColor: colors.card, borderRadius: 16, paddingVertical: 48, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  word: { fontSize: 32, fontWeight: "600", color: colors.text },
  row: { flexDirection: "row", gap: 12 },
  yesNo: { flex: 1, borderRadius: 12, paddingVertical: 16, alignItems: "center" },
  yes: { backgroundColor: colors.good },
  no: { backgroundColor: colors.muted },
  yesNoText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { color: colors.accent, textAlign: "center", padding: 8 },
  resultRow: { flexDirection: "row", gap: 10 },
  metric: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border },
  metricValue: { fontSize: 22, fontWeight: "700", color: colors.text },
  metricLabel: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
