import { describe, expect, it } from "vitest";
import { STRANDS } from "@sprachlern/schema";
import { planStrands } from "./strandPlanner.js";

const sum = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);

describe("planStrands", () => {
  it("splits evenly when the last 7 days were balanced", () => {
    const plan = planStrands({
      dailyMinutes: 20,
      last7Days: { input: 35, output: 35, language_focus: 35, fluency: 35 },
    });
    expect(plan).toEqual({ input: 5, output: 5, language_focus: 5, fluency: 5 });
  });

  it("gives more time to a neglected strand, within the 40 % cap", () => {
    const plan = planStrands({
      dailyMinutes: 20,
      last7Days: { input: 60, output: 0, language_focus: 60, fluency: 20 },
    });
    expect(plan.output).toBeGreaterThan(plan.input);
    expect(plan.output).toBeLessThanOrEqual(8);
    expect(sum(plan)).toBe(20);
  });

  it("never drops a strand below 10 %", () => {
    const plan = planStrands({
      dailyMinutes: 30,
      last7Days: { input: 400, output: 0, language_focus: 0, fluency: 0 },
    });
    expect(plan.input).toBeGreaterThanOrEqual(3);
  });

  it("moves an unavailable strand's minutes to the others", () => {
    const plan = planStrands({
      dailyMinutes: 20,
      last7Days: { input: 0, output: 0, language_focus: 0, fluency: 0 },
      unavailable: new Set(["output"]),
    });
    expect(plan.output).toBe(0);
    expect(sum(plan)).toBe(20);
  });

  it("always returns whole minutes that sum to the budget", () => {
    for (const minutes of [7, 10, 13, 25, 31]) {
      const plan = planStrands({
        dailyMinutes: minutes,
        last7Days: { input: 12, output: 3, language_focus: 40, fluency: 9 },
      });
      expect(sum(plan)).toBe(minutes);
      for (const s of STRANDS) expect(Number.isInteger(plan[s])).toBe(true);
    }
  });
});
