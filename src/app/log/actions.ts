"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { place, recipe } from "@/db/schema";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { addDays, isISODate } from "@/lib/dates";
import { alreadyRatedToday, insertLog, upsertDish } from "@/lib/log/service";
import { dishKey } from "@/lib/log/dish-key";

const slot = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const rating = z.number().int().min(1).max(5).nullable().optional();
const portion = z.number().min(0.25).max(4);
const macro = (max: number) => z.number().min(0).max(max);

const schema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("recipe"),
    slot,
    rating,
    portion,
    recipeId: z.number().int().positive(),
    eatenOn: z.string().optional(),
  }),
  z.object({
    source: z.literal("place"),
    slot,
    rating,
    portion,
    placeId: z.string().uuid(),
    dishName: z.string().trim().min(2).max(80),
    /** Nutrition for one regular portion: from a similar recipe or typed in. */
    kcal: macro(3000),
    protein: macro(300),
    carbs: macro(500),
    fat: macro(300),
    eatenOn: z.string().optional(),
  }),
  z.object({
    source: z.literal("custom"),
    slot,
    portion,
    name: z.string().trim().min(2).max(80),
    kcal: macro(3000),
    protein: macro(300),
    carbs: macro(500),
    fat: macro(300),
    eatenOn: z.string().optional(),
  }),
]);

export type LogInput = z.input<typeof schema>;
export type LogResult = { ok: true; ratingIgnored: boolean } | { ok: false; error: string };

export async function logMealAction(input: LogInput): Promise<LogResult> {
  const { user } = await requireProfile();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Something's missing. Check the form." };
  const d = parsed.data;

  // Allow logging for today or the past 7 days only.
  const today = await userToday();
  const eatenOn =
    d.eatenOn && isISODate(d.eatenOn) && d.eatenOn <= today && d.eatenOn >= addDays(today, -7)
      ? d.eatenOn
      : today;
  const r = (n: number) => Math.round(n);

  if (d.source === "recipe") {
    const [rec] = await db.select().from(recipe).where(eq(recipe.id, d.recipeId)).limit(1);
    if (!rec) return { ok: false, error: "That recipe no longer exists." };
    const rated = d.rating ? await alreadyRatedToday({ userId: user.id, eatenOn, recipeId: rec.id }) : false;
    await insertLog({
      userId: user.id,
      eatenOn,
      slot: d.slot,
      source: "recipe",
      name: rec.name,
      portion: d.portion,
      rating: rated ? null : (d.rating ?? null),
      recipeId: rec.id,
      kcal: r(rec.kcal * d.portion),
      protein: r(rec.protein * d.portion),
      carbs: r(rec.carbs * d.portion),
      fat: r(rec.fat * d.portion),
    });
    revalidatePath("/today");
    return { ok: true, ratingIgnored: rated };
  }

  if (d.source === "place") {
    const [pl] = await db.select({ id: place.id }).from(place).where(eq(place.id, d.placeId)).limit(1);
    if (!pl) return { ok: false, error: "That place no longer exists." };
    const dishRow = await upsertDish({
      placeId: pl.id,
      name: d.dishName,
      nameKey: dishKey(d.dishName),
      userId: user.id,
      kcal: d.kcal,
      protein: d.protein,
      carbs: d.carbs,
      fat: d.fat,
    });
    const rated = d.rating ? await alreadyRatedToday({ userId: user.id, eatenOn, dishId: dishRow.id }) : false;
    await insertLog({
      userId: user.id,
      eatenOn,
      slot: d.slot,
      source: "place",
      name: dishRow.name,
      portion: d.portion,
      rating: rated ? null : (d.rating ?? null),
      placeId: pl.id,
      dishId: dishRow.id,
      kcal: r(d.kcal * d.portion),
      protein: r(d.protein * d.portion),
      carbs: r(d.carbs * d.portion),
      fat: r(d.fat * d.portion),
    });
    revalidatePath("/today");
    revalidatePath(`/places/${pl.id}`);
    return { ok: true, ratingIgnored: rated };
  }

  await insertLog({
    userId: user.id,
    eatenOn,
    slot: d.slot,
    source: "custom",
    name: d.name,
    portion: d.portion,
    kcal: r(d.kcal * d.portion),
    protein: r(d.protein * d.portion),
    carbs: r(d.carbs * d.portion),
    fat: r(d.fat * d.portion),
  });
  revalidatePath("/today");
  return { ok: true, ratingIgnored: false };
}
