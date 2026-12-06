import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ChefHat,
  Info,
  PlayCircle,
  Plus,
  Users,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import ShareButton from "@/components/ShareButton";
import AddToShoppingListButton from "@/components/AddToShoppingListButton";
import RecipeCard from "@/components/recipes/RecipeCard";
import DietBadge from "@/components/recipes/DietBadge";
import { getRecipe, getRelatedRecipes, instructionSteps } from "@/lib/recipes";
import { getProfile, getSession } from "@/lib/session";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const recipe = await getRecipe(Number((await params).id));
  return { title: recipe ? `${recipe.name} · GourmetGo` : "Recipe · GourmetGo" };
}

function youtubeId(url: string | null) {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  const [related, session, h] = await Promise.all([
    getRelatedRecipes(recipe.id, recipe.category),
    getSession(),
    headers(),
  ]);
  const profile = session ? await getProfile(session.user.id) : null;
  const steps = instructionSteps(recipe.instructions);
  const video = youtubeId(recipe.youtube);
  const approx = recipe.nutritionCoverage < 0.8;
  const pageUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/recipes/${recipe.id}`;

  const macros = [
    { label: "Calories", value: Math.round(recipe.kcal), unit: "kcal", target: profile?.targetKcal },
    { label: "Protein", value: Math.round(recipe.protein), unit: "g", target: profile?.targetProtein },
    { label: "Carbs", value: Math.round(recipe.carbs), unit: "g", target: profile?.targetCarbs },
    { label: "Fat", value: Math.round(recipe.fat), unit: "g", target: profile?.targetFat },
  ];

  return (
    <main className="min-h-screen pb-24">
      <Navbar />

      <div className="relative h-[60vh] min-h-[420px] w-full overflow-hidden">
        {recipe.image && (
          <Image
            src={recipe.image}
            alt={recipe.name}
            fill
            priority
            className="object-cover brightness-50"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/30 to-black/40" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="container mx-auto max-w-6xl px-4 pb-10">
            <Link
              href="/recipes"
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur-md hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" /> All recipes
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {recipe.category && (
                <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  {recipe.category}
                </span>
              )}
              {recipe.cuisine && (
                <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-white">
                  {recipe.cuisine}
                </span>
              )}
              <DietBadge diet={recipe.diet} />
            </div>
            <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight tracking-tight text-white md:text-6xl">
              {recipe.name}
            </h1>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {session ? (
                <Link
                  href={`/log?recipe=${recipe.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 font-semibold text-white hover:bg-orange-600"
                >
                  <Plus className="h-4 w-4" /> I ate this
                </Link>
              ) : (
                <Link
                  href={`/sign-up?next=/recipes/${recipe.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 font-semibold text-white hover:bg-orange-600"
                >
                  See how this fits your goals
                </Link>
              )}
              <ShareButton title={recipe.name} url={pageUrl} />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto mt-12 grid max-w-6xl gap-12 px-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-12">
          <section>
            <h2 className="mb-6 flex items-center gap-3 text-2xl font-bold">
              <ChefHat className="h-6 w-6 text-orange-500" /> Method
            </h2>
            {steps.length ? (
              <ol className="space-y-6">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 font-bold text-orange-500">
                      {i + 1}
                    </span>
                    <p className="pt-1.5 text-lg leading-relaxed text-zinc-300">{step}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-zinc-400">No written method for this recipe.</p>
            )}
          </section>

          {video && (
            <section>
              <h2 className="mb-6 flex items-center gap-3 text-2xl font-bold">
                <PlayCircle className="h-6 w-6 text-red-500" /> Watch it made
              </h2>
              <div className="aspect-video overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video}`}
                  title={`${recipe.name} video`}
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="h-full w-full"
                />
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Per serving</h2>
              <span className="inline-flex items-center gap-1 text-sm text-zinc-400">
                <Users className="h-4 w-4" /> serves ≈{recipe.servings}
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {macros.map((m) => (
                <div key={m.label} className="rounded-2xl bg-white/5 p-4">
                  <div className="text-2xl font-black text-white">
                    {approx && "≈"}
                    {m.value}
                    <span className="ml-1 text-sm font-medium text-zinc-400">{m.unit}</span>
                  </div>
                  <div className="text-xs uppercase tracking-wider text-zinc-500">{m.label}</div>
                  {m.target ? (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-orange-500"
                          style={{ width: `${Math.min(100, (m.value / m.target) * 100)}%` }}
                        />
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400">
                        {Math.round((m.value / m.target) * 100)}% of your day
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <p className="mt-4 flex gap-2 text-xs leading-relaxed text-zinc-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Calculated from USDA data for {Math.round(recipe.nutritionCoverage * 100)}% of the
              ingredients. Servings are estimated. Treat these numbers as a guide, not medical
              advice.
            </p>
          </section>

          <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-bold">
              Ingredients{" "}
              <span className="text-sm font-normal text-zinc-500">({recipe.ingredients.length})</span>
            </h2>
            <ul className="mt-4 divide-y divide-white/5">
              {recipe.ingredients.map((ing) => (
                <li key={ing.position} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-zinc-200">{ing.name}</div>
                    <div className="text-xs text-zinc-500">
                      {ing.measure}
                      {ing.grams !== null && ing.grams > 0 && !/\dg\b/i.test(ing.measure) && (
                        <span> · ≈{Math.round(ing.grams)} g</span>
                      )}
                    </div>
                  </div>
                  <AddToShoppingListButton ingredient={ing.name} measure={ing.measure} />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container mx-auto mt-20 max-w-6xl px-4">
          <h2 className="mb-6 text-2xl font-bold">More {recipe.category?.toLowerCase()}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
