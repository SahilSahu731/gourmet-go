/** Turns a user's meal log into daily series, streaks and adherence numbers. Pure. */
import { addDays } from "@/lib/dates";

export interface DayTotals {
  day: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: number;
}

export interface Targets {
  kcal: number;
  protein: number;
}

/** One entry per calendar day from `from` to `to` inclusive; days with no logs are zeros. */
export function fillDays(rows: DayTotals[], from: string, to: string): DayTotals[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out: DayTotals[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    out.push(byDay.get(d) ?? { day: d, kcal: 0, protein: 0, carbs: 0, fat: 0, meals: 0 });
  }
  return out;
}

/**
 * 0 nothing logged · 1 logged · 2 calories within ±15% of target · 3 that, and protein ≥ 90%.
 */
export type DayLevel = 0 | 1 | 2 | 3;

export function dayLevel(d: DayTotals, t: Targets): DayLevel {
  if (d.meals === 0) return 0;
  const kcalOk = Math.abs(d.kcal - t.kcal) <= t.kcal * 0.15;
  if (!kcalOk) return 1;
  return d.protein >= t.protein * 0.9 ? 3 : 2;
}

export function longestStreak(days: DayTotals[]): number {
  let best = 0;
  let run = 0;
  for (const d of days) {
    run = d.meals > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export interface Summary {
  daysLogged: number;
  avgKcal: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  /** Days at level 2 or 3. */
  onTarget: number;
  /** Days at level 3. */
  nailed: number;
  bestStreak: number;
}

/** Averages over days that have logs, so a skipped day doesn't look like a fast. */
export function summarize(days: DayTotals[], t: Targets): Summary {
  const logged = days.filter((d) => d.meals > 0);
  const n = logged.length || 1;
  const sum = (k: keyof Omit<DayTotals, "day">) => logged.reduce((s, d) => s + d[k], 0);
  const levels = days.map((d) => dayLevel(d, t));
  return {
    daysLogged: logged.length,
    avgKcal: Math.round(sum("kcal") / n),
    avgProtein: Math.round(sum("protein") / n),
    avgCarbs: Math.round(sum("carbs") / n),
    avgFat: Math.round(sum("fat") / n),
    onTarget: levels.filter((l) => l >= 2).length,
    nailed: levels.filter((l) => l === 3).length,
    bestStreak: longestStreak(days),
  };
}

/** Monday of the week containing `iso`. */
export function weekStart(iso: string): string {
  const dow = (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7; // Mon=0
  return addDays(iso, -dow);
}
