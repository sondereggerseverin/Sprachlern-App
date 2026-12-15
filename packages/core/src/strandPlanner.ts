import { STRANDS, type Strand, type StrandMinutes } from "@sprachlern/schema";

export interface StrandPlanInput {
  /** Minutes the learner wants to spend today. */
  dailyMinutes: number;
  /** Active minutes per strand over the last 7 days (rolling window). */
  last7Days: StrandMinutes;
  /** Strands that cannot run today, e.g. output while offline. Their minutes move to the others. */
  unavailable?: ReadonlySet<Strand>;
}

/** Each strand gets between 10 % and 40 % of the day, so no strand is ever skipped or dominant. */
export const STRAND_SHARE_BOUNDS = { min: 0.1, max: 0.4 } as const;
/** How strongly a 7-day deficit is corrected today (0 = ignore history, 1 = full correction). */
export const CATCH_UP_RATE = 0.5;

/**
 * Plans today's minutes per strand so the rolling 7-day split converges on 25/25/25/25.
 * The result always sums to `dailyMinutes` (rounded to whole minutes).
 */
export function planStrands({ dailyMinutes, last7Days, unavailable = new Set() }: StrandPlanInput): StrandMinutes {
  if (dailyMinutes <= 0) return zeroPlan();

  const total7 = STRANDS.reduce((sum, s) => sum + last7Days[s], 0);
  const raw = new Map<Strand, number>();
  for (const s of STRANDS) {
    const deficitPerDay = (total7 / 4 - last7Days[s]) / 7;
    const minutes = dailyMinutes / 4 + CATCH_UP_RATE * deficitPerDay;
    const clamped = Math.min(
      Math.max(minutes, STRAND_SHARE_BOUNDS.min * dailyMinutes),
      STRAND_SHARE_BOUNDS.max * dailyMinutes,
    );
    raw.set(s, unavailable.has(s) ? 0 : clamped);
  }

  const available = STRANDS.filter((s) => !unavailable.has(s));
  if (available.length === 0) return zeroPlan();
  const rawSum = available.reduce((sum, s) => sum + (raw.get(s) ?? 0), 0);
  const scaled = new Map(available.map((s) => [s, ((raw.get(s) ?? 0) / rawSum) * dailyMinutes]));
  return roundPreservingSum(scaled, dailyMinutes);
}

function zeroPlan(): StrandMinutes {
  return { input: 0, output: 0, language_focus: 0, fluency: 0 };
}

/** Largest-remainder rounding, so whole minutes still add up to the daily budget. */
function roundPreservingSum(values: ReadonlyMap<Strand, number>, target: number): StrandMinutes {
  const plan: Record<Strand, number> = { ...zeroPlan() };
  const total = Math.round(target);
  let assigned = 0;
  const remainders: [Strand, number][] = [];
  for (const [s, v] of values) {
    plan[s] = Math.floor(v);
    assigned += plan[s];
    remainders.push([s, v - Math.floor(v)]);
  }
  remainders.sort((a, b) => b[1] - a[1] || STRANDS.indexOf(a[0]) - STRANDS.indexOf(b[0]));
  for (let i = 0; i < total - assigned; i += 1) {
    const entry = remainders[i % remainders.length];
    if (entry) plan[entry[0]] += 1;
  }
  return plan;
}
