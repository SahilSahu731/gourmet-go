import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { mealLog, recipe } from "@/db/schema";

/** Lifetime numbers for the profile page. */
export async function profileStats(userId: string) {
  const [[totals], [fav]] = await Promise.all([
    db
      .select({
        meals: sql<number>`count(*)::int`,
        days: sql<number>`count(distinct ${mealLog.eatenOn})::int`,
        recipes: sql<number>`count(distinct ${mealLog.recipeId})::int`,
        rated: sql<number>`count(${mealLog.rating})::int`,
        protein: sql<number>`coalesce(sum(${mealLog.protein}), 0)::float`,
        first: sql<string | null>`min(${mealLog.eatenOn})`,
      })
      .from(mealLog)
      .where(eq(mealLog.userId, userId)),
    db
      .select({
        id: recipe.id,
        name: recipe.name,
        image: recipe.image,
        times: sql<number>`count(*)::int`,
        rating: sql<number | null>`round(avg(${mealLog.rating})::numeric, 1)::float`,
      })
      .from(mealLog)
      .innerJoin(recipe, eq(recipe.id, mealLog.recipeId))
      .where(and(eq(mealLog.userId, userId), isNotNull(mealLog.recipeId)))
      .groupBy(recipe.id, recipe.name, recipe.image)
      .orderBy(desc(sql`count(*)`), desc(sql`avg(${mealLog.rating})`), asc(recipe.name))
      .limit(1),
  ]);
  return { ...totals, protein: Math.round(Number(totals.protein)), favourite: fav ?? null };
}

/** Every logged meal, oldest first, for the CSV export. */
export function allLogs(userId: string) {
  return db
    .select({
      eatenOn: mealLog.eatenOn,
      slot: mealLog.slot,
      name: mealLog.name,
      portion: mealLog.portion,
      kcal: mealLog.kcal,
      protein: mealLog.protein,
      carbs: mealLog.carbs,
      fat: mealLog.fat,
      rating: mealLog.rating,
    })
    .from(mealLog)
    .where(eq(mealLog.userId, userId))
    .orderBy(asc(mealLog.eatenOn), asc(mealLog.createdAt));
}
