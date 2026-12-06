"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { mealPlan, profile } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { profileSchema } from "@/lib/plan/profile-schema";
import { computeTargets } from "@/lib/plan/targets";
import { and, eq, gte } from "drizzle-orm";
import { userToday } from "@/lib/user-date";

export type SaveProfileResult = { ok: true } | { ok: false; error: string };

export async function saveProfile(input: unknown): Promise<SaveProfileResult> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some answers look off. Check the highlighted values." };
  }
  const data = parsed.data;
  const t = computeTargets(data);
  const values = {
    ...data,
    lat: data.lat ?? null,
    lng: data.lng ?? null,
    localityName: data.localityName || null,
    targetKcal: t.kcal,
    targetProtein: t.protein,
    targetCarbs: t.carbs,
    targetFat: t.fat,
  };
  await db
    .insert(profile)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profile.userId, set: values });

  // Targets changed, so plans from today onward are stale: regenerate on next visit.
  await db
    .delete(mealPlan)
    .where(and(eq(mealPlan.userId, user.id), gte(mealPlan.date, await userToday())));

  revalidatePath("/", "layout");
  return { ok: true };
}
