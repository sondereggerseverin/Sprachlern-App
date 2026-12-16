import { Pressable, StyleSheet, Text, View } from "react-native";
import { openVoiceInstaller, useVoiceStatus } from "../lib/speech";
import { colors } from "../lib/theme";

/** Shown only when the device lacks a fitting Spanish voice; otherwise renders nothing. */
export function VoiceHint({ variant }: { variant: string }) {
  const status = useVoiceStatus(variant);
  if (status === "ok" || status === "checking") return null;
  const text =
    status === "missing"
      ? "Auf diesem Gerät ist keine spanische Stimme installiert, deshalb klingt die Aussprache falsch."
      : variant === "es-419"
        ? "Es ist nur eine Stimme aus Spanien installiert. Für lateinamerikanische Aussprache lade eine Stimme für Mexiko oder USA (Spanisch) herunter."
        : "Es ist nur eine lateinamerikanische spanische Stimme installiert. Für die Aussprache aus Spanien lade „Spanisch (Spanien)“ herunter.";
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{text}</Text>
      <Pressable onPress={() => void openVoiceInstaller()} style={styles.button}>
        <Text style={styles.buttonText}>Spanische Stimme laden</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#FFF6E5", borderColor: colors.warn, borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  text: { color: colors.text, fontSize: 15, lineHeight: 21 },
  button: { alignSelf: "flex-start", backgroundColor: colors.warn, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
