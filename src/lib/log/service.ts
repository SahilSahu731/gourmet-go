import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { mealLog, recipe, type LogSource, type Slot } from "@/db/schema";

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

