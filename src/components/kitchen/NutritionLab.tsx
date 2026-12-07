"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Link2, Minus, NotebookPen, Plus, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import table from "@/data/ingredients.json";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { analyse, energySplit, type LabLine } from "@/lib/kitchen/lab";
import { LAB_PRESETS } from "@/lib/kitchen/lab-presets";
import { btn, chip } from "@/lib/ui";

const TABLE = table as IngredientTable;

const STATUS: Record<LabLine["status"], { label: string; cls: string }> = {
  ok: { label: "", cls: "" },
  seasoning: { label: "seasoning", cls: "text-muted-foreground" },
  "unknown-food": { label: "not in our USDA table", cls: "text-warning" },
  "unknown-amount": { label: "add an amount", cls: "text-warning" },
};

const MACROS = [
  { key: "protein", label: "Protein", color: "var(--protein)" },
  { key: "carbs", label: "Carbs", color: "var(--carbs)" },
  { key: "fat", label: "Fat", color: "var(--fat)" },
] as const;

function fmt(n: number, d = 0) {
  return n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
}

export default function NutritionLab({ initialText, initialServings }: { initialText: string; initialServings: number }) {
  const [text, setText] = useState(initialText);
  const [servings, setServings] = useState(initialServings);
  const deferred = useDeferredValue(text);
  const result = useMemo(() => analyse(deferred, TABLE), [deferred]);

  const per = {
    kcal: result.total.kcal / servings,
    protein: result.total.protein / servings,
    carbs: result.total.carbs / servings,
    fat: result.total.fat / servings,
    fiber: result.total.fiber / servings,
  };
  const split = energySplit(per);
  const top = [...result.lines].sort((a, b) => b.macros.kcal - a.macros.kcal)[0];
  const topShare = top && result.total.kcal > 0 ? top.macros.kcal / result.total.kcal : 0;
  const proteinDensity = per.kcal > 0 ? (per.protein / per.kcal) * 100 : 0;
  const unresolved = result.lines.filter((l) => l.status === "unknown-food" || l.status === "unknown-amount").length;
  const hasData = result.lines.length > 0;

  function share() {
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({ r: text, s: String(servings) }).toString();
    navigator.clipboard.writeText(url.toString());
    toast.success("Link copied. Anyone can open this analysis.");
  }

  const logHref = `/log?${new URLSearchParams({
    name: "My recipe (Nutrition Lab)",
    kcal: String(Math.round(per.kcal)),
    protein: String(Math.round(per.protein)),
    carbs: String(Math.round(per.carbs)),
    fat: String(Math.round(per.fat)),
  })}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      {/* ---------- Input ---------- */}
      <section className="surface flex flex-col rounded-[30px] p-4 sm:p-6" aria-label="Ingredients">
        <div className="flex flex-wrap items-center gap-2">
          <Wand2 className="size-4 text-tint" aria-hidden />
          <span className="type-footnote text-muted-foreground">Try:</span>
          {LAB_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setText(p.text);
                setServings(p.servings);
              }}
              className={chip(text === p.text)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <label htmlFor="lab-input" className="mt-5 type-eyebrow text-muted-foreground">
          One ingredient per line
        </label>
        <textarea
          id="lab-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          rows={12}
          placeholder={"200g chicken breast\n1 tbsp olive oil\n2 cloves garlic\n1 cup rice"}
          className="mt-2 min-h-[300px] w-full flex-1 resize-y rounded-[20px] bg-black/60 p-4 font-mono text-[14px] leading-[1.9] text-foreground ring-1 ring-inset ring-input placeholder:text-[#5f5f5f] focus:outline-none focus:ring-2 focus:ring-tint/70"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="type-subhead text-muted-foreground">Servings</span>
            <div className="inline-flex items-center rounded-full bg-card ring-1 ring-inset ring-border">
              <button type="button" aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))} className={btn("ghost", "iconSm")}>
                <Minus />
              </button>
              <span className="w-8 text-center font-display text-lg font-bold tabular-nums" aria-live="polite">
                {servings}
              </span>
              <button type="button" aria-label="More servings" onClick={() => setServings((s) => Math.min(20, s + 1))} className={btn("ghost", "iconSm")}>
                <Plus />
              </button>
            </div>
          </div>
          <p className="type-footnote text-muted-foreground">Grams, cups, tbsp, cans, “2 large eggs”, “juice of 1 lemon”…</p>
        </div>
      </section>

      {/* ---------- Output ---------- */}
      <section className="flex flex-col gap-4" aria-label="Nutrition" aria-live="polite">
        <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgb(255_140_40/0.18),transparent_60%),#0b0b0c] p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="type-eyebrow text-tint">Per serving</p>
              <p className="mt-2 font-display text-[clamp(3rem,7vw,4.5rem)] font-bold leading-none tracking-[-0.05em] tabular-nums">
                {fmt(per.kcal)}
                <span className="ml-2 text-[20px] font-medium tracking-normal text-muted-foreground">kcal</span>
              </p>
            </div>
            <div className="text-right">
              <p className="type-footnote text-muted-foreground">Whole recipe</p>
              <p className="font-display text-xl font-bold tabular-nums">{fmt(result.total.kcal)} kcal</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {MACROS.map((m) => (
              <div key={m.key} className="rounded-[18px] bg-white/[0.04] p-3 ring-1 ring-inset ring-white/[0.06]">
                <p className="flex items-center gap-1.5 type-footnote text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ background: m.color }} /> {m.label}
                </p>
                <p className="mt-1 font-display text-[26px] font-bold tabular-nums tracking-[-0.03em]">
                  {fmt(per[m.key], per[m.key] < 10 ? 1 : 0)}
                  <span className="ml-0.5 text-sm font-medium text-muted-foreground">g</span>
                </p>
                <p className="type-caption tabular-nums text-muted-foreground">{Math.round(split[m.key] * 100)}% of energy</p>
              </div>
            ))}
          </div>

          {/* Energy split bar */}
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/[0.06]" role="img" aria-label={`Energy: ${MACROS.map((m) => `${m.label} ${Math.round(split[m.key] * 100)}%`).join(", ")}`}>
            {MACROS.map((m) => (
              <motion.span key={m.key} className="h-full" style={{ background: m.color }} animate={{ width: `${split[m.key] * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 22 }} />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2 type-footnote">
            <span className="rounded-full bg-white/[0.05] px-3 py-1.5 tabular-nums ring-1 ring-inset ring-white/[0.07]">
              Fibre <b className="font-semibold">{fmt(per.fiber, 1)} g</b>
            </span>
            <span className="rounded-full bg-white/[0.05] px-3 py-1.5 tabular-nums ring-1 ring-inset ring-white/[0.07]">
              <b className="font-semibold text-protein">{fmt(proteinDensity, 1)} g</b> protein per 100 kcal ·{" "}
              {proteinDensity >= 8 ? "lean" : proteinDensity >= 4.5 ? "balanced" : "light on protein"}
            </span>
            {top && topShare > 0.25 && (
              <span className="rounded-full bg-white/[0.05] px-3 py-1.5 ring-1 ring-inset ring-white/[0.07]">
                <b className="font-semibold text-tint">{Math.round(topShare * 100)}%</b> of calories from {top.key ?? top.name}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 ring-1 ring-inset ${
                unresolved ? "bg-warning/10 text-warning ring-warning/25" : "bg-success/10 text-success ring-success/20"
              }`}
            >
              {unresolved ? <AlertTriangle className="size-3.5" /> : <Check className="size-3.5" strokeWidth={3} />}
              {Math.round(result.coverage * 100)}% of lines understood
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={logHref} aria-disabled={!hasData} className={`${btn("primary", "md")} ${hasData ? "" : "pointer-events-none opacity-40"}`}>
              <NotebookPen /> Log a serving
            </Link>
            <button type="button" onClick={share} disabled={!hasData} className={btn("secondary", "md")}>
              <Link2 /> Share analysis
            </button>
          </div>
        </div>

        {/* Line by line */}
        <div className="surface overflow-hidden rounded-[30px]">
          <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6">
            <h2 className="type-headline">Line by line</h2>
            <span className="inline-flex items-center gap-1.5 type-footnote text-muted-foreground">
              <Sparkles className="size-3.5 text-tint" /> matched to USDA FoodData Central
            </span>
          </div>
          {hasData ? (
            <ul className="divide-y divide-white/[0.05]">
              <AnimatePresence initial={false}>
                {result.lines.map((l, i) => {
                  const share = result.total.kcal > 0 ? l.macros.kcal / result.total.kcal : 0;
                  return (
                    <motion.li
                      key={`${i}-${l.raw}`}
                      layout="position"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 sm:px-6"
                    >
                      <div className="min-w-0">
                        <p className="truncate type-callout font-medium">
                          {l.measure && <span className="mr-1.5 tabular-nums text-tint">{l.measure}</span>}
                          {l.name}
                        </p>
                        <p className={`truncate type-footnote ${STATUS[l.status].cls || "text-muted-foreground"}`}>
                          {l.status === "ok" || l.status === "seasoning" ? (
                            <>
                              {l.food}
                              {l.grams !== null && <span className="tabular-nums"> · {fmt(l.grams)} g</span>}
                              {l.status === "seasoning" && " · seasoning"}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="size-3" /> {l.status === "unknown-amount" ? `${l.food}: ` : ""}
                              {STATUS[l.status].label}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold tabular-nums">{l.status === "ok" ? `${fmt(l.macros.kcal)} kcal` : "–"}</p>
                        {l.status === "ok" && <p className="type-caption tabular-nums text-protein">{fmt(l.macros.protein, 1)} g P</p>}
                      </div>
                      <span className="col-span-2 h-1 overflow-hidden rounded-full bg-white/[0.04]" aria-hidden>
                        <motion.span className="block h-full rounded-full bg-brand" animate={{ width: `${share * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 22 }} />
                      </span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : (
            <p className="px-6 pb-8 pt-4 type-subhead text-muted-foreground">Type or paste ingredients on the left. Results update as you type.</p>
          )}
        </div>
      </section>
    </div>
  );
}
