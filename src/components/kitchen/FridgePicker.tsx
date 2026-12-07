"use client";

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import type { DietType } from "@/db/schema";
import { ingredientEmoji, ingredientLabel } from "@/lib/kitchen/emoji";
import { chip, fieldIcon, segment, segmented } from "@/lib/ui";

const DIETS: { value: DietType; label: string }[] = [
  { value: "any", label: "Everything" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
];

export default function FridgePicker({
  keys,
  selected,
  diet,
  basics,
}: {
  /** Every ingredient key used by recipes, most common first. */
  keys: string[];
  selected: string[];
  diet: DietType;
  basics: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  // Optimistic copy so taps feel instant while the server re-ranks.
  const [picked, setPicked] = useState(selected);
  const [prevSelected, setPrevSelected] = useState(selected);
  if (prevSelected !== selected) {
    setPrevSelected(selected);
    setPicked(selected);
  }

  function push(next: { have?: string[]; diet?: DietType; basics?: boolean }) {
    const have = next.have ?? picked;
    const params = new URLSearchParams();
    if (have.length) params.set("have", have.join(","));
    const d = next.diet ?? diet;
    if (d !== "any") params.set("diet", d);
    if (!(next.basics ?? basics)) params.set("basics", "0");
    const qs = params.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function toggle(key: string) {
    const next = picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key];
    setPicked(next);
    push({ have: next });
  }

  const suggestions = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return keys
      .filter((k) => k.includes(needle) && !picked.includes(k))
      .sort((a, b) => Number(!a.startsWith(needle)) - Number(!b.startsWith(needle)))
      .slice(0, 8);
  }, [q, keys, picked]);

  const common = keys.slice(0, 40);

  return (
    <div className="surface rounded-[30px] p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && suggestions[0]) {
                e.preventDefault();
                toggle(suggestions[0]);
                setQ("");
              }
            }}
            placeholder="Add an ingredient: feta, chickpeas…"
            aria-label="Search ingredients"
            className={fieldIcon}
          />
          {suggestions.length > 0 && (
            <ul className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-white/10 bg-elevated p-1.5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)]">
              {suggestions.map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => {
                      toggle(k);
                      setQ("");
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left type-callout hover:bg-white/[0.06]"
                  >
                    <span aria-hidden>{ingredientEmoji(k)}</span> {ingredientLabel(k)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className={segmented} role="group" aria-label="Diet">
            {DIETS.map((d) => (
              <button key={d.value} type="button" aria-pressed={diet === d.value} onClick={() => push({ diet: d.value })} className={segment(diet === d.value)}>
                {d.label}
              </button>
            ))}
          </div>
          <label className="inline-flex cursor-pointer select-none items-center gap-2 type-subhead text-muted-foreground">
            <input
              type="checkbox"
              checked={basics}
              onChange={(e) => push({ basics: e.target.checked })}
              className="size-4 accent-[var(--primary)]"
            />
            I have salt, pepper, oil &amp; sugar
          </label>
        </div>
      </div>

      <div className="mt-6 min-h-11">
        <div className="flex items-center justify-between gap-3">
          <p className="type-eyebrow text-muted-foreground">
            In your kitchen {picked.length > 0 && <span className="text-tint">· {picked.length}</span>}
          </p>
          <div className="flex items-center gap-3">
            {pending && <Loader2 className="size-4 animate-spin text-tint" aria-label="Updating" />}
            {picked.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPicked([]);
                  push({ have: [] });
                }}
                className="type-footnote text-muted-foreground hover:text-foreground"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          <AnimatePresence initial={false}>
            {picked.map((k) => (
              <motion.li key={k} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                <button
                  type="button"
                  onClick={() => toggle(k)}
                  aria-label={`Remove ${k}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-brand pl-3 pr-2.5 text-[14px] font-semibold text-primary-foreground shadow-[0_10px_30px_-12px_rgb(255_122_26/0.8)]"
                >
                  <span aria-hidden>{ingredientEmoji(k)}</span>
                  {ingredientLabel(k)}
                  <X className="size-4 opacity-70" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {picked.length === 0 && <li className="type-subhead text-muted-foreground">Tap ingredients below, or search for one.</li>}
        </ul>
      </div>

      <div className="mt-6 border-t border-white/[0.06] pt-5">
        <p className="type-eyebrow text-muted-foreground">Most used in our recipes</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {common.map((k) => {
            const on = picked.includes(k);
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => toggle(k)} className={chip(on)}>
                <span aria-hidden>{ingredientEmoji(k)}</span> {ingredientLabel(k)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
