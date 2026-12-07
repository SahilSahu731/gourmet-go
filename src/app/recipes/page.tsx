import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Flame, Search, SearchX, Sparkles, UtensilsCrossed } from "lucide-react";
import Navbar from "@/components/Navbar";
import FoodThumb from "@/components/food/FoodThumb";
import { categoryImage } from "@/components/food/images";
import PageHero from "@/components/food/PageHero";
import DietBadge from "@/components/recipes/DietBadge";
import RecipeCard from "@/components/recipes/RecipeCard";
import {
  getRecipeCategories,
  RECIPE_SORTS,
  searchRecipes,
  type RecipeSort,
} from "@/lib/recipes";
import type { DietType } from "@/db/schema";
import { btn, page, segment, segmented } from "@/lib/ui";
import type { RecipeCardData } from "@/lib/recipes";

export const metadata = { title: "Recipes · GourmetGo" };

const DIETS: { value: DietType; label: string }[] = [
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "pescatarian", label: "Pescatarian" },
];

type Params = Record<string, string | undefined>;

function hrefWith(params: Params, patch: Params) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...patch, page: patch.page })) {
    if (v) next.set(k, v);
  }
  const s = next.toString();
  return s ? `/recipes?${s}` : "/recipes";
}

/** Large photo card for the top pick on the unfiltered first page. */
function FeatureCard({ recipe }: { recipe: RecipeCardData }) {
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="group relative col-span-full block min-h-[340px] overflow-hidden rounded-[30px] border border-white/10 bg-card sm:min-h-[420px] lg:col-span-2 lg:row-span-2"
    >
      {recipe.image && (
        <Image
          src={recipe.image}
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 600px"
          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em] text-primary-foreground shadow-[0_10px_30px_-8px_rgb(255_122_26/0.8)]">
        <Sparkles className="size-3.5" /> Top pick
      </span>
      <div className="absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8">
        <p className="type-subhead text-foreground/70">{[recipe.category, recipe.cuisine].filter(Boolean).join(" · ")}</p>
        <h2 className="mt-1 max-w-[18ch] font-display text-[clamp(1.75rem,3vw,2.75rem)] font-bold leading-[1.05] tracking-[-0.04em] text-balance">
          {recipe.name}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold tabular-nums backdrop-blur-md ring-1 ring-inset ring-white/10">
            <Flame className="size-4 text-tint" /> {Math.round(recipe.kcal)} kcal
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold tabular-nums backdrop-blur-md ring-1 ring-inset ring-white/10">
            <span className="size-2 rounded-full bg-protein" /> {Math.round(recipe.protein)} g protein
          </span>
          <DietBadge diet={recipe.diet} />
          <span className="ml-auto hidden size-11 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:translate-x-1 sm:flex">
            <ArrowRight className="size-5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const sort = (params.sort && params.sort in RECIPE_SORTS ? params.sort : "popular") as RecipeSort;
  const diet = DIETS.some((d) => d.value === params.diet) ? (params.diet as DietType) : undefined;
  const [{ rows, total, page: current, pages }, categories] = await Promise.all([
    searchRecipes({
      q: params.q?.trim() || undefined,
      category: params.category || undefined,
      diet,
      sort,
      page: Number(params.page) || 1,
    }),
    getRecipeCategories(),
  ]);

  const filtered = Boolean(params.q || params.category || diet || sort !== "popular");
  const featured = !filtered && current === 1 && rows.length >= 6 ? rows[0] : null;
  const gridRows = featured ? rows.slice(1) : rows;
  const photos = rows.map((r) => r.image).filter((x): x is string => Boolean(x)).slice(0, 10);

  return (
    <main className="min-h-screen pb-24">
      <Navbar backdrop={false} />
      <PageHero
        photos={photos}
        eyebrow="Recipe library"
        title="What are we"
        accent="cooking today?"
        sub={`${total.toLocaleString()} dishes from around the world, each with calories and macros worked out ingredient by ingredient.`}
      >
        <form action="/recipes" className="max-w-2xl" role="search">
          {params.category && <input type="hidden" name="category" value={params.category} />}
          {diet && <input type="hidden" name="diet" value={diet} />}
          {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
          <label className="relative flex items-center rounded-full border border-white/12 bg-black/55 p-1.5 pl-5 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl transition-colors focus-within:border-tint/60">
            <span className="sr-only">Search recipes</span>
            <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              name="q"
              type="search"
              defaultValue={params.q}
              placeholder="Butter chicken, pancakes, ramen…"
              enterKeyHint="search"
              className="h-12 min-w-0 flex-1 bg-transparent px-3 type-body text-foreground placeholder:text-[#7a7a7a] focus:outline-none"
            />
            <button type="submit" className={btn("primary", "md")}>
              Search
            </button>
          </label>
        </form>
      </PageHero>

      {/* Categories: picture tiles, one scrolling row */}
      <nav aria-label="Categories">
        <div className={`${page.wide} no-scrollbar flex gap-3 overflow-x-auto pb-2 pt-1`}>
          {[{ category: "", count: 0 }, ...categories].map((c, i) => {
            const active = (params.category ?? "") === c.category;
            return (
              <Link
                key={c.category || "all"}
                href={hrefWith(params, { category: c.category || undefined })}
                aria-current={active ? "true" : undefined}
                className="stagger group flex w-[84px] shrink-0 flex-col items-center gap-2"
                style={{ ["--i" as string]: Math.min(i, 10) }}
              >
                <span
                  className={`flex size-[72px] items-center justify-center rounded-[22px] transition-all duration-300 ${
                    active
                      ? "bg-[radial-gradient(circle_at_50%_30%,rgb(255_180_80/0.35),rgb(255_122_26/0.12))] ring-2 ring-tint shadow-[0_10px_30px_-10px_rgb(255_140_40/0.7)]"
                      : "bg-[#101011] ring-1 ring-inset ring-white/10 group-hover:-translate-y-1 group-hover:ring-white/25"
                  }`}
                >
                  {c.category ? (
                    <FoodThumb src={categoryImage(c.category)} className="size-14" imgClassName="object-contain drop-shadow-[0_6px_10px_rgb(0_0_0/0.6)] transition-transform duration-300 group-hover:scale-110" />
                  ) : (
                    <UtensilsCrossed className={`size-7 ${active ? "text-tint" : "text-muted-foreground"}`} />
                  )}
                </span>
                <span className={`truncate text-[13px] font-medium ${active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>
                  {c.category || "All"}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className={page.wide}>
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className={segmented} role="group" aria-label="Diet">
            <Link href={hrefWith(params, { diet: undefined })} className={segment(!diet)}>
              Any diet
            </Link>
            {DIETS.map((d) => (
              <Link key={d.value} href={hrefWith(params, { diet: d.value })} className={segment(diet === d.value)}>
                {d.label}
              </Link>
            ))}
          </div>
          <div className={segmented} role="group" aria-label="Sort">
            {(Object.keys(RECIPE_SORTS) as RecipeSort[]).map((s) => (
              <Link
                key={s}
                href={hrefWith(params, { sort: s === "popular" ? undefined : s })}
                className={segment(sort === s)}
              >
                {RECIPE_SORTS[s]}
              </Link>
            ))}
          </div>
        </div>

        {filtered && (
          <p className="mt-6 type-subhead text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{total.toLocaleString()}</span> recipe
            {total === 1 ? "" : "s"}
            {params.q && <> for “{params.q}”</>}
            {params.category && <> in {params.category}</>}
            {" · "}
            <Link href="/recipes" className="text-tint hover:underline">
              Clear
            </Link>
          </p>
        )}

        {rows.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-[28px] border border-dashed border-white/15 px-6 py-16 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-tint/10 text-tint">
              <SearchX className="size-8" strokeWidth={1.6} />
            </span>
            <p className="mt-4 type-headline">No recipes match that</p>
            <p className="mt-1 type-subhead text-muted-foreground">
              Try a different search, or clear the filters.
            </p>
            <Link href="/recipes" className={`${btn("secondary", "sm")} mt-5`}>
              Clear filters
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {featured && <FeatureCard recipe={featured} />}
            {gridRows.map((r, i) => (
              <div key={r.id} className="stagger" style={{ ["--i" as string]: Math.min(i, 12) }}>
                <RecipeCard recipe={r} />
              </div>
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
            {current > 1 ? (
              <Link href={hrefWith(params, { page: String(current - 1) })} className={btn("secondary", "sm")}>
                <ChevronLeft /> Previous
              </Link>
            ) : (
              <span className="w-[108px]" />
            )}
            <span className="min-w-28 text-center type-subhead tabular-nums text-muted-foreground">
              Page {current} of {pages}
            </span>
            {current < pages ? (
              <Link href={hrefWith(params, { page: String(current + 1) })} className={btn("secondary", "sm")}>
                Next <ChevronRight />
              </Link>
            ) : (
              <span className="w-[108px]" />
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
