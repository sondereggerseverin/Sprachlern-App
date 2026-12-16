import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../src/lib/theme";

export default function FluencyHome() {
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.lead}>
        Hier kommt nichts Neues vor. Du arbeitest nur mit Sprache, die du schon kennst, und wirst damit schneller.
      </Text>
      <Pressable style={styles.card} onPress={() => router.push("/fluency/four-three-two")}>
        <Text style={styles.title}>4-3-2 erzählen</Text>
        <Text style={styles.body}>
          Dieselbe Geschichte dreimal: in 4, dann 3, dann 2 Minuten. Laut sprechen, nicht schreiben.
        </Text>
      </Pressable>
      <Pressable style={styles.card} onPress={() => router.push("/fluency/shadowing")}>
        <Text style={styles.title}>Shadowing</Text>
        <Text style={styles.body}>Sätze hören und gleichzeitig nachsprechen, in 0.8×, 1.0× und 1.15×. Danach selbst sprechen und prüfen lassen.</Text>
      </Pressable>
      <Pressable style={styles.card} onPress={() => router.push("/fluency/minimal-pairs")}>
        <Text style={styles.title}>Hörtraining: pero oder perro?</Text>
        <Text style={styles.body}>Laute unterscheiden, die im Deutschen fehlen. Mit wechselnden Stimmen.</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 18, gap: 6, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: "600", color: colors.strand.fluency },
  body: { fontSize: 15, color: colors.muted, lineHeight: 21 },
});
