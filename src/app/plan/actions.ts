"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays, isISODate } from "@/lib/dates";
import { setMealRecipe, swapMeal } from "@/lib/plan/service";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";

const schema = z.object({
  date: z.string(),
  position: z.number().int().min(0).max(5),
  /** A recipe to use, or null to let the planner surprise you. */
  recipeId: z.number().int().positive().nullable(),
});

export async function chooseMealAction(input: z.input<typeof schema>): Promise<{ ok: boolean; error?: string }> {
  const { profile } = await requireProfile();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Something went wrong." };
  const { date, position, recipeId } = parsed.data;
  const today = await userToday();
  if (!isISODate(date) || date < today || date > addDays(today, 6)) return { ok: false, error: "That day can't be changed." };

  if (recipeId === null) {
    await swapMeal(profile, date, position, "cook");
  } else if (!(await setMealRecipe(profile, date, position, recipeId))) {
    return { ok: false, error: "That recipe doesn't fit your diet." };
  }
  revalidatePath("/today");
  revalidatePath("/week");
  return { ok: true };
}
