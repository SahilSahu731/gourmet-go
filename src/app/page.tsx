import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  MapPin,
  Star,
  Target,
  UtensilsCrossed,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import RecipeCard from "@/components/recipes/RecipeCard";
import { searchRecipes } from "@/lib/recipes";
import { getSession } from "@/lib/session";

const steps = [
  {
    icon: Target,
    title: "Tell us your goal",
    body: "Lose, maintain or gain. Diet type, how often you cook, where you live. About a minute.",
  },
  {
    icon: CalendarCheck,
    title: "Get today's plan",
    body: "Calorie and protein targets, split into meals. Each meal is a recipe to cook or a spot to eat nearby.",
  },
  {
    icon: Star,
    title: "Log it, rate it",
    body: "One tap tracks your day and rates the dish, which builds an honest guide to what's good near you.",
  },
];

export default async function Home() {
  const [session, highProtein] = await Promise.all([
    getSession(),
    searchRecipes({ sort: "protein", perPage: 8 }),
  ]);
  const primaryHref = session ? "/today" : "/sign-up";

  return (
    <main className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-40 pb-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.18),transparent_60%)]" />
        <div className="container relative mx-auto px-4 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-sm font-medium text-orange-300">
            <UtensilsCrossed className="h-4 w-4" /> Cook it or find it nearby
          </span>
          <h1 className="mx-auto mt-8 max-w-4xl text-5xl font-black leading-[1.05] tracking-tight text-white md:text-7xl">
            Your food plan for today, <span className="text-orange-500">sorted.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400 md:text-xl">
            A personal diet plan with real nutrition numbers that tells you what to cook, or
            where to eat around you when you don&apos;t feel like cooking.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href={primaryHref}
              className="inline-flex h-14 items-center gap-2 rounded-full bg-orange-500 px-8 text-lg font-bold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
            >
              {session ? "Open today's plan" : "Get my plan free"} <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-14 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 text-lg font-semibold text-white transition hover:bg-white/10"
            >
              <MapPin className="h-5 w-5 text-orange-400" /> Food spots near me
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="rounded-3xl border border-white/10 bg-zinc-900/50 p-8"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15">
                  <s.icon className="h-6 w-6 text-orange-400" />
                </span>
                <span className="text-sm font-bold text-zinc-500">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-xl font-bold text-white">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-zinc-400">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* High protein picks */}
      <section className="container mx-auto px-4 py-16">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-orange-500">
              <ChefHat className="h-4 w-4" /> Most protein per calorie
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white md:text-4xl">
              Recipes that work for your goals
            </h2>
          </div>
          <Link
            href="/recipes?sort=protein"
            className="hidden items-center gap-2 text-sm font-medium text-zinc-400 hover:text-orange-400 sm:flex"
          >
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {highProtein.rows.map((r) => (
            <RecipeCard key={r.id} recipe={r} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-24">
        <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-zinc-900 px-8 py-16 text-center md:px-20">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom,rgba(249,115,22,0.15),transparent_60%)]" />
          <h2 className="relative text-3xl font-bold text-white md:text-5xl">
            Stop wondering what to eat.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-zinc-400">
            Set your goal once. Every day you get a plan you can actually follow, at home or
            out.
          </p>
          <Link
            href={primaryHref}
            className="relative mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-orange-500 px-8 text-lg font-bold text-white hover:bg-orange-600"
          >
            {session ? "Open today's plan" : "Start in 60 seconds"} <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/5 py-12 text-center text-sm text-zinc-500">
        <div className="mb-3 flex items-center justify-center gap-2 text-zinc-300">
          <UtensilsCrossed className="h-5 w-5 text-orange-500" />
          <span className="font-bold">GourmetGo</span>
        </div>
        <p>
          Nutrition data: USDA FoodData Central · Recipes: TheMealDB · Places: ©
          OpenStreetMap contributors
        </p>
        <p className="mt-2">Nutrition values are estimates and not medical advice.</p>
      </footer>
    </main>
  );
}
