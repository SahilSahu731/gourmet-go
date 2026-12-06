"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { getOrCreatePlan, regeneratePlan, swapMeal } from "@/lib/plan/service";
import { deleteLog, logRecipe } from "@/lib/log/service";

export async function regeneratePlanAction() {
  const { profile } = await requireProfile();
  await regeneratePlan(profile, await userToday());
  revalidatePath("/today");
}

const swapSchema = z.object({
  position: z.coerce.number().int().min(0).max(5),
  mode: z.enum(["cook", "eat_out"]),
});

export async function swapMealAction(formData: FormData) {
  const { profile } = await requireProfile();
  const { position, mode } = swapSchema.parse({
    position: formData.get("position"),
    mode: formData.get("mode"),
  });
  await swapMeal(profile, await userToday(), position, mode);
  revalidatePath("/today");
}

/** "I ate it" on a planned recipe: logs the planned portion. */
export async function logPlannedMealAction(formData: FormData) {
  const { user, profile } = await requireProfile();
  const position = z.coerce.number().int().min(0).max(5).parse(formData.get("position"));
  const today = await userToday();
  const { items } = await getOrCreatePlan(profile, today);
  const item = items.find((i) => i.position === position);
  if (!item?.recipeId) return;
  await logRecipe({
    userId: user.id,
    eatenOn: today,
    slot: item.slot,
    recipeId: item.recipeId,
    portion: item.portion,
  });
  revalidatePath("/today");
}

export async function deleteLogAction(formData: FormData) {
  const { user } = await requireProfile();
  const id = z.string().uuid().parse(formData.get("id"));
  await deleteLog(user.id, id);
  revalidatePath("/today");
}
