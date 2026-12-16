import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { checkSpokenSentence, type SpeakingCheck } from "@sprachlern/core";
import { chooseVoice, speak, stopSpeaking } from "../lib/speech";
import { colors } from "../lib/theme";

type Phase = "idle" | "listening" | "done" | "error";

const ERRORS: Record<string, string> = {
  "not-allowed": "Ohne Mikrofon-Erlaubnis kann die App deine Aussprache nicht prüfen.",
  "no-speech": "Ich habe nichts gehört. Sprich etwas lauter und näher am Mikrofon.",
  "speech-timeout": "Ich habe nichts gehört. Sprich etwas lauter und näher am Mikrofon.",
  "language-not-supported": "Die Spracherkennung kann auf diesem Gerät kein Spanisch.",
  "service-not-allowed": "Auf diesem Gerät ist keine Spracherkennung verfügbar.",
  network: "Die Spracherkennung braucht gerade eine Internetverbindung.",
};

/**
 * "Say it yourself": records one attempt at the sentence, runs speech recognition
 * and marks every word that was understood. Recognition is not a phonetic score,
 * but in a known sentence a word that was not recognised was most likely unclear.
 */
export function SpeakCheck({
  sentence,
  variant,
  alternatives = [],
  onResult,
}: {
  sentence: string;
  variant: string;
  /** Other acceptable phrasings; the best-matching one is graded and shown. */
  alternatives?: string[];
  onResult?: (score: number) => void;
}) {
  const targets = [sentence, ...alternatives];
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState("");
  const [check, setCheck] = useState<SpeakingCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const best = useRef<SpeakingCheck | null>(null);
  const [target, setTarget] = useState(sentence);
  const active = useRef(false);

  useEffect(() => {
    setPhase("idle");
    setCheck(null);
    setHeard("");
    setTarget(sentence);
    best.current = null;
  }, [sentence]);

  useEffect(
    () => () => {
      if (active.current) ExpoSpeechRecognitionModule.abort();
    },
    [],
  );

  useSpeechRecognitionEvent("result", (ev) => {
    if (!active.current) return;
    // Pick the alternative that matches the target best: the recogniser often
    // ranks a plausible but different sentence first.
    for (const r of ev.results) {
      for (const t of targets) {
        const c = checkSpokenSentence(t, r.transcript);
        if (!best.current || c.score > best.current.score) {
          best.current = c;
          setHeard(r.transcript);
          setTarget(t);
        }
      }
    }
    if (ev.isFinal) setCheck(best.current);
  });
  useSpeechRecognitionEvent("error", (ev) => {
    if (!active.current || ev.error === "aborted") return;
    if (ev.error === "no-speech" && best.current) return;
    setError(ERRORS[ev.error] ?? `Spracherkennung fehlgeschlagen (${ev.error}).`);
    setPhase("error");
  });
  useSpeechRecognitionEvent("end", () => {
    if (!active.current) return;
    active.current = false;
    if (best.current) {
      setCheck(best.current);
      setPhase("done");
      onResult?.(best.current.score);
    } else setPhase((p) => (p === "error" ? p : "idle"));
  });

  const start = async () => {
    stopSpeaking();
    setError(null);
    setCheck(null);
    setHeard("");
    best.current = null;
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError(ERRORS["not-allowed"]!);
      setPhase("error");
      return;
    }
    const lang = (await chooseVoice(variant))?.voice.language ?? (variant === "es-419" ? "es-MX" : "es-ES");
    active.current = true;
    setPhase("listening");
    ExpoSpeechRecognitionModule.start({
      lang: lang.replace("_", "-"),
      interimResults: true,
      maxAlternatives: 5,
      continuous: false,
      addsPunctuation: false,
    });
  };

  const stop = () => ExpoSpeechRecognitionModule.stop();

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Selbst sprechen</Text>
      {phase === "listening" ? (
        <>
          <Text style={styles.muted}>Ich höre zu … sprich den Satz und tippe dann auf Fertig.</Text>
          {heard ? <Text style={styles.heard}>„{heard}“</Text> : null}
          <Pressable style={[styles.button, styles.recording]} onPress={stop}>
            <Text style={styles.buttonText}>■ Fertig</Text>
          </Pressable>
        </>
      ) : (
        <>
          {check ? (
            <>
              <Text style={styles.words}>
                {check.words.map((w, i) => (
                  <Text key={i} style={w.result === "ok" ? styles.ok : w.result === "close" ? styles.close : styles.missed}>
                    {w.surface}
                    {i + 1 < check.words.length ? " " : ""}
                  </Text>
                ))}
              </Text>
              <Text style={styles.muted}>
                {verdict(check.score)} Erkannt: „{heard}“
              </Text>
            </>
          ) : (
            <Text style={styles.muted}>
              Sprich den Satz nach. Grün = verstanden, orange = fast, rot = nicht verstanden.
            </Text>
          )}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.row}>
            <Pressable style={styles.button} onPress={() => void start()}>
              <Text style={styles.buttonText}>🎤 {check ? "Nochmal" : "Aufnehmen"}</Text>
            </Pressable>
            {check && check.score < 1 ? (
              <Pressable style={[styles.button, styles.secondary]} onPress={() => speak(target, variant, { rate: 0.8 })}>
                <Text style={[styles.buttonText, styles.secondaryText]}>Langsam anhören</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

function verdict(score: number): string {
  if (score >= 0.99) return "Perfekt, alles verstanden!";
  if (score >= 0.8) return "Sehr gut, fast alles verstanden.";
  if (score >= 0.5) return "Gut. Übe die roten Wörter noch einmal langsam.";
  return "Noch unklar. Hör den Satz langsam an und versuch es nochmal.";
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 17, fontWeight: "600", color: colors.text },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  heard: { color: colors.text, fontSize: 16, fontStyle: "italic" },
  words: { fontSize: 22, lineHeight: 32 },
  ok: { color: colors.good, fontWeight: "600" },
  close: { color: colors.warn, fontWeight: "600" },
  missed: { color: colors.bad, fontWeight: "600", textDecorationLine: "underline" },
  error: { color: colors.bad, fontSize: 14 },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  button: { backgroundColor: colors.strand.fluency, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  recording: { backgroundColor: colors.bad, alignSelf: "flex-start" },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  secondary: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.strand.fluency },
  secondaryText: { color: colors.strand.fluency },
});
