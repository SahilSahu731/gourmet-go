import { describe, expect, it } from "vitest";
import { dayLevel, fillDays, longestStreak, summarize, weekStart, type DayTotals } from "../stats";

const day = (d: string, kcal: number, protein: number, meals = 3): DayTotals => ({ day: d, kcal, protein, carbs: 0, fat: 0, meals });
const t = { kcal: 2000, protein: 120 };

describe("fillDays", () => {
  it("fills gaps with empty days", () => {
    const out = fillDays([day("2026-01-02", 1800, 100)], "2026-01-01", "2026-01-03");
    expect(out.map((d) => [d.day, d.meals])).toEqual([
      ["2026-01-01", 0],
      ["2026-01-02", 3],
      ["2026-01-03", 0],
    ]);
  });
});

describe("dayLevel", () => {
  it("grades a day", () => {
    expect(dayLevel(day("x", 0, 0, 0), t)).toBe(0);
    expect(dayLevel(day("x", 3000, 150), t)).toBe(1);
    expect(dayLevel(day("x", 1900, 80), t)).toBe(2);
    expect(dayLevel(day("x", 2100, 115), t)).toBe(3);
  });
});

describe("summarize", () => {
  it("averages logged days only", () => {
    const days = fillDays([day("2026-01-01", 2000, 120), day("2026-01-02", 1000, 60)], "2026-01-01", "2026-01-05");
    const s = summarize(days, t);
    expect(s).toMatchObject({ daysLogged: 2, avgKcal: 1500, avgProtein: 90, onTarget: 1, nailed: 1, bestStreak: 2 });
  });
});

describe("longestStreak / weekStart", () => {
  it("finds the longest run", () => {
    expect(longestStreak([day("a", 1, 1), day("b", 0, 0, 0), day("c", 1, 1), day("d", 1, 1)])).toBe(2);
  });
  it("starts weeks on Monday", () => {
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // Monday
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday
  });
});
