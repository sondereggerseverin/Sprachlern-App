import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import type { VoiceChoice } from "@sprachlern/core";
import { esManifest } from "@sprachlern/pack-es";
import { loadSettings, saveSetting } from "../src/db/repo";
import { useProfile } from "../src/lib/profile";
import {
  configureSpeech,
  listVoices,
  openVoiceInstaller,
  refreshVoices,
  speak,
  speechRateFactor,
  chooseVoice,
} from "../src/lib/speech";
import { colors } from "../src/lib/theme";

const MINUTES = [10, 15, 20, 30, 45];
const RATES: { value: number; label: string }[] = [
  { value: 0.8, label: "Langsam" },
  { value: 0.9, label: "Ruhig" },
  { value: 1, label: "Normal" },
  { value: 1.1, label: "Schnell" },
];
const SAMPLE = "Hola, ¿qué tal? Me llamo Lucía y vivo en el centro de la ciudad.";

/** Readable name for an engine voice id like "es-es-x-eea-local" or "com.apple.voice.enhanced.es-ES.Monica". */
function voiceLabel(c: VoiceChoice, index: number): string {
  const region = c.voice.language.replace("_", "-").split("-")[1]?.toUpperCase() ?? "";
  const regionName: Record<string, string> = { ES: "Spanien", MX: "Mexiko", US: "USA", AR: "Argentinien", CO: "Kolumbien", "419": "Lateinamerika" };
  const appleName = /\.([A-Z][a-zé]+)$/.exec(c.voice.identifier)?.[1];
  const quality = c.voice.quality === "Enhanced" ? " · hohe Qualität" : "";
  const offline = /network/i.test(c.voice.identifier) ? " · braucht Internet" : "";
  return `${appleName ?? `Stimme ${index + 1}`} (${regionName[region] ?? region})${quality}${offline}`;
}

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { profile, update } = useProfile();
  const variant = profile?.variant ?? esManifest.defaultVariant;
  const [voices, setVoices] = useState<VoiceChoice[] | null>(null);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [rate, setRate] = useState(speechRateFactor());

  const reloadVoices = useCallback(() => {
    refreshVoices();
    void Promise.all([listVoices(variant), chooseVoice(variant)]).then(([list, chosen]) => {
      setVoices(list);
      setVoiceId(chosen?.voice.identifier ?? null);
    });
  }, [variant]);

  useEffect(reloadVoices, [reloadVoices]);
  // Coming back from the system TTS settings: new voices may be installed.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && reloadVoices());
    return () => sub.remove();
  }, [reloadVoices]);

  const persist = async (key: string, value: string | null) => {
    await saveSetting(db, key, value);
    configureSpeech(await loadSettings(db));
  };

  if (!profile) return null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Section title="Spanisch-Variante" hint="Bestimmt Aussprache, Wortschatz (z. B. móvil / celular) und vosotros / ustedes.">
        <Options
          options={esManifest.variants.map((v) => ({ value: v.id, label: v.label }))}
          selected={variant}
          onSelect={(v) => void update({ ...profile, variant: v })}
        />
      </Section>

      <Section title="Lernzeit pro Tag" hint="Die Zeit wird auf die vier Strands verteilt.">
        <Options
          options={MINUTES.map((m) => ({ value: String(m), label: `${m} Min.` }))}
          selected={String(profile.dailyMinutes)}
          onSelect={(m) => void update({ ...profile, dailyMinutes: Number(m) })}
        />
      </Section>

      <Section title="Sprechtempo" hint="Gilt für alle vorgelesenen Sätze. Die Tempo-Stufen im Shadowing bleiben relativ dazu erhalten.">
        <Options
          options={RATES.map((r) => ({ value: String(r.value), label: r.label }))}
          selected={String(rate)}
          onSelect={(r) => {
            setRate(Number(r));
            void persist("speech.rate", r).then(() => speak(SAMPLE, variant));
          }}
        />
      </Section>

      <Section
        title="Stimme"
        hint="Tippe auf eine Stimme, um sie zu hören und auszuwählen. Stimmen mit hoher Qualität klingen am natürlichsten."
      >
        {voices === null ? (
          <Text style={styles.muted}>Stimmen werden geladen …</Text>
        ) : voices.length === 0 ? (
          <Text style={styles.muted}>Keine spanische Stimme installiert.</Text>
        ) : (
          voices.map((c, i) => {
            const active = c.voice.identifier === voiceId;
            return (
              <Pressable
                key={c.voice.identifier}
                onPress={() => {
                  setVoiceId(c.voice.identifier);
                  void persist(`speech.voice.${variant}`, c.voice.identifier).then(() => speak(SAMPLE, variant));
                }}
                style={[styles.voice, active && styles.voiceActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.voiceText, active && styles.voiceTextActive]}>
                  {active ? "● " : "○ "}
                  {voiceLabel(c, i)}
                  {i === 0 ? " · empfohlen" : ""}
                </Text>
              </Pressable>
            );
          })
        )}
        <View style={styles.row}>
          <Pressable onPress={() => speak(SAMPLE, variant)} style={styles.button}>
            <Text style={styles.buttonText}>Probe hören</Text>
          </Pressable>
          <Pressable onPress={() => void openVoiceInstaller()} style={[styles.button, styles.secondary]}>
            <Text style={[styles.buttonText, styles.secondaryText]}>Weitere Stimmen laden</Text>
          </Pressable>
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.muted}>{hint}</Text>
      {children}
    </View>
  );
}

function Options({
  options,
  selected,
  onSelect,
}: {
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = o.value === selected;
        return (
          <Pressable
            key={o.value}
            onPress={() => onSelect(o.value)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16 },
  section: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: "600", color: colors.text },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 15 },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  voice: { borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 12 },
  voiceActive: { borderColor: colors.accent, backgroundColor: "#EEF3FC" },
  voiceText: { color: colors.text, fontSize: 15 },
  voiceTextActive: { fontWeight: "600" },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 },
  button: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { color: "#fff", fontWeight: "600" },
  secondary: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.accent },
  secondaryText: { color: colors.accent },
});
