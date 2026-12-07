import "server-only";
import { and, asc, avg, eq, gte, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  mealLog,
  mealPlan,
  mealPlanItem,
  recipe,
  type Profile,
} from "@/db/schema";
import { addDays } from "@/lib/dates";
import { allowedDiets } from "@/lib/nutrition/diet";
import {
  pickRecipe,
  planDay,
  portionFor,
  rankRecipes,
  rng,
  type PlannedMeal,
  type PlannerInput,
  type PlannerRecipe,
} from "./planner";

/* Recipes change only when the seed script runs, so cache them briefly. */
type CachedRecipe = PlannerRecipe & { image: string | null; minutes: number | null };
let recipeCache: { at: number; rows: CachedRecipe[] } | null = null;
async function plannerRecipes(): Promise<CachedRecipe[]> {
  if (recipeCache && Date.now() - recipeCache.at < 10 * 60_000) return recipeCache.rows;
  const rows = await db
    .select({
      id: recipe.id,
      name: recipe.name,
      category: recipe.category,
      diet: recipe.diet,
      kcal: recipe.kcal,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      nutritionCoverage: recipe.nutritionCoverage,
      image: recipe.image,
      minutes: recipe.minutes,
    })
    .from(recipe);
  recipeCache = { at: Date.now(), rows };
  return rows;
}

async function plannerInput(p: Profile, date: string, seed: number): Promise<PlannerInput> {
  const weekAgo = addDays(date, -7);
  const [recipes, planned, logged, rated] = await Promise.all([
    plannerRecipes(),
    db
      .select({ id: mealPlanItem.recipeId })
      .from(mealPlanItem)
      .innerJoin(mealPlan, eq(mealPlan.id, mealPlanItem.planId))
      .where(
        and(
          eq(mealPlan.userId, p.userId),
          gte(mealPlan.date, weekAgo),
          lte(mealPlan.date, addDays(date, -1)),
          isNotNull(mealPlanItem.recipeId),
        ),
      ),
    db
      .select({ id: mealLog.recipeId })
      .from(mealLog)
      .where(
        and(eq(mealLog.userId, p.userId), gte(mealLog.eatenOn, weekAgo), isNotNull(mealLog.recipeId)),
      ),
    db
      .select({ id: mealLog.recipeId, rating: avg(mealLog.rating) })
      .from(mealLog)
      .where(
        and(eq(mealLog.userId, p.userId), isNotNull(mealLog.recipeId), isNotNull(mealLog.rating)),
      )
      .groupBy(mealLog.recipeId),
  ]);
  return {
    targetKcal: p.targetKcal,
    targetProtein: p.targetProtein,
    mealsPerDay: p.mealsPerDay,
    cookPreference: p.cookPreference,
    dietType: p.dietType,
    recipes,
    recentRecipeIds: new Set([...planned, ...logged].map((r) => r.id!).filter(Boolean)),
    ratings: new Map(rated.map((r) => [r.id!, Number(r.rating)])),
    seed,
  };
}

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function writePlan(tx: Tx, planId: string, meals: PlannedMeal[]) {
  await tx.delete(mealPlanItem).where(eq(mealPlanItem.planId, planId));
  await tx.insert(mealPlanItem).values(
    meals.map((m, position) => ({
      planId,
      position,
      slot: m.slot,
      mode: m.mode,
      recipeId: m.recipeId,
      portion: m.portion,
      targetKcal: m.targetKcal,
      targetProtein: m.targetProtein,
      kcal: m.kcal,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
    })),
  );
}

export async function getOrCreatePlan(p: Profile, date: string) {
  let [plan] = await db
    .select()
    .from(mealPlan)
    .where(and(eq(mealPlan.userId, p.userId), eq(mealPlan.date, date)))
    .limit(1);

  if (!plan) {
    const seed = newSeed();
    const meals = planDay(await plannerInput(p, date, seed));
    // Plan row and its meals become visible together, so a parallel request
    // never sees an empty plan. A concurrent insert waits on the unique index.
    const created = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(mealPlan)
        .values({ userId: p.userId, date, seed })
        .onConflictDoNothing()
        .returning();
      if (inserted.length) await writePlan(tx, inserted[0].id, meals);
      return inserted[0];
    });
    if (created) {
      plan = created;
    } else {
      // Another request created it at the same moment.
      [plan] = await db
        .select()
        .from(mealPlan)
        .where(and(eq(mealPlan.userId, p.userId), eq(mealPlan.date, date)))
        .limit(1);
    }
  }

  const items = await db
    .select({
      position: mealPlanItem.position,
      slot: mealPlanItem.slot,
      mode: mealPlanItem.mode,
      portion: mealPlanItem.portion,
      targetKcal: mealPlanItem.targetKcal,
      targetProtein: mealPlanItem.targetProtein,
      kcal: mealPlanItem.kcal,
      protein: mealPlanItem.protein,
      carbs: mealPlanItem.carbs,
      fat: mealPlanItem.fat,
      recipeId: mealPlanItem.recipeId,
      recipeName: recipe.name,
      recipeImage: recipe.image,
      recipeCategory: recipe.category,
      recipeMinutes: recipe.minutes,
    })
    .from(mealPlanItem)
    .leftJoin(recipe, eq(recipe.id, mealPlanItem.recipeId))
    .where(eq(mealPlanItem.planId, plan.id))
    .orderBy(asc(mealPlanItem.position));

  return { plan, items };
}

export type PlanItem = Awaited<ReturnType<typeof getOrCreatePlan>>["items"][number];

/** Build a completely new plan for the day. */
export async function regeneratePlan(p: Profile, date: string) {
  const { plan } = await getOrCreatePlan(p, date);
  const seed = newSeed();
  const meals = planDay(await plannerInput(p, date, seed));
  await db.transaction(async (tx) => {
    await tx.update(mealPlan).set({ seed }).where(eq(mealPlan.id, plan.id));
    await writePlan(tx, plan.id, meals);
  });
}

/** Swap one meal for a different recipe, or toggle it between cook and eat-out. */
export async function swapMeal(
  p: Profile,
  date: string,
  position: number,
  mode: "cook" | "eat_out",
) {
  const { plan, items } = await getOrCreatePlan(p, date);
  const item = items.find((i) => i.position === position);
  if (!item) return;

  if (mode === "eat_out") {
    await db
      .update(mealPlanItem)
      .set({ mode: "eat_out", recipeId: null, portion: 1, kcal: null, protein: null, carbs: null, fat: null })
      .where(and(eq(mealPlanItem.planId, plan.id), eq(mealPlanItem.position, position)));
    return;
  }

  const input = await plannerInput(p, date, newSeed());
  const exclude = new Set(items.map((i) => i.recipeId).filter((id): id is number => id !== null));
  const pick = pickRecipe(input, item.slot, item.targetKcal, item.targetProtein, exclude, rng(input.seed));
  if (!pick) return;
  const portion = pick.portion;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  await db
    .update(mealPlanItem)
    .set({
      mode: "cook",
      recipeId: pick.recipe.id,
      portion,
      kcal: r1(pick.recipe.kcal * portion),
      protein: r1(pick.recipe.protein * portion),
      carbs: r1(pick.recipe.carbs * portion),
      fat: r1(pick.recipe.fat * portion),
    })
    .where(and(eq(mealPlanItem.planId, plan.id), eq(mealPlanItem.position, position)));
}

/** What the user has logged on a day, plus totals. */
export async function getDayLog(userId: string, date: string) {
  const logs = await db
    .select()
    .from(mealLog)
    .where(and(eq(mealLog.userId, userId), eq(mealLog.eatenOn, date)))
    .orderBy(asc(mealLog.createdAt));
  const totals = logs.reduce(
    (t, l) => ({
      kcal: t.kcal + l.kcal,
      protein: t.protein + l.protein,
      carbs: t.carbs + l.carbs,
      fat: t.fat + l.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return { logs, totals };
}

/** Consecutive days (ending today or yesterday) with at least one logged meal. */
export async function getStreak(userId: string, today: string) {
  const rows = await db
    .selectDistinct({ day: mealLog.eatenOn })
    .from(mealLog)
    .where(and(eq(mealLog.userId, userId), gte(mealLog.eatenOn, addDays(today, -366))))
    .orderBy(sql`${mealLog.eatenOn} desc`);
  const days = new Set(rows.map((r) => r.day));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/* ------------------------------------------------------------------ */
/* Choosing a swap                                                    */
/* ------------------------------------------------------------------ */

export interface SwapOption {
  id: number;
  name: string;
  image: string | null;
  category: string | null;
  minutes: number | null;
  portion: number;
  kcal: number;
  protein: number;
}

const r10 = (n: number) => Math.round(n * 10) / 10;

/**
 * Alternatives for one planned meal: the best fits for its calories and protein, or recipes
 * matching a search. Always respects the user's diet and scales each one to the slot.
 */
export async function swapOptions(p: Profile, date: string, position: number, q?: string) {
  const { items } = await getOrCreatePlan(p, date);
  const item = items.find((i) => i.position === position);
  if (!item) return null;
  const exclude = new Set(items.map((i) => i.recipeId).filter((id): id is number => id !== null));

  // Everything below runs on the in-memory recipe cache: no extra round trips for search.
  const query = q?.trim().toLowerCase().slice(0, 60);
  let picks: { r: CachedRecipe; portion: number }[];
  if (query && query.length >= 2) {
    const diets = new Set(allowedDiets(p.dietType));
    const all = await plannerRecipes();
    picks = all
      .filter((r) => diets.has(r.diet) && r.name.toLowerCase().includes(query))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(query)) - Number(!b.name.toLowerCase().startsWith(query)) || a.name.localeCompare(b.name))
      .slice(0, 12)
      .map((r) => ({ r, portion: portionFor(r.kcal, item.targetKcal) }));
  } else {
    const input = await plannerInput(p, date, 0);
    picks = rankRecipes(input, item.slot, item.targetKcal, item.targetProtein, exclude)
      .slice(0, 12)
      .map((x) => ({ r: x.recipe as CachedRecipe, portion: x.portion }));
  }
  const options: SwapOption[] = picks.map(({ r, portion }) => ({
    id: r.id,
    name: r.name,
    image: r.image,
    category: r.category,
    minutes: r.minutes,
    portion,
    kcal: Math.round(r.kcal * portion),
    protein: Math.round(r.protein * portion),
  }));
  return { slot: item.slot, targetKcal: item.targetKcal, targetProtein: item.targetProtein, options };
}

/** Put a specific recipe in a planned slot, scaled to the slot's calories. */
export async function setMealRecipe(p: Profile, date: string, position: number, recipeId: number) {
  const { plan, items } = await getOrCreatePlan(p, date);
  const item = items.find((i) => i.position === position);
  if (!item) return false;
  const [rec] = await db.select().from(recipe).where(eq(recipe.id, recipeId)).limit(1);
  if (!rec || !allowedDiets(p.dietType).includes(rec.diet)) return false;
  const portion = portionFor(rec.kcal, item.targetKcal);
  await db
    .update(mealPlanItem)
    .set({
      mode: "cook",
      recipeId: rec.id,
      portion,
      kcal: r10(rec.kcal * portion),
      protein: r10(rec.protein * portion),
      carbs: r10(rec.carbs * portion),
      fat: r10(rec.fat * portion),
    })
    .where(and(eq(mealPlanItem.planId, plan.id), eq(mealPlanItem.position, position)));
  return true;
}
