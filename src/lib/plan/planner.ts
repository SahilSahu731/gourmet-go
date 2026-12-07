import type { CookPreference, DietType, PlanMode, Slot } from "@/db/schema";
import { allowedDiets } from "@/lib/nutrition/diet";

export interface PlannerRecipe {
  id: number;
  name: string;
  category: string | null;
  diet: DietType;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  nutritionCoverage: number;
}

export interface PlannerInput {
  targetKcal: number;
  targetProtein: number;
  mealsPerDay: number;
  cookPreference: CookPreference;
  dietType: DietType;
  recipes: PlannerRecipe[];
  /** Recipe ids eaten or planned recently: avoid repeating them. */
  recentRecipeIds?: Set<number>;
  /** The user's own average rating per recipe id (1–5). */
  ratings?: Map<number, number>;
  seed: number;
}

export interface PlannedMeal {
  slot: Slot;
  mode: PlanMode;
  targetKcal: number;
  targetProtein: number;
  recipeId: number | null;
  portion: number;
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
}

/** Share of the day's energy per slot. */
export const SLOT_SPLIT: Record<3 | 4, [Slot, number][]> = {
  3: [
    ["breakfast", 0.27],
    ["lunch", 0.38],
    ["dinner", 0.35],
  ],
  4: [
    ["breakfast", 0.25],
    ["lunch", 0.33],
    ["snack", 0.1],
    ["dinner", 0.32],
  ],
};

const MAIN_CATEGORIES = new Set([
  "Beef",
  "Chicken",
  "Lamb",
  "Pork",
  "Seafood",
  "Pasta",
  "Vegetarian",
  "Vegan",
  "Goat",
  "Miscellaneous",
]);

/** Which recipe categories make sense for each slot. */
export function suitsSlot(category: string | null, slot: Slot): boolean {
  if (!category) return false;
  switch (slot) {
    case "breakfast":
      return category === "Breakfast";
    case "snack":
      return category === "Snack" || category === "Side" || category === "Starter";
    default:
      return MAIN_CATEGORIES.has(category);
  }
}

export function slotMode(slot: Slot, pref: CookPreference): PlanMode {
  if (slot === "breakfast" || slot === "snack") return "cook";
  if (pref === "mostly_cook") return "cook";
  if (pref === "mostly_eat_out") return "eat_out";
  return slot === "lunch" ? "eat_out" : "cook";
}

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roundQuarter = (n: number) => Math.round(n * 4) / 4;

/** Scale a recipe toward the slot's calories, within sensible portion sizes. */
export function portionFor(recipeKcal: number, slotKcal: number): number {
  if (recipeKcal <= 0) return 1;
  return Math.min(2, Math.max(0.5, roundQuarter(slotKcal / recipeKcal)));
}

/** Lower is better. */
export function scoreRecipe(
  r: PlannerRecipe,
  slotKcal: number,
  slotProtein: number,
  recent: boolean,
  rating: number | undefined,
): { score: number; portion: number } {
  const portion = portionFor(r.kcal, slotKcal);
  const kcal = r.kcal * portion;
  const protein = r.protein * portion;
  const kcalError = Math.abs(kcal - slotKcal) / slotKcal;
  const proteinShort = Math.max(0, slotProtein - protein) / Math.max(slotProtein, 1);
  let score = kcalError + 1.2 * proteinShort;
  if (Math.abs(portion - 1) > 0.5) score += 0.05; // prefer normal-looking portions
  if (r.nutritionCoverage < 0.9) score += 0.1;
  if (recent) score += 0.6;
  if (rating !== undefined) score -= (rating - 3) * 0.08;
  return { score, portion };
}

export interface RankedRecipe {
  recipe: PlannerRecipe;
  portion: number;
  /** Lower is better. */
  score: number;
}

/** Every recipe that fits this slot and diet, best first. */
export function rankRecipes(
  input: PlannerInput,
  slot: Slot,
  slotKcal: number,
  slotProtein: number,
  exclude: Set<number>,
): RankedRecipe[] {
  const diets = new Set(allowedDiets(input.dietType));
  return input.recipes
    .filter(
      (r) =>
        diets.has(r.diet) &&
        suitsSlot(r.category, slot) &&
        r.nutritionCoverage >= 0.75 &&
        r.kcal > 50 &&
        !exclude.has(r.id),
    )
    .map((r) => ({
      recipe: r,
      ...scoreRecipe(
        r,
        slotKcal,
        slotProtein,
        input.recentRecipeIds?.has(r.id) ?? false,
        input.ratings?.get(r.id),
      ),
    }))
    .sort((a, b) => a.score - b.score);
}

export function pickRecipe(
  input: PlannerInput,
  slot: Slot,
  slotKcal: number,
  slotProtein: number,
  exclude: Set<number>,
  random: () => number,
): { recipe: PlannerRecipe; portion: number } | null {
  const scored = rankRecipes(input, slot, slotKcal, slotProtein, exclude);
  if (!scored.length) return null;
  // Pick randomly among the best few so plans vary day to day.
  const top = scored.slice(0, Math.min(6, scored.length));
  const choice = top[Math.floor(random() * top.length)];
  return { recipe: choice.recipe, portion: choice.portion };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function planDay(input: PlannerInput): PlannedMeal[] {
  const random = rng(input.seed);
  const split = SLOT_SPLIT[input.mealsPerDay === 4 ? 4 : 3];
  const used = new Set<number>();

  return split.map(([slot, share]) => {
    const targetKcal = Math.round(input.targetKcal * share);
    const targetProtein = Math.round(input.targetProtein * share);
    const mode = slotMode(slot, input.cookPreference);
    const empty: PlannedMeal = {
      slot,
      mode,
      targetKcal,
      targetProtein,
      recipeId: null,
      portion: 1,
      kcal: null,
      protein: null,
      carbs: null,
      fat: null,
    };
    if (mode === "eat_out") return empty;

    const pick = pickRecipe(input, slot, targetKcal, targetProtein, used, random);
    if (!pick) return { ...empty, mode: "eat_out" };
    used.add(pick.recipe.id);
    const p = pick.portion;
    return {
      ...empty,
      recipeId: pick.recipe.id,
      portion: p,
      kcal: r1(pick.recipe.kcal * p),
      protein: r1(pick.recipe.protein * p),
      carbs: r1(pick.recipe.carbs * p),
      fat: r1(pick.recipe.fat * p),
    };
  });
}
