"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Apple, Check, ChefHat, Flame, Loader2, PenLine, Search, Star, UtensilsCrossed, X } from "lucide-react";
import { SlotIcon } from "@/components/food/icons";
import { toast } from "sonner";
import type { Slot } from "@/db/schema";
import { logMealAction, type LogInput } from "@/app/log/actions";
import table from "@/data/ingredients.json";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { ingredientEmoji, ingredientLabel } from "@/lib/kitchen/emoji";
import { btn, chip, field, fieldIcon } from "@/lib/ui";

export interface RecipeOption {
  id: number;
  name: string;
  image?: string | null;
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
}
type Mode = "recipe" | "food" | "custom";

const FOODS = (table as IngredientTable).foods;
const FOOD_KEYS = Object.keys(FOODS).filter((k) => FOODS[k].per100.kcal > 0);
const QUICK_FOODS = ["egg", "banana", "apple", "greek yogurt", "oat", "milk", "peanut butter", "almond", "chicken breast", "rice", "bread", "avocado"];
const GRAMS = [30, 50, 100, 150, 200, 250];

export interface CustomPrefill {
  name: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
}

const SLOTS: { value: Slot; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "snack", label: "Snack" },
  { value: "dinner", label: "Dinner" },
];
const PORTIONS = [0.5, 0.75, 1, 1.5, 2];

function slotForNow(): Slot {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  if (h < 18) return "snack";
  return "dinner";
}

const heading = "flex items-center gap-2 type-headline";
const selectedCard =
  "flex items-center justify-between gap-3 rounded-[22px] border border-tint/50 bg-[linear-gradient(135deg,rgb(255_140_40/0.12),transparent_60%)] p-3 shadow-[0_20px_50px_-30px_rgb(255_140_40/0.7)]";
const tile = (on: boolean) =>
  `flex flex-col items-center justify-center gap-2 rounded-[20px] border p-3 text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
    on
      ? "border-tint/60 bg-[linear-gradient(160deg,rgb(255_160_60/0.18),rgb(255_106_20/0.06))] text-foreground shadow-[0_14px_40px_-20px_rgb(255_140_40/0.8)]"
      : "border-white/[0.08] bg-[#0c0c0d] text-muted-foreground hover:border-white/20 hover:text-foreground"
  }`;

function Dish({ image, className = "size-14" }: { image?: string | null; className?: string }) {
  return (
    <span className={`relative shrink-0 overflow-hidden rounded-2xl bg-white/[0.05] ${className}`}>
      {image ? (
        <Image src={image} alt="" fill sizes="64px" className="object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center text-muted-foreground">
          <UtensilsCrossed className="size-5" />
        </span>
      )}
    </span>
  );
}

/** Debounced fetch of JSON search results. */
function useSearch<T>(url: (q: string) => string | null, q: string): { results: T[]; busy: boolean } {
  const [results, setResults] = useState<T[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const target = q.trim().length >= 2 ? url(q.trim()) : null;
  useEffect(() => {
    if (!target) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setBusyKey(target);
      fetch(target, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setResults(d.results ?? []))
        .catch(() => undefined)
        .finally(() => setBusyKey(null));
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [target]);
  return { results: target ? results : [], busy: busyKey !== null };
}

function Stars({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(value === n ? null : n)}
          className="rounded-lg p-1 transition-transform duration-200 hover:scale-110 active:scale-90"
        >
          <Star
            strokeWidth={1.5}
            style={{ transitionDelay: value && n <= value ? `${n * 40}ms` : "0ms" }}
            className={`size-10 transition-all duration-300 ${
              value && n <= value
                ? "scale-110 fill-star text-star drop-shadow-[0_0_14px_rgb(245_196_81/0.6)]"
                : "text-muted-foreground/40 hover:text-muted-foreground"
            }`}
          />
        </button>
      ))}
      {value && (
        <span key={value} className="rise ml-3 font-display text-xl font-bold tracking-tight text-star">
          {["", "Bad", "Meh", "OK", "Good", "Amazing!"][value]}
        </span>
      )}
    </div>
  );
}

function RecipePicker({
  value,
  onChange,
  placeholder,
  initialQuery = "",
}: {
  value: RecipeOption | null;
  onChange: (r: RecipeOption | null) => void;
  placeholder: string;
  initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const { results, busy } = useSearch<RecipeOption>(
    (s) => `/api/recipes/search?q=${encodeURIComponent(s)}`,
    q,
  );
  if (value) {
    return (
      <div className={selectedCard}>
        <div className="flex min-w-0 items-center gap-3.5">
          <Dish image={value.image} className="size-16" />
          <div className="min-w-0">
            <div className="truncate type-headline">{value.name}</div>
            <div className="mt-0.5 type-footnote tabular-nums text-muted-foreground">
              {Math.round(value.kcal)} kcal · {Math.round(value.protein)} g protein per serving
            </div>
          </div>
        </div>
        <button type="button" onClick={() => onChange(null)} aria-label="Change recipe" className={btn("ghost", "iconSm")}>
          <X />
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className={fieldIcon} aria-label={placeholder} />
        {busy && <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {results.length > 0 && (
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {results.map((r, i) => (
            <li key={r.id} className="stagger" style={{ ["--i" as string]: i }}>
              <button
                type="button"
                onClick={() => onChange(r)}
                className="group flex w-full items-center gap-3 rounded-[18px] border border-white/[0.07] bg-[#0c0c0d] p-2 pr-3 text-left transition-colors hover:border-tint/40"
              >
                <Dish image={r.image} className="size-12 rounded-xl" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate type-callout font-medium group-hover:text-tint">{r.name}</span>
                  <span className="block type-footnote tabular-nums text-muted-foreground">
                    {Math.round(r.kcal)} kcal · {Math.round(r.protein)} g protein
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Pick a single food from the USDA table and weigh it. */
function FoodPicker({ value, onChange }: { value: string | null; onChange: (k: string | null) => void }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return QUICK_FOODS.filter((k) => FOODS[k]);
    return FOOD_KEYS.filter((k) => k.includes(needle))
      .sort((a, b) => Number(!a.startsWith(needle)) - Number(!b.startsWith(needle)) || a.length - b.length)
      .slice(0, 12);
  }, [q]);
  if (value) {
    const f = FOODS[value];
    return (
      <div className={selectedCard}>
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-[28px]" aria-hidden>
            {ingredientEmoji(value)}
          </span>
          <div className="min-w-0">
            <div className="truncate type-headline">{ingredientLabel(value)}</div>
            <div className="mt-0.5 truncate type-footnote tabular-nums text-muted-foreground">
              {Math.round(f.per100.kcal)} kcal · {f.per100.protein} g protein per 100 g · USDA
            </div>
          </div>
        </div>
        <button type="button" onClick={() => onChange(null)} aria-label="Change food" className={btn("ghost", "iconSm")}>
          <X />
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 300 foods: banana, paneer, oats…" aria-label="Search foods" className={fieldIcon} />
      </div>
      {!q && <p className="type-footnote text-muted-foreground">Popular</p>}
      <div className="flex flex-wrap gap-2">
        {results.map((k) => (
          <button key={k} type="button" onClick={() => onChange(k)} className={chip(false)}>
            <span aria-hidden>{ingredientEmoji(k)}</span> {ingredientLabel(k)}
          </button>
        ))}
        {results.length === 0 && <p className="type-subhead text-muted-foreground">Not in our table. Log it under “Other”.</p>}
      </div>
    </div>
  );
}

export default function LogForm({
  initialMode,
  initialRecipe,
  initialCustom,
  initialSlot,
}: {
  initialMode: Mode;
  initialRecipe: RecipeOption | null;
  initialCustom?: CustomPrefill | null;
  initialSlot: Slot | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [slot, setSlot] = useState<Slot>(initialSlot ?? slotForNow());
  const [portion, setPortion] = useState(1);
  const [rating, setRating] = useState<number | null>(null);
  const [pending, start] = useTransition();

  // recipe mode
  const [recipe, setRecipe] = useState<RecipeOption | null>(initialRecipe);

  // single food mode
  const [food, setFood] = useState<string | null>(null);
  const [grams, setGrams] = useState(100);

  // custom mode
  const [custom, setCustom] = useState<CustomPrefill>(initialCustom ?? { name: "", kcal: "", protein: "", carbs: "", fat: "" });

  const foodMacros = food
    ? (["kcal", "protein", "carbs", "fat"] as const).reduce(
        (m, k) => ({ ...m, [k]: (FOODS[food].per100[k] * grams) / 100 }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      )
    : null;

  function submit() {
    let input: LogInput;
    if (mode === "recipe") {
      if (!recipe) return toast.error("Pick the recipe you ate.");
      input = { source: "recipe", slot, portion, rating, recipeId: recipe.id };
    } else if (mode === "food") {
      if (!food || !foodMacros) return toast.error("Pick a food.");
      input = {
        source: "custom",
        slot,
        portion: 1,
        name: `${ingredientLabel(food)} · ${grams} g`.slice(0, 80),
        kcal: Math.round(foodMacros.kcal),
        protein: Math.round(foodMacros.protein * 10) / 10,
        carbs: Math.round(foodMacros.carbs * 10) / 10,
        fat: Math.round(foodMacros.fat * 10) / 10,
      };
    } else {
      if (custom.name.trim().length < 2 || !custom.kcal) return toast.error("Add a name and calories.");
      input = {
        source: "custom",
        slot,
        portion,
        name: custom.name.trim(),
        kcal: Number(custom.kcal),
        protein: Number(custom.protein) || 0,
        carbs: Number(custom.carbs) || 0,
        fat: Number(custom.fat) || 0,
      };
    }
    start(async () => {
      const res = await logMealAction(input);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.ratingIgnored ? "Logged. (You already rated this today, so we kept your first rating.)" : "Logged!",
      );
      router.push("/today");
      router.refresh();
    });
  }

  const mult = mode === "food" ? 1 : portion;
  const summary =
    mode === "recipe" && recipe
      ? { name: recipe.name, kcal: recipe.kcal, protein: recipe.protein }
      : mode === "food" && food && foodMacros
        ? { name: `${ingredientLabel(food)} · ${grams} g`, kcal: foodMacros.kcal, protein: foodMacros.protein }
        : mode === "custom" && custom.kcal
          ? { name: custom.name || "Custom food", kcal: Number(custom.kcal), protein: Number(custom.protein) || 0 }
          : null;

  return (
    <div className="space-y-9">
      <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="What are you logging?">
        {(
          [
            ["recipe", "A recipe", "I cooked it", ChefHat],
            ["food", "A food", "Weigh it", Apple],
            ["custom", "Other", "Snack, shake…", PenLine],
          ] as const
        ).map(([m, label, sub, Icon]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`${tile(mode === m)} py-4`}
          >
            <span
              className={`flex size-11 items-center justify-center rounded-2xl transition-colors ${
                mode === m ? "bg-brand text-primary-foreground" : "bg-white/[0.06]"
              }`}
            >
              <Icon className="size-5" />
            </span>
            <span className="leading-tight">{label}</span>
            <span className="-mt-1 text-[11px] font-normal text-muted-foreground max-sm:hidden">{sub}</span>
          </button>
        ))}
      </div>

      {mode === "recipe" && (
        <section className="space-y-3">
          <h2 className={heading}>What did you cook?</h2>
          <RecipePicker value={recipe} onChange={setRecipe} placeholder="Search recipes: omelette, curry…" />
        </section>
      )}

      {mode === "food" && (
        <section className="space-y-3">
          <h2 className={heading}>What did you eat?</h2>
          <FoodPicker value={food} onChange={setFood} />
          {food && (
            <div className="space-y-3 pt-2">
              <h3 className={heading}>How many grams?</h3>
              <div className="flex flex-wrap items-center gap-2">
                {GRAMS.map((g) => (
                  <button key={g} type="button" aria-pressed={grams === g} onClick={() => setGrams(g)} className={chip(grams === g)}>
                    {g} g
                  </button>
                ))}
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={2000}
                  value={grams}
                  onChange={(e) => setGrams(Math.max(1, Math.min(2000, Number(e.target.value) || 1)))}
                  aria-label="Grams"
                  className={`${field} h-9! w-24 rounded-full!`}
                />
              </div>
            </div>
          )}
        </section>
      )}

      {mode === "custom" && (
        <section className="space-y-3">
          <h2 className={heading}>What did you eat?</h2>
          <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="e.g. Protein bar" aria-label="Food name" className={field} maxLength={80} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
              <input
                key={k}
                type="number"
                inputMode="numeric"
                placeholder={k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} (g)`}
                aria-label={k}
                value={custom[k]}
                onChange={(e) => setCustom({ ...custom, [k]: e.target.value })}
                className={field}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className={heading}>Which meal?</h2>
        <div className="grid grid-cols-4 gap-2">
          {SLOTS.map((s) => (
            <button key={s.value} type="button" aria-pressed={slot === s.value} onClick={() => setSlot(s.value)} className={tile(slot === s.value)}>
              <SlotIcon slot={s.value} className={`size-5 ${slot === s.value ? "text-tint" : ""}`} />
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {mode !== "food" && <section className="space-y-3">
        <h2 className={heading}>How much?</h2>
        <div className="grid grid-cols-5 gap-2">
          {PORTIONS.map((p) => (
            <button key={p} type="button" aria-pressed={portion === p} onClick={() => setPortion(p)} className={`${tile(portion === p)} h-[92px]`}>
              <span className="flex size-10 items-center justify-center" aria-hidden>
                <span
                  className={`block rounded-full border-2 transition-colors ${
                    portion === p ? "border-tint bg-tint/25" : "border-white/25 bg-white/[0.04]"
                  }`}
                  style={{ width: `${18 + p * 11}px`, height: `${18 + p * 11}px` }}
                />
              </span>
              {p === 1 ? "Regular" : `${p}×`}
            </button>
          ))}
        </div>
      </section>}

      {mode === "recipe" && (
        <section className="space-y-2 rounded-[24px] border border-white/[0.07] bg-[radial-gradient(ellipse_at_top_left,rgb(245_196_81/0.08),transparent_60%),#0b0b0c] p-5">
          <h2 className={heading}>How was it?</h2>
          <Stars value={rating} onChange={setRating} />
        </section>
      )}

      <div className="sticky bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+0.75rem)] z-20 rounded-[24px] border border-white/10 bg-[#0d0d0e]/95 p-3 shadow-[0_-20px_40px_-10px_rgb(0_0_0/0.95)] backdrop-blur-xl lg:static lg:shadow-none">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 pl-2">
            {summary ? (
              <>
                <p className="flex items-center gap-1.5 font-display text-lg font-bold tabular-nums tracking-tight">
                  <Flame className="size-4 text-tint" /> {Math.round(summary.kcal * mult)} kcal
                  <span className="text-sm font-medium text-muted-foreground">· {Math.round(summary.protein * mult)} g protein</span>
                </p>
                <p className="truncate type-footnote text-muted-foreground">{summary.name}</p>
              </>
            ) : (
              <p className="type-subhead text-muted-foreground">Pick what you ate</p>
            )}
          </div>
          <button type="button" onClick={submit} disabled={pending} className={`${btn("primary", "lg")} px-8`}>
            {pending ? <Loader2 className="animate-spin" /> : <Check strokeWidth={2.75} />} Log it
          </button>
        </div>
      </div>
    </div>
  );
}
