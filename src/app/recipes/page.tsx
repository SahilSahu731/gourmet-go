import Link from "next/link";
import { Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import RecipeCard from "@/components/recipes/RecipeCard";
import {
  getRecipeCategories,
  RECIPE_SORTS,
  searchRecipes,
  type RecipeSort,
} from "@/lib/recipes";
import type { DietType } from "@/db/schema";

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

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const sort = (params.sort && params.sort in RECIPE_SORTS ? params.sort : "popular") as RecipeSort;
  const diet = DIETS.some((d) => d.value === params.diet) ? (params.diet as DietType) : undefined;
  const [{ rows, total, page, pages }, categories] = await Promise.all([
    searchRecipes({
      q: params.q?.trim() || undefined,
      category: params.category || undefined,
      diet,
      sort,
      page: Number(params.page) || 1,
    }),
    getRecipeCategories(),
  ]);

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      active
        ? "border-orange-500 bg-orange-500 text-white"
        : "border-white/10 bg-white/5 text-zinc-300 hover:border-orange-500/50 hover:text-white"
    }`;

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <section className="container mx-auto px-4 pt-32">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Recipes</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">
          {total} recipes with nutrition calculated from USDA data for every ingredient.
        </p>

        <form action="/recipes" className="mt-8 flex max-w-2xl gap-3">
          {params.category && <input type="hidden" name="category" value={params.category} />}
          {diet && <input type="hidden" name="diet" value={diet} />}
          {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
          <label className="relative flex-1">
            <span className="sr-only">Search recipes</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input
              name="q"
              defaultValue={params.q}
              placeholder="Search: chicken, curry, pancakes…"
              className="h-12 w-full rounded-full border border-white/10 bg-zinc-900 pl-12 pr-4 text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
            />
          </label>
          <button className="h-12 rounded-full bg-orange-500 px-6 font-semibold text-white hover:bg-orange-600">
            Search
          </button>
        </form>

        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Link href={hrefWith(params, { category: undefined })} className={chip(!params.category)}>
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.category}
                href={hrefWith(params, { category: c.category })}
                className={chip(params.category === c.category)}
              >
                {c.category}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-zinc-500">Diet</span>
            <Link href={hrefWith(params, { diet: undefined })} className={chip(!diet)}>
              Any
            </Link>
            {DIETS.map((d) => (
              <Link
                key={d.value}
                href={hrefWith(params, { diet: d.value })}
                className={chip(diet === d.value)}
              >
                {d.label}
              </Link>
            ))}
            <span className="ml-4 mr-1 text-sm text-zinc-500">Sort</span>
            {(Object.keys(RECIPE_SORTS) as RecipeSort[]).map((s) => (
              <Link
                key={s}
                href={hrefWith(params, { sort: s === "popular" ? undefined : s })}
                className={chip(sort === s)}
              >
                {RECIPE_SORTS[s]}
              </Link>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="mt-16 rounded-3xl border border-dashed border-white/10 p-12 text-center text-zinc-400">
            No recipes match that. Try a different search or clear the filters.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-4" aria-label="Pagination">
            {page > 1 && (
              <Link href={hrefWith(params, { page: String(page - 1) })} className={chip(false)}>
                ← Previous
              </Link>
            )}
            <span className="text-sm text-zinc-400">
              Page {page} of {pages}
            </span>
            {page < pages && (
              <Link href={hrefWith(params, { page: String(page + 1) })} className={chip(false)}>
                Next →
              </Link>
            )}
          </nav>
        )}
      </section>
    </main>
  );
}
