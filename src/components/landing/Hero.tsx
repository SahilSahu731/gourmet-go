"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import table from "@/data/ingredients.json";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { analyse, energySplit } from "@/lib/kitchen/lab";
import { arrowPill, btn } from "@/lib/ui";
import { FlaskGlyph, SparkGlyph, TrailArrow } from "./glyphs";
import { RotatingWord, WordsIn, ease } from "./motion";

const DEMOS = [
  { name: "Shakshuka", servings: 2, lines: ["1 tbsp olive oil", "1 onion", "1 red pepper", "1 can chopped tomatoes (400g)", "4 large eggs", "50g feta"] },
  { name: "Chicken rice bowl", servings: 2, lines: ["300g chicken breast", "1 cup rice", "1 tbsp soy sauce", "1 avocado", "100g sweetcorn", "juice of 1 lime"] },
  { name: "Protein oats", servings: 1, lines: ["60g oats", "250ml milk", "150g greek yogurt", "1 banana", "1 tbsp peanut butter"] },
];

/** A Nutrition Lab card that "types" a recipe line by line, computing real USDA numbers as it goes. */
function LabDemo() {
  const reduce = useReducedMotion();
  const [demo, setDemo] = useState(0);
  const [shown, setShown] = useState(reduce ? DEMOS[0].lines.length : 0);
  const d = DEMOS[demo];

  useEffect(() => {
    if (reduce) return;
    const done = shown >= d.lines.length;
    const t = setTimeout(
      () => {
        if (done) {
          setDemo((n) => (n + 1) % DEMOS.length);
          setShown(0);
        } else setShown((n) => n + 1);
      },
      done ? 3800 : shown === 0 ? 500 : 650,
    );
    return () => clearTimeout(t);
  }, [shown, d.lines.length, reduce]);

  const result = useMemo(() => analyse(d.lines.slice(0, shown).join("\n"), table as IngredientTable), [d, shown]);
  const per = { kcal: result.total.kcal / d.servings, protein: result.total.protein / d.servings, carbs: result.total.carbs / d.servings, fat: result.total.fat / d.servings };
  const split = energySplit(per);

  return (
    <motion.div
      className="relative mx-auto w-full max-w-[440px]"
      initial={{ opacity: 0, y: 30, rotate: 2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 1, ease, delay: 0.35 }}
    >
      {/* floating chips */}
      <motion.span
        className="float absolute -right-6 -top-9 z-20 hidden rounded-2xl border border-white/10 bg-[#0d0d0e]/90 px-3.5 py-2.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] backdrop-blur sm:block"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.2, duration: 0.8, ease }}
      >
        <span className="block text-[11px] text-muted-foreground">Matched to</span>
        <span className="block text-[13px] font-semibold">USDA FoodData Central</span>
      </motion.span>
      <motion.span
        className="float absolute -bottom-9 -left-10 z-20 hidden rounded-2xl border border-white/10 bg-[#0d0d0e]/90 px-3.5 py-2.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] backdrop-blur sm:block"
        style={{ animationDelay: "1.4s" }}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.5, duration: 0.8, ease }}
      >
        <span className="block text-[11px] text-muted-foreground">Cups, cans, “2 large eggs”</span>
        <span className="block text-[13px] font-semibold">→ grams, automatically</span>
      </motion.span>

      <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[#0c0a08]/90 p-5 shadow-[0_40px_120px_-30px_rgb(255_122_26/0.5)] backdrop-blur-xl sm:p-6">
        <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-[#ff7a1a]/20 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-2 type-footnote font-semibold text-tint">
            <FlaskGlyph size={20} id="hero-flask" /> Nutrition Lab
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <span className="size-1.5 animate-pulse rounded-full bg-success" /> live
          </span>
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={d.name}
            className="relative mt-3 font-display text-[22px] font-bold tracking-[-0.03em]"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {d.name} <span className="text-[14px] font-medium tracking-normal text-muted-foreground">· serves {d.servings}</span>
          </motion.p>
        </AnimatePresence>

        <ul className="relative mt-3 min-h-[222px] space-y-1.5 font-mono text-[13px]">
          <AnimatePresence initial={false}>
            {result.lines.map((l) => (
              <motion.li
                key={`${d.name}-${l.raw}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-1.5"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease }}
              >
                <span className="min-w-0 truncate">
                  <span className="text-tint">{l.measure}</span> {l.name}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {l.grams !== null ? `${Math.round(l.grams)} g · ` : ""}
                  <span className="text-foreground">{Math.round(l.macros.kcal)}</span>
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
          {shown < d.lines.length && (
            <li className="flex h-8 items-center px-3 text-muted-foreground" aria-hidden>
              <span className="h-4 w-[2px] animate-pulse bg-tint" />
            </li>
          )}
        </ul>

        <div className="relative mt-4 border-t border-white/[0.07] pt-4">
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { v: Math.round(per.kcal), l: "kcal", c: "text-tint" },
              { v: `${Math.round(per.protein)} g`, l: "protein", c: "text-protein" },
              { v: `${Math.round(per.carbs)} g`, l: "carbs", c: "text-carbs" },
              { v: `${Math.round(per.fat)} g`, l: "fat", c: "text-fat" },
            ].map((s) => (
              <div key={s.l}>
                <p className={`font-display text-[22px] font-bold tabular-nums tracking-[-0.03em] ${s.c}`}>{s.v}</p>
                <p className="text-[11px] text-muted-foreground">{s.l} / serving</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
            <motion.span className="h-full bg-[#5e97f2]" animate={{ width: `${split.protein * 100}%` }} />
            <motion.span className="h-full bg-[#26b083]" animate={{ width: `${split.carbs * 100}%` }} />
            <motion.span className="h-full bg-[#a682ef]" animate={{ width: `${split.fat * 100}%` }} />
          </div>
        </div>
        <Link
          href="/lab"
          className="group relative mt-4 flex items-center justify-center gap-1.5 rounded-2xl bg-white/[0.05] py-2.5 type-footnote font-medium text-muted-foreground transition-colors hover:bg-white/[0.09] hover:text-foreground"
        >
          Paste your own recipe <TrailArrow size={11} />
        </Link>
      </div>
    </motion.div>
  );
}

export default function Hero({ recipeCount, foodCount }: { recipeCount: number; foodCount: number }) {
  // Soft saffron light that trails the cursor across the hero
  const mx = useMotionValue(-1000);
  const my = useMotionValue(-1000);
  const sx = useSpring(mx, { stiffness: 80, damping: 20 });
  const sy = useSpring(my, { stiffness: 80, damping: 20 });
  const light = useMotionTemplate`radial-gradient(600px circle at ${sx}px ${sy}px, rgb(255 150 50 / 0.10), transparent 60%)`;

  return (
    <section
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      className="relative -mt-(--nav-h) overflow-hidden pb-20 pt-[calc(var(--nav-h)+3rem)] sm:pb-28 lg:min-h-[92svh] lg:pt-[calc(var(--nav-h)+4.5rem)]"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="aurora left-[-10%] top-[-20%] h-[520px] w-[620px] bg-[#ff7a1a]/50" />
        <div className="aurora right-[-15%] top-[5%] h-[480px] w-[560px] bg-[#e5484d]/30 [animation-delay:-7s]" />
        <div className="aurora bottom-[-25%] left-[30%] h-[420px] w-[520px] bg-[#ffc53d]/20 [animation-delay:-13s]" />
        <div className="absolute inset-0 bg-dots opacity-70" />
        <div className="grain absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black" />
      </div>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: light }} />

      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1fr)] items-center gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        <div className="relative z-10 text-center lg:text-left">
          <motion.div initial={{ opacity: 0, y: 12, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.8, ease }}>
            <Link
              href="/fridge"
              className="border-beam group inline-flex items-center gap-2 rounded-full bg-[#0d0d0e]/80 py-1.5 pl-1.5 pr-3.5 text-[13px] text-muted-foreground backdrop-blur transition-colors hover:text-foreground"
            >
              <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-primary-foreground">New</span>
              Fridge Raid: cook with what you have
              <TrailArrow size={10} />
            </Link>
          </motion.div>

          <h1 className="mt-7 type-hero text-[clamp(2.6rem,0.9rem+5vw,5rem)]!">
            <WordsIn text="Your plate," delay={0.1} className="block text-outline" />
            <WordsIn text="planned for" delay={0.25} className="block" />
            <motion.span
              className="block"
              initial={{ opacity: 0, y: "0.4em", filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.9, ease, delay: 0.45 }}
            >
              <RotatingWord words={["fat loss", "muscle", "the week", "your fridge"]} className="text-gradient-brand" />
            </motion.span>
          </h1>

          <motion.p
            className="mx-auto mt-7 max-w-[48ch] type-callout text-muted-foreground lg:mx-0"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.65 }}
          >
            Set your goal once. Get a daily meal plan that hits your calories and protein, a week of meals with one grocery list,
            and recipes whose numbers are computed from USDA data, ingredient by ingredient.
          </motion.p>

          <motion.div
            className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.8 }}
          >
            <Link href="/today" className={`${btn("primary", "lg")} group`}>
              <SparkGlyph size={18} />
              Build my plan
              <TrailArrow size={14} />
            </Link>
            <Link href="/lab" className={arrowPill}>
              Try the Nutrition Lab
              <span>
                <TrailArrow size={11} />
              </span>
            </Link>
          </motion.div>

          <motion.ul
            className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 type-footnote text-muted-foreground lg:justify-start"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.05 }}
          >
            {[`${recipeCount > 0 ? recipeCount : "800"}+ recipes`, `${foodCount} USDA foods`, "Free, no ads"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-brand" aria-hidden />
                {t}
              </li>
            ))}
          </motion.ul>
        </div>

        <LabDemo />
      </div>
    </section>
  );
}
