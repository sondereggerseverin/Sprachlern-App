import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { guidedDialogues, scenarios } from "@sprachlern/pack-es";
import { studioConfigured } from "../../src/lib/studio";
import { colors } from "../../src/lib/theme";

export default function StudioHome() {
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.lead}>
        Jede Situation hat eine Mission. Dein Gegenüber korrigiert dich nicht direkt, sondern sagt Sätze richtig zurück.
        Die genaue Rückmeldung bekommst du am Ende.
      </Text>
      {!studioConfigured && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Freie Gespräche mit der KI sind noch nicht freigeschaltet. Bis dahin übst du mit geführten Dialogen: Du
            hörst dein Gegenüber, sprichst deine Antwort und bekommst sofort Rückmeldung.
          </Text>
        </View>
      )}
      {(studioConfigured ? scenarios : scenarios.filter((s) => guidedDialogues.some((d) => d.scenarioKey === s.key))).map((s) => (
        <Pressable
          key={s.key}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() =>
            router.push(
              studioConfigured
                ? { pathname: "/studio/[scenario]", params: { scenario: s.key } }
                : { pathname: "/studio/guided", params: { scenario: s.key } },
            )
          }
        >
          <View style={styles.row}>
            <Text style={styles.title}>{s.titleDe}</Text>
            <Text style={styles.level}>{s.cefr}</Text>
          </View>
          <Text style={styles.body}>{s.missionDe}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  notice: { backgroundColor: "#FFF4DC", borderRadius: 12, padding: 14 },
  noticeText: { color: colors.text, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.8 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  title: { fontSize: 17, fontWeight: "600", color: colors.strand.output },
  level: { fontSize: 13, color: colors.muted },
  body: { fontSize: 15, color: colors.muted, lineHeight: 21 },
});
