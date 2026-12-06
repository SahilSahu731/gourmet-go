import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { profile } from "@/db/schema";

/** Current session or null. Cached per request. */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Current user or redirect to sign-in. */
export async function requireUser(returnTo?: string) {
  const session = await getSession();
  if (!session) {
    const next = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/sign-in${next}`);
  }
  return session.user;
}

export const getProfile = cache(async (userId: string) => {
  const rows = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  return rows[0] ?? null;
});

/** Current user with a completed profile, or redirect to onboarding. */
export async function requireProfile(returnTo?: string) {
  const user = await requireUser(returnTo);
  const p = await getProfile(user.id);
  if (!p) redirect("/onboarding");
  return { user, profile: p };
}
