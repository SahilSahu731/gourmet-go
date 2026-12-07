/** Canonical site URL: NEXT_PUBLIC_SITE_URL, else Vercel's production URL, else localhost. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.BETTER_AUTH_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const SITE = {
  name: "GourmetGo",
  title: "GourmetGo · Eat for your goal",
  description:
    "A daily meal plan built around your calorie and protein targets, 800+ recipes with real USDA nutrition, a week planner with one grocery list, and Fridge Raid to cook with what you have.",
};
