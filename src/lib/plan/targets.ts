import type { Activity, Goal, Sex } from "@/db/schema";

export interface BodyInput {
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
}

export interface Targets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Maintenance energy, for showing the user the size of their deficit/surplus. */
  tdee: number;
}

export const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Mifflin-St Jeor resting energy expenditure (kcal/day). */
export function bmr({ sex, birthYear, heightCm, weightKg }: BodyInput, year = new Date().getFullYear()) {
  const age = year - birthYear;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

/**
 * Daily calorie and macro targets.
 * - Lose: ~20% deficit (max 600 kcal), never below 1,300 (F) / 1,500 (M).
 * - Gain: ~12% surplus (max 400 kcal).
 * - Protein: 1.6 g/kg when losing or gaining, 1.2 g/kg to maintain.
 * - Fat: 27% of calories. Carbs: the rest.
 */
export function computeTargets(input: BodyInput, year = new Date().getFullYear()): Targets {
  const tdee = bmr(input, year) * ACTIVITY_FACTOR[input.activity];
  let kcal = tdee;
  if (input.goal === "lose") {
    kcal = tdee - Math.min(tdee * 0.2, 600);
    kcal = Math.max(kcal, input.sex === "male" ? 1500 : 1300);
  } else if (input.goal === "gain") {
    kcal = tdee + Math.min(tdee * 0.12, 400);
  }
  kcal = Math.round(kcal / 10) * 10;

  const perKg = input.goal === "maintain" ? 1.2 : 1.6;
  // Cap protein at 35% of energy so very heavy users get sane numbers.
  const protein = Math.round(Math.min(input.weightKg * perKg, (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return { kcal, protein, carbs, fat, tdee: Math.round(tdee) };
}

/** Body-mass index and its WHO band. */
export function bmi(heightCm: number, weightKg: number) {
  const value = weightKg / (heightCm / 100) ** 2;
  const band = value < 18.5 ? "Underweight" : value < 25 ? "Healthy range" : value < 30 ? "Overweight" : "Obese range";
  return { value: Math.round(value * 10) / 10, band };
}

/** Expected weight change per week from a daily surplus (+) or deficit (−), ~7,700 kcal per kg. */
export function weeklyChangeKg(targetKcal: number, tdee: number) {
  return Math.round((((targetKcal - tdee) * 7) / 7700) * 100) / 100;
}
