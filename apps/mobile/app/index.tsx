import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { MemoryScheduler, buildSessionQueue, planStrands } from "@sprachlern/core";
import { STRANDS, type Strand, type StrandMinutes } from "@sprachlern/schema";
import { loadCards, strandMinutesLast7Days, strandMinutesToday } from "../src/db/repo";
import { STRAND_LABEL, colors } from "../src/lib/theme";

const DAILY_MINUTES = 20;

const STRAND_ACTION: Record<Strand, { route: "/reader" | "/trainer" | null; hint: string }> = {
  input: { route: "/reader", hint: "Geschichte lesen und hören" },
  language_focus: { route: "/trainer", hint: "Chunks im Satz abrufen" },
  output: { route: null, hint: "KI-Gespräche folgen in Arbeitspaket 4" },
  fluency: { route: null, hint: "4-3-2 und Shadowing folgen in Arbeitspaket 5" },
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
  const [overview, setOverview] = useState<Overview | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const [cards, last7Days, done] = await Promise.all([
          loadCards(db),
          strandMinutesLast7Days(db),
          strandMinutesToday(db),
        ]);
        const scheduler = new MemoryScheduler();
        const queue = buildSessionQueue(cards, scheduler, new Date(), { maxNew: 10, maxReviews: 40 });
        if (!active) return;
        setOverview({
          plan: planStrands({ dailyMinutes: DAILY_MINUTES, last7Days }),
          done,
          dueNow: queue.length,
          totalCards: cards.length,
          matureCards: cards.filter((c) => c.memory.stability >= 21).length,
        });
      })();
      return () => {
        active = false;
      };
    }, [db]),
  );

  if (!overview) return null;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.lead}>
        {DAILY_MINUTES} Minuten heute, verteilt auf die vier Strands. Was in den letzten 7 Tagen zu kurz kam, bekommt
        heute etwas mehr Zeit.
      </Text>

      {STRANDS.map((strand) => {
        const planned = overview.plan[strand];
        const done = Math.min(overview.done[strand], planned);
        const action = STRAND_ACTION[strand];
        const route = action.route;
        return (
          <Pressable
            key={strand}
            disabled={!route}
            onPress={() => route && router.push(route)}
            style={({ pressed }) => [styles.card, !route && styles.cardDisabled, pressed && styles.pressed]}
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
        <Stat label="Chunks im Training" value={overview.totalCards} />
        <Stat label="Gefestigt (≥ 21 Tage)" value={overview.matureCards} />
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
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
  cardDisabled: { opacity: 0.55 },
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
