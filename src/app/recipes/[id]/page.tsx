import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft, Clock, Flame, Info, Plus, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import ShareButton from "@/components/ShareButton";
import CookSteps from "@/components/recipes/CookSteps";
import IngredientChecklist from "@/components/recipes/IngredientChecklist";
import RecipeCard from "@/components/recipes/RecipeCard";
import DietBadge from "@/components/recipes/DietBadge";
import { getRecipe, getRelatedRecipes, instructionSteps } from "@/lib/recipes";
import { getProfile, getSession } from "@/lib/session";
import { btn, page } from "@/lib/ui";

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
    { label: "Calories", value: Math.round(recipe.kcal), unit: "kcal", target: profile?.targetKcal, color: "var(--energy)" },
    { label: "Protein", value: Math.round(recipe.protein), unit: "g", target: profile?.targetProtein, color: "var(--protein)" },
    { label: "Carbs", value: Math.round(recipe.carbs), unit: "g", target: profile?.targetCarbs, color: "var(--carbs)" },
    { label: "Fat", value: Math.round(recipe.fat), unit: "g", target: profile?.targetFat, color: "var(--fat)" },
  ];
  const eyebrow = [recipe.category, recipe.cuisine].filter(Boolean).join(" · ");

  const heroChip =
    "inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3.5 py-1.5 text-sm font-medium tabular-nums backdrop-blur-md ring-1 ring-inset ring-white/12";

  return (
    <main className="min-h-screen pb-24">
      <Navbar backdrop={false} />

      {/* ---------- Immersive photo header ---------- */}
      <section className="relative isolate -mt-(--nav-h) flex min-h-[78svh] items-end overflow-hidden pt-[calc(var(--nav-h)+2rem)] sm:min-h-[82svh]">
        <div aria-hidden className="absolute inset-0 -z-10">
          {recipe.image && (
            <Image
              src={recipe.image}
              alt=""
              fill
              priority
              sizes="100vw"
              className="hero-zoom object-cover"
            />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#000_2%,rgb(0_0_0/0.7)_35%,rgb(0_0_0/0.15)_70%,rgb(0_0_0/0.55)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.75),transparent_65%)]" />
          <div className="grain absolute inset-0" />
        </div>

        <div className={`${page.wide} grid w-full items-end gap-8 pb-10 sm:pb-14 lg:grid-cols-[1fr_340px]`}>
          <div>
            <Link
              href="/recipes"
              className="rise inline-flex items-center gap-1 rounded-full bg-black/50 py-1.5 pl-2 pr-4 type-subhead backdrop-blur-md ring-1 ring-inset ring-white/12 transition-colors hover:bg-black/70"
            >
              <ChevronLeft className="size-4" /> All recipes
            </Link>
            {eyebrow && (
              <p className="rise mt-6 type-eyebrow text-tint" style={{ animationDelay: "40ms" }}>
                {eyebrow}
              </p>
            )}
            <h1
              className="rise mt-3 max-w-4xl type-display text-balance [text-shadow:0_4px_40px_rgb(0_0_0/0.6)]"
              style={{ animationDelay: "80ms" }}
            >
              {recipe.name}
            </h1>
            <div className="rise mt-5 flex flex-wrap items-center gap-2" style={{ animationDelay: "120ms" }}>
              <span className={heroChip}>
                <Flame className="size-4 text-tint" aria-hidden />
                {approx && "≈"}
                {Math.round(recipe.kcal)} kcal
              </span>
              <span className={heroChip}>
                <span className="size-2 rounded-full bg-protein" aria-hidden /> {Math.round(recipe.protein)} g protein
              </span>
              {recipe.minutes && (
                <span className={heroChip}>
                  <Clock className="size-4 text-muted-foreground" aria-hidden /> {recipe.minutes} min
                </span>
              )}
              <span className={heroChip}>
                <Users className="size-4 text-muted-foreground" aria-hidden /> Serves {recipe.servings}
              </span>
              <DietBadge diet={recipe.diet} />
            </div>
            <div className="rise mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "160ms" }}>
              {session ? (
                <Link href={`/log?recipe=${recipe.id}`} className={btn("primary", "lg")}>
                  <Plus strokeWidth={2.5} /> I ate this
                </Link>
              ) : (
                <Link href={`/sign-up?next=/recipes/${recipe.id}`} className={btn("primary", "lg")}>
                  See how this fits your goals
                </Link>
              )}
              <ShareButton title={recipe.name} url={pageUrl} />
            </div>
          </div>

          {/* Nutrition card floating over the photo */}
          <div
            className="rise rounded-[26px] border border-white/12 bg-black/55 p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur-2xl"
            style={{ animationDelay: "220ms" }}
          >
            <p className="type-eyebrow text-muted-foreground">Per serving</p>
            <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4">
              {macros.map((m) => {
                const pct = m.target ? Math.min(100, (m.value / m.target) * 100) : null;
                return (
                  <div key={m.label}>
                    <div className="flex items-center gap-1.5 type-caption font-semibold uppercase tracking-wide text-muted-foreground">
                      <span className="size-2 rounded-full" style={{ background: m.color }} aria-hidden />
                      {m.label}
                    </div>
                    <div className="mt-1 font-display text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums">
                      {approx && "≈"}
                      {m.value}
                      <span className="ml-1 text-sm font-medium tracking-normal text-muted-foreground">{m.unit}</span>
                    </div>
                    {pct !== null && m.target ? (
                      <>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                          <div className="bar-progress h-full rounded-full" style={{ width: `${pct}%`, background: m.color }} />
                        </div>
                        <div className="mt-1 type-caption tabular-nums text-muted-foreground">
                          {Math.round((m.value / m.target) * 100)}% of your day
                        </div>
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="mt-4 flex gap-2 border-t border-white/10 pt-3.5 type-caption text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              USDA data for {Math.round(recipe.nutritionCoverage * 100)}% of ingredients. A guide, not medical advice.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Ingredients + method ---------- */}
      <div className={`${page.wide} mt-8 grid gap-12 lg:grid-cols-[380px_1fr] lg:gap-16`}>
        <aside className="lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start" aria-labelledby="ingredients">
          <p className="type-eyebrow text-tint">Shopping & prep</p>
          <h2 id="ingredients" className="mt-2 type-title1">
            Ingredients
          </h2>
          <p className="mt-1.5 mb-5 type-subhead text-muted-foreground">
            Tap to tick off, or <span className="text-tint">+</span> to add to your shopping list.
          </p>
          <IngredientChecklist
            items={recipe.ingredients.map((i) => ({ position: i.position, name: i.name, measure: i.measure, grams: i.grams }))}
          />
        </aside>

        <div className="min-w-0 space-y-14">
          <section aria-labelledby="method">
            <p className="type-eyebrow text-tint">Let&apos;s cook</p>
            <h2 id="method" className="mt-2 type-title1">
              Method
            </h2>
            <p className="mt-1.5 mb-6 type-subhead text-muted-foreground">Tap a step when it&apos;s done.</p>
            {steps.length ? (
              <CookSteps steps={steps} />
            ) : (
              <p className="type-body text-muted-foreground">No written method for this recipe.</p>
            )}
          </section>

          {video && (
            <section aria-labelledby="video">
              <h2 id="video" className="type-title2">
                Watch it made
              </h2>
              <div className="mt-5 aspect-video overflow-hidden rounded-[24px] border border-white/10 bg-fill">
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
      </div>

      {related.length > 0 && (
        <section className={`${page.wide} mt-24`} aria-labelledby="related">
          <p className="type-eyebrow text-tint">Keep exploring</p>
          <h2 id="related" className="mt-2 type-title1">
            More {recipe.category?.toLowerCase()} dishes
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {related.map((r, i) => (
              <div key={r.id} className="stagger" style={{ ["--i" as string]: i }}>
                <RecipeCard recipe={r} />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
