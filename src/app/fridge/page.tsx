import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock, Flame, Refrigerator, UtensilsCrossed } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import PageHero from "@/components/food/PageHero";
import AddAllToListButton from "@/components/kitchen/AddAllToListButton";
import FridgePicker from "@/components/kitchen/FridgePicker";
import DietBadge from "@/components/recipes/DietBadge";
import type { DietType } from "@/db/schema";
import { ingredientEmoji, ingredientLabel } from "@/lib/kitchen/emoji";
import { matchPantry, type PantryMatch } from "@/lib/kitchen/pantry";
import { dietFilter, pantryData, type PantryCard } from "@/lib/kitchen/service";
import { getFoodPhotos } from "@/lib/photos";
import { page } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Fridge Raid: cook with what you have · GourmetGo",
  description: "Tick what's in your kitchen. Get recipes ranked by how little you'd need to buy, with real nutrition.",
};

const DIETS = new Set<DietType>(["any", "vegetarian", "vegan", "pescatarian"]);
const PRESETS: { label: string; have: string[] }[] = [
  { label: "Breakfast basics", have: ["egg", "milk", "bread", "butter"] },
  { label: "Chicken night", have: ["chicken", "onion", "garlic", "rice"] },
  { label: "Pasta pantry", have: ["pasta", "canned tomato", "garlic", "parmesan"] },
  { label: "Veg & beans", have: ["chickpea", "spinach", "onion", "tomato"] },
];

function MatchCard({ m }: { m: PantryMatch<PantryCard> }) {
  const r = m.data;
  const ready = m.missing.length === 0;
  return (
    <article className="surface group flex h-full flex-col overflow-hidden rounded-[26px] p-2 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-white/20">
      <Link href={`/recipes/${r.id}`} className="relative block aspect-[16/10] overflow-hidden rounded-[20px] bg-fill">
        {r.image ? (
          <Image src={r.image} alt="" fill sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <span className="flex h-full items-center justify-center">
            <UtensilsCrossed className="size-8 text-muted-foreground" />
          </span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold backdrop-blur-md ${
            ready ? "bg-success text-black" : "bg-black/65 text-foreground ring-1 ring-inset ring-white/15"
          }`}
        >
          {ready ? (
            <>
              <Check className="size-3.5" strokeWidth={3} /> Cook it now
            </>
          ) : (
            `Need ${m.missing.length} more`
          )}
        </span>
        {/* Match meter */}
        <span className="absolute inset-x-3 bottom-3 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round(m.score * 100)}%` }} />
          </span>
          <span className="text-[12px] font-semibold tabular-nums">{Math.round(m.score * 100)}%</span>
        </span>
      </Link>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <Link href={`/recipes/${r.id}`} className="font-display text-[18px] font-bold leading-snug tracking-[-0.02em] hover:text-tint">
          {r.name}
        </Link>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 type-footnote tabular-nums text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Flame className="size-3.5 text-tint" /> {Math.round(r.kcal)} kcal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-protein" /> {Math.round(r.protein)} g protein
          </span>
          {r.minutes && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {r.minutes} min
            </span>
          )}
          <DietBadge diet={r.diet} />
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Ingredients">
          {m.have.map((k) => (
            <li key={`h-${k}`} className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[12px] font-medium text-success ring-1 ring-inset ring-success/20">
              <Check className="size-3" strokeWidth={3} /> {k}
            </li>
          ))}
          {m.missing.map((k) => (
            <li key={`m-${k}`} className="inline-flex items-center rounded-full border border-dashed border-white/20 px-2.5 py-1 text-[12px] text-muted-foreground">
              + {k}
            </li>
          ))}
        </ul>
        {!ready && (
          <div className="mt-auto pt-4">
            <AddAllToListButton items={m.missing.map((name) => ({ name: ingredientLabel(name), measure: `for ${r.name}` }))} label="Add missing to list" variant="tinted" />
          </div>
        )}
      </div>
    </article>
  );
}

async function load() {
  try {
    return await pantryData();
  } catch {
    return null;
  }
}

export default async function FridgePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [data, photos] = await Promise.all([load(), getFoodPhotos(10, 2)]);
  const keys = data?.keys.map(([k]) => k) ?? [];
  const known = new Set(keys);
  const selected = [...new Set((sp.have ?? "").split(",").map((s) => s.trim().toLowerCase()))].filter((k) => known.has(k)).slice(0, 30);
  const diet = DIETS.has(sp.diet as DietType) ? (sp.diet as DietType) : "any";
  const basics = sp.basics !== "0";

  const matches = data && selected.length ? matchPantry(dietFilter(data.recipes, diet), selected, { basics, limit: 36 }) : [];
  const ready = matches.filter((m) => m.missing.length === 0);
  const almost = matches.filter((m) => m.missing.length > 0);

  return (
    <main className="min-h-screen">
      <Navbar backdrop={false} />
      <PageHero
        photos={photos}
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <Refrigerator className="size-4" /> Fridge Raid
          </span>
        }
        title="Cook with what"
        accent="you've got."
        sub={`Tick what's in your kitchen. We check every ingredient of ${data?.recipes.length ?? 800}+ recipes and rank them by how little you'd need to buy.`}
      />

      <div className={`${page.wide} pb-24`}>
        {data ? (
          <FridgePicker keys={keys} selected={selected} diet={diet} basics={basics} />
        ) : (
          <p className="surface rounded-[24px] p-6 type-callout text-muted-foreground">The recipe library is offline right now. Try again in a minute.</p>
        )}

        {data && selected.length === 0 && (
          <section className="mt-12">
            <p className="type-eyebrow text-muted-foreground">Or start from a classic fridge</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PRESETS.map((p) => (
                <Link
                  key={p.label}
                  href={`/fridge?have=${p.have.map(encodeURIComponent).join(",")}`}
                  scroll={false}
                  className="surface group rounded-[24px] p-5 transition-colors hover:border-tint/40"
                >
                  <p className="text-[26px] tracking-[0.15em]" aria-hidden>
                    {p.have.map(ingredientEmoji).join("")}
                  </p>
                  <p className="mt-3 type-headline group-hover:text-tint">{p.label}</p>
                  <p className="mt-1 type-footnote text-muted-foreground">{p.have.join(" · ")}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {selected.length > 0 && (
          <section className="mt-14" aria-live="polite">
            {matches.length === 0 ? (
              <div className="rounded-[26px] border border-dashed border-white/15 px-6 py-14 text-center">
                <p className="type-headline">No recipes use that combination</p>
                <p className="mt-1 type-subhead text-muted-foreground">Try adding a staple like onion, garlic or rice.</p>
              </div>
            ) : (
              <>
                {ready.length > 0 && (
                  <>
                    <h2 className="type-title1">
                      Cook now <span className="text-gradient-brand tabular-nums">{ready.length}</span>
                    </h2>
                    <p className="mt-2 type-subhead text-muted-foreground">You have every ingredient that matters. Spices not counted.</p>
                    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {ready.map((m) => (
                        <li key={m.id}>
                          <MatchCard m={m} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {almost.length > 0 && (
                  <div className={ready.length ? "mt-16" : ""}>
                    <h2 className="type-title1">Almost there</h2>
                    <p className="mt-2 type-subhead text-muted-foreground">Fewest missing ingredients first. Add what you need to your shopping list in one tap.</p>
                    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {almost.map((m) => (
                        <li key={m.id}>
                          <MatchCard m={m} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}
