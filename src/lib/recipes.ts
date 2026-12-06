import "server-only";
import { and, asc, desc, eq, ilike, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { recipe, recipeIngredient, type DietType } from "@/db/schema";
import { allowedDiets } from "@/lib/nutrition/diet";

export const RECIPE_SORTS = {
  popular: "Most popular",
  protein: "Most protein",
  light: "Lightest",
  name: "A → Z",
} as const;
export type RecipeSort = keyof typeof RECIPE_SORTS;

export interface RecipeQuery {
  q?: string;
  category?: string;
  diet?: DietType;
  sort?: RecipeSort;
  page?: number;
  perPage?: number;
}

export const recipeCardColumns = {
  id: recipe.id,
  name: recipe.name,
  image: recipe.image,
  category: recipe.category,
  cuisine: recipe.cuisine,
  diet: recipe.diet,
  kcal: recipe.kcal,
  protein: recipe.protein,
  nutritionCoverage: recipe.nutritionCoverage,
};
export type RecipeCardData = {
  id: number;
  name: string;
  image: string | null;
  category: string | null;
  cuisine: string | null;
  diet: DietType;
  kcal: number;
  protein: number;
  nutritionCoverage: number;
};

/** Times each recipe was logged: our own popularity signal. */
const logCount = sql<number>`(select count(*) from meal_log where meal_log.recipe_id = ${recipe.id})`;

export async function searchRecipes(query: RecipeQuery) {
  const perPage = query.perPage ?? 24;
  const page = Math.max(1, query.page ?? 1);
  const where: SQL[] = [];
  if (query.q) where.push(ilike(recipe.name, `%${query.q.replace(/[%_]/g, "")}%`));
  if (query.category) where.push(eq(recipe.category, query.category));
  if (query.diet) where.push(inArray(recipe.diet, allowedDiets(query.diet)));
  const filter = where.length ? and(...where) : undefined;

  const order =
    query.sort === "protein"
      ? [desc(sql`${recipe.protein} / greatest(${recipe.kcal}, 1)`)]
      : query.sort === "light"
        ? [asc(recipe.kcal)]
        : query.sort === "name"
          ? [asc(recipe.name)]
          : [desc(logCount), desc(recipe.nutritionCoverage), asc(recipe.id)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(recipeCardColumns)
      .from(recipe)
      .where(filter)
      .orderBy(...order)
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ total: sql<number>`count(*)::int` }).from(recipe).where(filter),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getRecipeCategories() {
  const rows = await db
    .select({ category: recipe.category, count: sql<number>`count(*)::int` })
    .from(recipe)
    .groupBy(recipe.category)
    .orderBy(desc(sql`count(*)`));
  return rows.filter((r): r is { category: string; count: number } => !!r.category);
}

export async function getRecipe(id: number) {
  const [row] = await db.select().from(recipe).where(eq(recipe.id, id)).limit(1);
  if (!row) return null;
  const ingredients = await db
    .select()
    .from(recipeIngredient)
    .where(eq(recipeIngredient.recipeId, id))
    .orderBy(asc(recipeIngredient.position));
  return { ...row, ingredients };
}

export async function getRecipeIdByMealDbId(mealdbId: string) {
  const [row] = await db
    .select({ id: recipe.id })
    .from(recipe)
    .where(eq(recipe.mealdbId, mealdbId))
    .limit(1);
  return row?.id ?? null;
}

export async function getRelatedRecipes(id: number, category: string | null, limit = 4) {
  if (!category) return [];
  return db
    .select(recipeCardColumns)
    .from(recipe)
    .where(and(eq(recipe.category, category), sql`${recipe.id} <> ${id}`))
    .orderBy(sql`random()`)
    .limit(limit);
}

/** Split TheMealDB's free-text instructions into clean steps. */
export function instructionSteps(text: string): string[] {
  return text
    .split(/\r?\n+/)
    .map((s) => s.trim().replace(/^(step\s*\d+[:.\s-]*|\d+[.):]\s*)/i, "").trim())
    .filter((s) => s.length > 5 && !/^step\s*\d+$/i.test(s));
}
