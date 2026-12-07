import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { mealLog, recipe, recipeIngredient, type DietType, type Profile } from "@/db/schema";
import { addDays } from "@/lib/dates";
import { allowedDiets } from "@/lib/nutrition/diet";
import { parseMeasure } from "@/lib/nutrition/measure";
import { getOrCreatePlan } from "@/lib/plan/service";
import type { RecipeCardData } from "@/lib/recipes";
import type { DayTotals } from "@/lib/progress/stats";
import { aggregateGroceries, type GroceryLine } from "./groceries";
import { keyFrequency, type PantryRecipe } from "./pantry";

export type PantryCard = RecipeCardData & { minutes: number | null };

/* Recipes only change when the seed script runs, so keep them in memory for a while. */
let pantryCache: { at: number; recipes: PantryRecipe<PantryCard>[]; keys: [string, number][] } | null = null;

export async function pantryData() {
  if (pantryCache && Date.now() - pantryCache.at < 10 * 60_000) return pantryCache;
  const [cards, lines] = await Promise.all([
    db
      .select({
        id: recipe.id,
        name: recipe.name,
        image: recipe.image,
        category: recipe.category,
        cuisine: recipe.cuisine,
        diet: recipe.diet,
        kcal: recipe.kcal,
        protein: recipe.protein,
        nutritionCoverage: recipe.nutritionCoverage,
        minutes: recipe.minutes,
      })
      .from(recipe),
    db
      .select({
        recipeId: recipeIngredient.recipeId,
        name: recipeIngredient.name,
        measure: recipeIngredient.measure,
        key: recipeIngredient.ingredientKey,
      })
      .from(recipeIngredient)
      .orderBy(asc(recipeIngredient.recipeId), asc(recipeIngredient.position)),
  ]);
  const byRecipe = new Map<number, PantryRecipe<PantryCard>>(cards.map((c) => [c.id, { id: c.id, data: c, ingredients: [] }]));
  for (const l of lines) {
    byRecipe.get(l.recipeId)?.ingredients.push({ key: l.key, name: l.name, optional: parseMeasure(l.measure).optional });
  }
  const recipes = [...byRecipe.values()];
  const keys = [...keyFrequency(recipes).entries()].sort((a, b) => b[1] - a[1]);
  pantryCache = { at: Date.now(), recipes, keys };
  return pantryCache;
}

export function dietFilter<T extends { diet: DietType }>(rows: PantryRecipe<T>[], diet: DietType | undefined) {
  if (!diet || diet === "any") return rows;
  const ok = new Set(allowedDiets(diet));
  return rows.filter((r) => ok.has(r.data.diet));
}

/* ------------------------------------------------------------------ */
/* Week                                                               */
/* ------------------------------------------------------------------ */

export async function weekPlans(p: Profile, start: string, days = 7) {
  const dates = Array.from({ length: days }, (_, i) => addDays(start, i));
  // Sequential on purpose: each day's planner avoids recipes planned on the days before it.
  const out = [];
  for (const date of dates) {
    const { items } = await getOrCreatePlan(p, date);
    out.push({ date, items });
  }
  return out;
}

export async function groceriesFor(items: { recipeId: number | null; portion: number }[]) {
  const planned = items.filter((i): i is { recipeId: number; portion: number } => i.recipeId !== null);
  if (!planned.length) return [];
  const ids = [...new Set(planned.map((i) => i.recipeId))];
  const rows = await db
    .select({
      recipeId: recipeIngredient.recipeId,
      name: recipeIngredient.name,
      measure: recipeIngredient.measure,
      grams: recipeIngredient.grams,
      key: recipeIngredient.ingredientKey,
      servings: recipe.servings,
    })
    .from(recipeIngredient)
    .innerJoin(recipe, eq(recipe.id, recipeIngredient.recipeId))
    .where(inArray(recipeIngredient.recipeId, ids));

  // The same recipe can be planned more than once in a week: add its portions up.
  const portions = new Map<number, number>();
  for (const i of planned) portions.set(i.recipeId, (portions.get(i.recipeId) ?? 0) + i.portion);

  const lines: GroceryLine[] = rows
    .filter((r) => !parseMeasure(r.measure).optional)
    .map((r) => ({
      key: r.key,
      name: r.name,
      grams: r.grams,
      measure: r.measure,
      factor: (portions.get(r.recipeId) ?? 0) / Math.max(1, r.servings),
      recipeId: r.recipeId,
    }));
  return aggregateGroceries(lines);
}

/* ------------------------------------------------------------------ */
/* Progress                                                           */
/* ------------------------------------------------------------------ */

export async function dailyTotals(userId: string, from: string, to: string): Promise<DayTotals[]> {
  const rows = await db
    .select({
      day: mealLog.eatenOn,
      kcal: sql<number>`sum(${mealLog.kcal})::float`,
      protein: sql<number>`sum(${mealLog.protein})::float`,
      carbs: sql<number>`sum(${mealLog.carbs})::float`,
      fat: sql<number>`sum(${mealLog.fat})::float`,
      meals: sql<number>`count(*)::int`,
    })
    .from(mealLog)
    .where(and(eq(mealLog.userId, userId), gte(mealLog.eatenOn, from), lte(mealLog.eatenOn, to)))
    .groupBy(mealLog.eatenOn)
    .orderBy(asc(mealLog.eatenOn));
  return rows.map((r) => ({ ...r, kcal: Number(r.kcal), protein: Number(r.protein), carbs: Number(r.carbs), fat: Number(r.fat) }));
}

export async function topFoods(userId: string, from: string, limit = 6) {
  return db
    .select({
      name: mealLog.name,
      recipeId: sql<number | null>`max(${mealLog.recipeId})`,
      times: sql<number>`count(*)::int`,
      kcal: sql<number>`round(avg(${mealLog.kcal}))::int`,
      protein: sql<number>`round(avg(${mealLog.protein}))::int`,
      rating: sql<number | null>`round(avg(${mealLog.rating})::numeric, 1)::float`,
    })
    .from(mealLog)
    .where(and(eq(mealLog.userId, userId), gte(mealLog.eatenOn, from)))
    .groupBy(mealLog.name)
    .orderBy(desc(sql`count(*)`), asc(mealLog.name))
    .limit(limit);
}

export async function slotTotals(userId: string, from: string) {
  return db
    .select({ slot: mealLog.slot, kcal: sql<number>`sum(${mealLog.kcal})::float` })
    .from(mealLog)
    .where(and(eq(mealLog.userId, userId), gte(mealLog.eatenOn, from)))
    .groupBy(mealLog.slot);
}
