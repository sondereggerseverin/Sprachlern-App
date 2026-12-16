import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { guidedDialogues, scenarios } from "@sprachlern/pack-es";
import { SpeakCheck } from "../../src/components/SpeakCheck";
import { useProfile } from "../../src/lib/profile";
import { speak, stopSpeaking } from "../../src/lib/speech";
import { colors } from "../../src/lib/theme";
import { useActiveTime } from "../../src/lib/useActiveTime";

/** Offline speaking dialogue: hear the partner, say your line, get word-level feedback. */
export default function GuidedDialogueScreen() {
  useActiveTime("studio");
  const { scenario: key } = useLocalSearchParams<{ scenario: string }>();
  const { profile } = useProfile();
  const variant = profile?.variant ?? "es-ES";
  const scenario = scenarios.find((s) => s.key === key);
  const dialogue = guidedDialogues.find((d) => d.scenarioKey === key);
  const [step, setStep] = useState(0);
  const [showModel, setShowModel] = useState(false);
  const [scores, setScores] = useState<number[]>([]);

  const turn = dialogue?.turns[step];
  const finished = dialogue !== undefined && step >= dialogue.turns.length;

  useEffect(() => {
    setShowModel(false);
    if (turn) speak(turn.partner, variant, { rate: 0.9 });
    else if (finished && dialogue) speak(dialogue.closing, variant, { rate: 0.9 });
  }, [step]);

  useEffect(() => () => stopSpeaking(), []);

  if (!scenario || !dialogue) {
    return (
      <View style={styles.page}>
        <Text style={styles.muted}>Für diese Situation gibt es noch keinen geführten Dialog.</Text>
      </View>
    );
  }

  if (finished) {
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.partner}>
          <Text style={styles.partnerText}>{dialogue.closing}</Text>
        </View>
        <Text style={styles.title}>Mission geschafft!</Text>
        <Text style={styles.muted}>
          {scores.length > 0
            ? `Im Schnitt wurden ${Math.round(avg * 100)} % deiner Wörter verstanden.`
            : "Du hast den Dialog durchgespielt."}{" "}
          Mach den Dialog morgen noch einmal: beim zweiten Mal geht es flüssiger.
        </Text>
        <Pressable
          style={styles.primary}
          onPress={() => {
            setScores([]);
            setStep(0);
          }}
        >
          <Text style={styles.primaryText}>Nochmal von vorn</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.muted}>
        {scenario.titleDe} · Schritt {step + 1} / {dialogue.turns.length}
      </Text>
      <Pressable style={styles.partner} onPress={() => turn && speak(turn.partner, variant, { rate: 0.9 })}>
        <Text style={styles.partnerText}>{turn!.partner}</Text>
        <Text style={styles.partnerDe}>{turn!.partnerDe} · 🔊 antippen zum Anhören</Text>
      </Pressable>

      <View style={styles.task}>
        <Text style={styles.taskLabel}>Deine Aufgabe</Text>
        <Text style={styles.taskText}>{turn!.taskDe}</Text>
        {showModel ? (
          <Text style={styles.model}>
            {turn!.answers.join("\n")}
          </Text>
        ) : (
          <Pressable onPress={() => setShowModel(true)}>
            <Text style={styles.link}>Tipp: Lösungsvorschlag zeigen</Text>
          </Pressable>
        )}
      </View>

      <SpeakCheck
        sentence={turn!.answers[0]!}
        alternatives={turn!.answers.slice(1)}
        variant={variant}
        onResult={(score) => {
          setShowModel(true);
          setScores((s) => [...s.slice(0, step), score]);
        }}
      />

      <Pressable style={styles.primary} onPress={() => setStep(step + 1)}>
        <Text style={styles.primaryText}>Weiter</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  title: { fontSize: 20, fontWeight: "600", color: colors.strand.output },
  partner: { backgroundColor: "#F1EAFB", borderRadius: 14, padding: 16, gap: 6, alignSelf: "flex-start", maxWidth: "90%" },
  partnerText: { fontSize: 20, color: colors.text, lineHeight: 28 },
  partnerDe: { fontSize: 13, color: colors.muted },
  task: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.border },
  taskLabel: { fontSize: 13, color: colors.muted, textTransform: "uppercase" },
  taskText: { fontSize: 17, color: colors.text, fontWeight: "600" },
  model: { fontSize: 16, color: colors.strand.output, lineHeight: 24 },
  link: { color: colors.accent, fontSize: 15 },
  primary: { backgroundColor: colors.strand.output, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
