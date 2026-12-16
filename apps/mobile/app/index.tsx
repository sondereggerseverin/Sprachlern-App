import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { MemoryScheduler, buildSessionQueue, planStrands } from "@sprachlern/core";
import { STRANDS, type Strand, type StrandMinutes } from "@sprachlern/schema";
import { loadCards, strandMinutesLast7Days, strandMinutesToday } from "../src/db/repo";
import { useProfile } from "../src/lib/profile";
import { STRAND_LABEL, colors } from "../src/lib/theme";
import { VoiceHint } from "../src/components/VoiceHint";

const STRAND_ACTION: Record<Strand, { route: "/reader" | "/trainer" | "/studio" | "/fluency"; hint: string }> = {
  input: { route: "/reader", hint: "Geschichte lesen und hören" },
  language_focus: { route: "/trainer", hint: "Chunks im Satz abrufen" },
  output: { route: "/studio", hint: "Alltagssituation im Gespräch meistern" },
  fluency: { route: "/fluency", hint: "Bekanntes schneller sprechen und hören" },
};

interface Overview {
  plan: StrandMinutes;
  done: StrandMinutes;
  dueNow: number;
  totalCards: number;
  matureCards: number;
}

export default function TodayScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { profile, loaded } = useProfile();
  const [overview, setOverview] = useState<Overview | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      let active = true;
      void (async () => {
        const [cards, last7Days, done] = await Promise.all([
          loadCards(db, profile.variant),
          strandMinutesLast7Days(db),
          strandMinutesToday(db),
        ]);
        const scheduler = new MemoryScheduler();
        const queue = buildSessionQueue(cards, scheduler, new Date(), { maxNew: 10, maxReviews: 40 });
        if (!active) return;
        setOverview({
          plan: planStrands({ dailyMinutes: profile.dailyMinutes, last7Days }),
          done,
          dueNow: queue.length,
          totalCards: cards.length,
          matureCards: cards.filter((c) => c.memory.stability >= 21).length,
        });
      })();
      return () => {
        active = false;
      };
    }, [db, profile]),
  );

  if (loaded && !profile) return <Redirect href="/onboarding" />;
  if (!overview || !profile) return null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.lead}>
        {profile.dailyMinutes} Minuten heute, verteilt auf die vier Strands. Was in den letzten 7 Tagen zu kurz kam, bekommt
        heute etwas mehr Zeit.
      </Text>

      <VoiceHint variant={profile.variant} />

      {STRANDS.map((strand) => {
        const planned = overview.plan[strand];
        const done = Math.min(overview.done[strand], planned);
        const action = STRAND_ACTION[strand];
        return (
          <Pressable
            key={strand}
            onPress={() => router.push(action.route)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <View style={styles.cardHeader}>
              <Text style={[styles.strand, { color: colors.strand[strand] }]}>{STRAND_LABEL[strand]}</Text>
              <Text style={styles.minutes}>
                {Math.round(done)} / {planned} Min.
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${planned === 0 ? 0 : (done / planned) * 100}%`, backgroundColor: colors.strand[strand] },
                ]}
              />
            </View>
            <Text style={styles.hint}>
              {strand === "language_focus" ? `${overview.dueNow} Karten fällig · ` : ""}
              {action.hint}
            </Text>
          </Pressable>
        );
      })}

      <View style={styles.stats}>
        <Stat label="Geschätztes Niveau" value={profile.cefr} />
        <Stat label="Wortfamilien (Schätzung)" value={`~${profile.wordFamilies}`} />
      </View>
      <View style={styles.stats}>
        <Stat label="Chunks im Training" value={String(overview.totalCards)} />
        <Stat label="Gefestigt (≥ 21 Tage)" value={String(overview.matureCards)} />
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21, marginBottom: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.8 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  strand: { fontSize: 18, fontWeight: "600" },
  minutes: { color: colors.muted, fontVariant: ["tabular-nums"] },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  hint: { color: colors.muted, fontSize: 14 },
  stats: { flexDirection: "row", gap: 12, marginTop: 8 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 24, fontWeight: "600", color: colors.text },
  statLabel: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
