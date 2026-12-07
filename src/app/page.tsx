import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import { LogoMark } from "@/components/Logo";
import Hero from "@/components/landing/Hero";
import {
  FlaskGlyph,
  FridgeGlyph,
  GlyphTile,
  PanGlyph,
  PlateGlyph,
  PulseGlyph,
  SparkGlyph,
  TargetGlyph,
  TickGlyph,
  TrailArrow,
  WeekGlyph,
} from "@/components/landing/glyphs";
import { CountUp, Reveal, SpotlightGroup } from "@/components/landing/motion";
import DayRings from "@/components/today/DayRings";
import table from "@/data/ingredients.json";
import { ingredientEmoji } from "@/lib/kitchen/emoji";
import { analyse } from "@/lib/kitchen/lab";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { searchRecipes, type RecipeCardData } from "@/lib/recipes";
import { arrowPill, btn, page } from "@/lib/ui";

/** Static, refreshed hourly so recipe counts and photos stay current. */
export const revalidate = 3600;

const FOOD_COUNT = Object.keys(table.foods).length;
const LAB_SAMPLE = analyse("200g chicken breast\n1 tbsp olive oil\n1 cup rice", table as IngredientTable);
const ALIAS_COUNT = Object.keys(table.aliases).length;

function SectionHead({ eyebrow, title, accent, body, align = "center" }: { eyebrow: string; title: string; accent?: string; body?: string; align?: "center" | "left" }) {
  const center = align === "center";
  return (
    <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <span className="inline-flex items-center gap-2 type-eyebrow text-tint">
        <span className="h-px w-6 bg-gradient-to-r from-transparent to-tint" aria-hidden />
        {eyebrow}
        {center && <span className="h-px w-6 bg-gradient-to-l from-transparent to-tint" aria-hidden />}
      </span>
      <h2 className="mt-5 type-display text-balance">
        {title} {accent && <span className="text-gradient-brand">{accent}</span>}
      </h2>
      {body && <p className={`mt-5 max-w-[52ch] type-callout text-muted-foreground ${center ? "mx-auto" : ""}`}>{body}</p>}
    </Reveal>
  );
}

function DishTile({ r }: { r: RecipeCardData }) {
  return (
    <Link href={`/recipes/${r.id}`} className="group relative block h-[260px] w-[210px] shrink-0 overflow-hidden rounded-[26px] border border-white/[0.08] bg-card sm:w-[230px]">
      {r.image && <Image src={r.image} alt="" fill sizes="230px" className="object-cover transition-transform duration-700 ease-out group-hover:scale-110" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
      <div className="absolute inset-x-4 bottom-4">
        <p className="line-clamp-2 font-display text-lg font-bold leading-tight tracking-[-0.02em] transition-colors group-hover:text-tint">{r.name}</p>
        <p className="mt-2 flex gap-3 text-xs tabular-nums">
          <span className="text-tint">{Math.round(r.kcal)} kcal</span>
          <span className="text-protein">{Math.round(r.protein)} g protein</span>
        </p>
      </div>
    </Link>
  );
}

/** Recipes are the backdrop, not the point: never let a database hiccup break the landing page. */
async function loadRecipes() {
  try {
    const r = await searchRecipes({ sort: "protein", perPage: 16 });
    return { rows: r.rows.filter((x) => x.image), total: r.total };
  } catch {
    return { rows: [], total: 0 };
  }
}

/** Bento tile shell. */
function Tile({ href, glyph, kicker, title, body, cta, className = "", children }: { href: string; glyph: React.ReactNode; kicker: string; title: string; body: string; cta: string; className?: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      data-spotlight
      className={`spotlight group relative flex flex-col overflow-hidden rounded-[30px] border border-white/[0.08] bg-[linear-gradient(180deg,#0f0f10,#080808)] p-6 transition-colors hover:border-white/15 sm:p-7 ${className}`}
    >
      <div className="relative z-10 flex items-center gap-4">
        <GlyphTile>{glyph}</GlyphTile>
        <span className="type-eyebrow text-tint">{kicker}</span>
      </div>
      <h3 className="relative z-10 mt-5 font-display text-[26px] font-bold leading-tight tracking-[-0.03em]">{title}</h3>
      <p className="relative z-10 mt-2 max-w-[44ch] type-subhead text-muted-foreground">{body}</p>
      {children && <div className="relative z-10 mt-6 flex-1">{children}</div>}
      <span className="relative z-10 mt-6 inline-flex items-center gap-2 type-subhead font-semibold text-foreground/80 transition-colors group-hover:text-tint">
        {cta} <TrailArrow size={14} />
      </span>
    </Link>
  );
}

// Fixed, illustrative pattern for the progress tile (levels 0–3).
const HEAT = Array.from({ length: 84 }, (_, i) => {
  // Deterministic "getting better over time" pattern: early weeks patchy, later weeks mostly on target.
  const week = Math.floor(i / 7);
  const noise = (i * 37 + 11) % 10;
  if (noise < 2 - week / 6) return 0;
  return Math.min(3, 1 + Math.floor((week / 11) * 2 + noise / 5));
});
const HEAT_CLS = ["bg-white/[0.05]", "bg-[#5a330c]", "bg-[#b0600f]", "bg-[#ffa62b]"];

export default async function Home() {
  const { rows: recipes, total } = await loadRecipes();
  const recipeCount = total >= 100 ? Math.floor(total / 100) * 100 : total;
  const cta = recipes.slice(3, 6);

  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar backdrop={false} />
      <Hero recipeCount={recipeCount} foodCount={FOOD_COUNT} />

      {/* ---------- Ticker ---------- */}
      <section aria-label="What GourmetGo does" className="relative border-y border-white/[0.06] bg-[#050505] py-7">
        <div className="mask-fade-x marquee-hover overflow-hidden">
          <div className="marquee flex w-max" style={{ ["--marquee-duration" as string]: "45s" }}>
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 || undefined}>
                {["Daily plans", "Week planner", "Fridge Raid", "Nutrition Lab", "Progress", "Cook mode", "Grocery lists"].map((w, i) => (
                  <li key={`${w}-${i}`} className="flex items-center">
                    <span className={`px-7 font-display text-[clamp(1.75rem,3vw,2.75rem)] font-bold tracking-[-0.04em] ${i % 2 ? "text-outline" : "text-foreground/90"}`}>{w}</span>
                    <span className="size-2.5 rounded-full bg-brand" aria-hidden />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Bento ---------- */}
      <section className={`${page.wide} py-24 sm:py-32`}>
        <SectionHead
          eyebrow="Everything in one place"
          title="From goal to grocery list,"
          accent="handled."
          body="Plan the day, plan the week, cook from what you've got and see if it's working. Every number comes from the same nutrition engine."
        />
        <SpotlightGroup className="mt-14 grid gap-3 lg:grid-cols-6">
          <Reveal className="lg:col-span-4">
            <Tile href="/today" glyph={<PlateGlyph size={34} />} cta="See today's plan" kicker="Daily plan" title="Hit your numbers without counting." body="Your targets split into meals, each a recipe scaled to the right portion. Swap anything, log it in a tap, close your rings." className="h-full">
              <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                <div className="mx-auto">
                  <DayRings kcal={1480} kcalTarget={2100} protein={112} proteinTarget={140} size={150} id="bento-rings" />
                </div>
                <ul className="space-y-2">
                  {[
                    ["Breakfast", "Protein pancakes", "420 kcal", true],
                    ["Lunch", "Chicken shawarma bowl", "640 kcal", true],
                    ["Dinner", "Salmon, greens & rice", "610 kcal", false],
                  ].map(([slot, name, kcal, done]) => (
                    <li key={String(slot)} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-inset ring-white/[0.05]">
                      <span className={`size-2.5 rounded-full ${done ? "bg-brand" : "bg-white/20"}`} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block type-caption text-muted-foreground">{slot}</span>
                        <span className={`block truncate type-subhead font-medium ${done ? "text-muted-foreground line-through decoration-white/30" : ""}`}>{name}</span>
                      </span>
                      <span className="type-footnote tabular-nums text-muted-foreground">{kcal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Tile>
          </Reveal>

          <Reveal className="lg:col-span-2" delay={0.06}>
            <Tile href="/fridge" glyph={<FridgeGlyph size={34} />} cta="Raid my fridge" kicker="Fridge Raid" title="Cook with what you've got." body="Tick what's in your kitchen. Recipes ranked by how little you'd need to buy." className="h-full">
              <div className="flex flex-wrap gap-1.5">
                {["egg", "tomato", "onion", "feta", "spinach"].map((k) => (
                  <span key={k} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-3 text-[13px] font-semibold text-primary-foreground">
                    {ingredientEmoji(k)} {k}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-success/10 px-4 py-3 ring-1 ring-inset ring-success/20">
                <span className="type-subhead font-semibold text-success">Shakshuka · cook it now</span>
                <span className="type-footnote font-semibold tabular-nums text-success">100%</span>
              </div>
            </Tile>
          </Reveal>

          <Reveal className="lg:col-span-2" delay={0.08}>
            <Tile href="/week" glyph={<WeekGlyph size={34} />} cta="Plan my week" kicker="Week planner" title="Seven days, one shop." body="A week of meals with no repeats, and every ingredient summed into one list by aisle." className="h-full">
              <div className="flex items-end gap-1.5" aria-hidden>
                {[0.92, 1.02, 0.97, 1.05, 0.95, 1.0, 0.98].map((v, i) => (
                  <span key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="w-full rounded-t-[4px] bg-brand" style={{ height: `${v * 56}px`, opacity: 0.55 + i * 0.06 }} />
                    <span className="text-[10px] text-muted-foreground">{"MTWTFSS"[i]}</span>
                  </span>
                ))}
              </div>
              <p className="mt-4 inline-flex items-center gap-2 type-footnote text-muted-foreground">
                <TickGlyph className="text-tint" /> 1 list · sorted by aisle · one tap to your basket
              </p>
            </Tile>
          </Reveal>

          <Reveal className="lg:col-span-2" delay={0.1}>
            <Tile href="/lab" glyph={<FlaskGlyph size={34} />} cta="Open the Lab" kicker="Nutrition Lab" title="Paste any recipe." body="Line-by-line calories and macros, matched to USDA. Share the result with a link." className="h-full">
              <div className="space-y-1.5 rounded-2xl bg-black/60 p-3 font-mono text-[12px] ring-1 ring-inset ring-white/[0.06]">
                {LAB_SAMPLE.lines.map((l) => (
                  <p key={l.raw} className="flex justify-between gap-2">
                    <span className="truncate">
                      <span className="text-tint">{l.measure}</span> {l.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{Math.round(l.macros.kcal)} kcal</span>
                  </p>
                ))}
              </div>
            </Tile>
          </Reveal>

          <Reveal className="lg:col-span-2" delay={0.12}>
            <Tile href="/progress" glyph={<PulseGlyph size={34} />} cta="See my progress" kicker="Progress" title="See if it's working." body="Calories and protein against your targets, streaks, and a consistency heatmap." className="h-full">
              <div className="grid grid-flow-col grid-rows-7 gap-[3px]" aria-hidden>
                {HEAT.map((l, i) => (
                  <span key={i} className={`aspect-square rounded-[4px] ${HEAT_CLS[l]}`} />
                ))}
              </div>
            </Tile>
          </Reveal>
        </SpotlightGroup>
      </section>

      {/* ---------- How it works ---------- */}
      <section className={`${page.wide} pb-24 sm:pb-32`}>
        <SectionHead eyebrow="How it works" title="Three steps," accent="then it runs itself." align="left" />
        <ol className="relative mt-12 grid gap-3 md:grid-cols-3">
          <span aria-hidden className="absolute left-[16%] right-[16%] top-[58px] hidden h-px bg-[linear-gradient(90deg,transparent,rgb(255_166_43/0.5),transparent)] md:block" />
          {[
            { n: "01", glyph: <TargetGlyph size={36} />, t: "Set your goal", b: "Lose fat, eat better or build muscle. Sixty seconds of questions give you calorie and protein targets.", href: "/onboarding" },
            { n: "02", glyph: <PlateGlyph size={36} id="step-plate" />, t: "Get your plan", b: "Every day is planned to your numbers and diet: vegan, veggie, pescatarian or anything. Swap in whatever you fancy.", href: "/today" },
            { n: "03", glyph: <PanGlyph size={36} />, t: "Cook, log, improve", b: "Step-by-step cook mode, one-tap logging and ratings. The planner learns what you like and avoids repeats.", href: "/recipes" },
          ].map((s, i) => (
            <Reveal key={s.n} as="li" delay={i * 0.08}>
              <Link href={s.href} className="group relative block h-full overflow-hidden rounded-[28px] border border-white/[0.07] bg-[#0b0b0c] p-6 transition-colors hover:border-tint/30 sm:p-7">
                <span aria-hidden className="pointer-events-none absolute -right-3 -top-6 font-display text-[120px] font-bold leading-none tracking-[-0.06em] text-outline-faint transition-colors duration-500 group-hover:text-white/[0.04]">
                  {s.n}
                </span>
                <GlyphTile className="bg-black">{s.glyph}</GlyphTile>
                <h3 className="mt-6 type-title2">{s.t}</h3>
                <p className="mt-2 type-subhead text-muted-foreground">{s.b}</p>
              </Link>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ---------- Engine ---------- */}
      <section className={`${page.wide} pb-24 sm:pb-32`}>
        <div className="grid items-center gap-10 overflow-hidden rounded-[36px] border border-white/[0.08] bg-[radial-gradient(ellipse_at_100%_0%,rgb(255_140_40/0.14),transparent_55%),#070707] p-6 sm:p-10 lg:grid-cols-2 lg:p-14">
          <div>
            <SectionHead
              eyebrow="Numbers you can trust"
              title="Computed,"
              accent="not guessed."
              align="left"
              body="Recipe text is messy. A tested parser turns it into grams, a hand-checked map ties each ingredient to USDA data, and every recipe says how much of it we could measure."
            />
            <Reveal delay={0.1} className="mt-8">
              <Link href="/about-data" className={arrowPill}>
                How the numbers work
                <span>
                  <TrailArrow size={11} />
                </span>
              </Link>
            </Reveal>
          </div>
          <Reveal delay={0.08}>
            <div className="space-y-2 rounded-[24px] bg-black/70 p-4 font-mono text-[13px] ring-1 ring-inset ring-white/[0.07] sm:p-5">
              {[
                ["1 1/2 cups (360 ml)", "360 ml"],
                ["3 400g cans", "1,200 g"],
                ["juice of 2", "2 × lemon juice"],
                ["2 Chopped Red Onions", "red onion"],
                ["Raw King Prawns", "prawn"],
                ["oil, for deep frying", "15% absorbed"],
              ].map(([a, b]) => (
                <p key={a} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="truncate text-foreground/80">{a}</span>
                  <span className="shrink-0 text-tint">→ {b}</span>
                </p>
              ))}
            </div>
          </Reveal>
          <div className="grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-8 lg:col-span-2">
            {[
              { n: recipeCount || 800, s: "+", l: "recipes with nutrition" },
              { n: FOOD_COUNT, s: "", l: "USDA foods mapped" },
              { n: ALIAS_COUNT, s: "", l: "ingredient aliases" },
            ].map((x) => (
              <div key={x.l}>
                <CountUp to={x.n} suffix={x.s} className="block font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-none tracking-[-0.05em] tabular-nums" />
                <p className="mt-2 type-footnote text-muted-foreground">{x.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Recipes ---------- */}
      {recipes.length >= 6 && (
        <section className="pb-24 sm:pb-32" aria-labelledby="cook-heading">
          <div className={`${page.wide} flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end`}>
            <Reveal>
              <span className="type-eyebrow text-tint">High protein, real numbers</span>
              <h2 id="cook-heading" className="mt-4 type-display">
                What&apos;s cooking.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <Link href="/recipes" className={arrowPill}>
                Browse recipes
                <span>
                  <TrailArrow size={11} />
                </span>
              </Link>
            </Reveal>
          </div>
          <div className="mask-fade-x marquee-hover mt-12 overflow-hidden">
            <div className="marquee flex w-max gap-4" style={{ ["--marquee-duration" as string]: "70s" }}>
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-4" aria-hidden={copy === 1 || undefined}>
                  {recipes.map((r) => (
                    <DishTile key={`${copy}-${r.id}`} r={r} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Closing ---------- */}
      <section className={`${page.wide} pb-28 sm:pb-36`} aria-labelledby="cta-heading">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[40px] border border-white/10 bg-[#070605] px-6 py-14 sm:px-12 sm:py-20 lg:px-16">
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
              <div className="aurora -bottom-1/3 -left-[10%] h-[480px] w-[560px] bg-[#ff7a1a]/45" />
              <div className="aurora -right-[10%] -top-1/3 h-[420px] w-[520px] bg-[#e5484d]/30 [animation-delay:-9s]" />
              <div className="absolute inset-0 bg-dots opacity-50" />
              <div className="grain absolute inset-0" />
              <p className="absolute -bottom-[0.18em] left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[clamp(6rem,19vw,17rem)] font-bold leading-none tracking-[-0.06em] text-outline-faint select-none">
                eat well
              </p>
            </div>

            <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <div className="text-center lg:text-left">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/50 px-3.5 py-1.5 type-footnote text-muted-foreground ring-1 ring-inset ring-white/10 backdrop-blur">
                  <LogoMark size={16} id="cta-mark" /> Free for everyone
                </span>
                <h2 id="cta-heading" className="mt-6 font-display text-[clamp(2.4rem,0.8rem+4.6vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.05em]">
                  <span className="text-outline whitespace-nowrap">Tonight&apos;s dinner,</span>
                  <br />
                  <span className="text-gradient-brand">already decided.</span>
                </h2>
                <p className="mx-auto mt-6 max-w-[44ch] type-callout text-muted-foreground lg:mx-0">
                  Answer six questions. Get today&apos;s meals, this week&apos;s shop and a fridge that finally makes sense.
                </p>
                <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                  <Link href="/sign-up" className={`${btn("primary", "lg")} group`}>
                    <SparkGlyph size={18} /> Build my plan
                    <TrailArrow size={14} />
                  </Link>
                  <Link href="/fridge" className={`${btn("secondary", "lg")} group bg-black/50! backdrop-blur`}>
                    <FridgeGlyph size={22} id="cta-fridge" /> Raid my fridge
                  </Link>
                </div>
                <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 type-footnote text-muted-foreground lg:justify-start">
                  {["60-second setup", "No ads", "Works for vegans too"].map((t) => (
                    <li key={t} className="inline-flex items-center gap-1.5">
                      <TickGlyph className="text-success" /> {t}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Fanned stack of tonight's options */}
              <div className="relative mx-auto h-[340px] w-full max-w-[360px] sm:h-[380px]" aria-hidden>
                {(cta.length ? cta : [null, null, null]).map((r, i) => (
                  <div
                    key={r?.id ?? i}
                    className="absolute inset-x-6 top-4 h-[290px] overflow-hidden rounded-[28px] border border-white/10 bg-[#111] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] transition-transform duration-700 ease-out sm:h-[320px]"
                    style={{ transform: `rotate(${[-9, 7, 0][i]}deg) translate(${[-36, 36, 0][i]}px, ${[14, 22, 0][i]}px)`, zIndex: [1, 2, 3][i] }}
                  >
                    {r?.image ? (
                      <Image src={r.image} alt="" fill sizes="320px" className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_50%_30%,rgb(255_140_40/0.3),transparent_65%)]">
                        <PlateGlyph size={88} id={`cta-plate-${i}`} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                    {i === 2 && r && (
                      <div className="absolute inset-x-5 bottom-5">
                        <p className="type-eyebrow text-tint">Tonight · planned for you</p>
                        <p className="mt-1 line-clamp-2 font-display text-[22px] font-bold leading-tight tracking-[-0.03em]">{r.name}</p>
                      </div>
                    )}
                  </div>
                ))}
                {cta[2] && (
                  <div className="float absolute -right-2 bottom-2 z-10 rounded-2xl border border-white/10 bg-[#0d0d0e]/90 px-4 py-3 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] backdrop-blur sm:-right-6">
                    <p className="font-display text-[22px] font-bold tabular-nums tracking-[-0.03em] text-tint">{Math.round(cta[2].kcal)} kcal</p>
                    <p className="type-caption tabular-nums text-protein">{Math.round(cta[2].protein)} g protein</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
