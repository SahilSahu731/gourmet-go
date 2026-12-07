"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { addDays, isISODate } from "@/lib/dates";
import { regeneratePlan } from "@/lib/plan/service";

/** Only the visible week can be changed. */
async function weekDate(raw: FormDataEntryValue | null) {
  const date = String(raw ?? "");
  const today = await userToday();
  if (!isISODate(date) || date < today || date > addDays(today, 6)) throw new Error("Day out of range");
  return { date, today };
}

export async function regenerateDayAction(formData: FormData) {
  const { profile } = await requireProfile();
  const { date, today } = await weekDate(formData.get("date"));
  await regeneratePlan(profile, date);
  revalidatePath("/week");
  if (date === today) revalidatePath("/today");
}
