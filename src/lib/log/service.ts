import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { dish, mealLog, recipe, type LogSource, type Slot } from "@/db/schema";

export interface NewLog {
  userId: string;
  eatenOn: string;
  slot: Slot;
  source: LogSource;
  name: string;
  portion: number;
  rating?: number | null;
  recipeId?: number | null;
  placeId?: string | null;
  dishId?: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export async function insertLog(log: NewLog) {
  const [row] = await db.insert(mealLog).values(log).returning({ id: mealLog.id });
  return row.id;
}

/** Log a recipe at a portion size, using its per-serving nutrition. */
export async function logRecipe(args: {
  userId: string;
  eatenOn: string;
  slot: Slot;
  recipeId: number;
  portion: number;
  rating?: number | null;
}) {
  const [r] = await db.select().from(recipe).where(eq(recipe.id, args.recipeId)).limit(1);
  if (!r) throw new Error("Recipe not found");
  const p = args.portion;
  return insertLog({
    userId: args.userId,
    eatenOn: args.eatenOn,
    slot: args.slot,
    source: "recipe",
    name: r.name,
    portion: p,
    rating: args.rating ?? null,
    recipeId: r.id,
    kcal: Math.round(r.kcal * p),
    protein: Math.round(r.protein * p),
    carbs: Math.round(r.carbs * p),
    fat: Math.round(r.fat * p),
  });
}

export async function deleteLog(userId: string, id: string) {
  const [row] = await db
    .delete(mealLog)
    .where(and(eq(mealLog.id, id), eq(mealLog.userId, userId)))
    .returning({ dishId: mealLog.dishId });
  return row ?? null;
}


/** Find or create the dish at a place; store a nutrition estimate the first time. */
export async function upsertDish(args: {
  placeId: string;
  name: string;
  nameKey: string;
  userId: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}) {
  const [existing] = await db
    .select()
    .from(dish)
    .where(and(eq(dish.placeId, args.placeId), eq(dish.nameKey, args.nameKey)))
    .limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(dish)
    .values({
      placeId: args.placeId,
      name: args.name,
      nameKey: args.nameKey,
      kcal: args.kcal,
      protein: args.protein,
      carbs: args.carbs,
      fat: args.fat,
      createdBy: args.userId,
    })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [raced] = await db
    .select()
    .from(dish)
    .where(and(eq(dish.placeId, args.placeId), eq(dish.nameKey, args.nameKey)))
    .limit(1);
  return raced;
}

/** One rating per person per dish (or recipe) per day keeps ratings honest. */
export async function alreadyRatedToday(args: {
  userId: string;
  eatenOn: string;
  dishId?: string | null;
  recipeId?: number | null;
}) {
  const target = args.dishId
    ? eq(mealLog.dishId, args.dishId)
    : args.recipeId
      ? eq(mealLog.recipeId, args.recipeId)
      : null;
  if (!target) return false;
  const [row] = await db
    .select({ id: mealLog.id })
    .from(mealLog)
    .where(
      and(
        eq(mealLog.userId, args.userId),
        eq(mealLog.eatenOn, args.eatenOn),
        target,
        isNotNull(mealLog.rating),
      ),
    )
    .limit(1);
  return Boolean(row);
}
