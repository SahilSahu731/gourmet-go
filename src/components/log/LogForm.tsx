"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChefHat, Loader2, MapPin, PenLine, Search, Star, X } from "lucide-react";
import { toast } from "sonner";
import type { Slot } from "@/db/schema";
import { logMealAction, type LogInput } from "@/app/log/actions";
import { dishKey } from "@/lib/log/dish-key";

export interface RecipeOption {
  id: number;
  name: string;
  kcal: number;
  protein: number;
  carbs?: number;
  fat?: number;
}
export interface DishOption {
  id: string;
  name: string;
  kcal: number | null;
  protein: number | null;
  count?: number;
}
export interface PlaceOption {
  id: string;
  name: string;
  dishes: DishOption[];
}

type Mode = "recipe" | "place" | "custom";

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

const chip = (active: boolean) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    active ? "bg-orange-500 text-white" : "bg-white/5 text-zinc-300 hover:bg-white/10"
  }`;
const field =
  "h-12 w-full rounded-2xl border border-white/10 bg-zinc-900 px-4 text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none";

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
        .then((d) => setResults(d.results ?? d.places ?? []))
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
          className="p-1"
        >
          <Star
            className={`h-8 w-8 transition ${value && n <= value ? "fill-amber-400 text-amber-400" : "text-zinc-600 hover:text-zinc-400"}`}
          />
        </button>
      ))}
      {value && <span className="ml-2 text-sm text-zinc-400">{["", "Bad", "Meh", "OK", "Good", "Amazing"][value]}</span>}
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
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4">
        <div>
          <div className="font-semibold text-white">{value.name}</div>
          <div className="text-xs text-zinc-400">
            {Math.round(value.kcal)} kcal · {Math.round(value.protein)}g protein per serving
          </div>
        </div>
        <button type="button" onClick={() => onChange(null)} aria-label="Change" className="rounded-full p-2 text-zinc-400 hover:bg-white/10">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className={`${field} pl-11`} aria-label={placeholder} />
        {busy && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-500" />}
      </div>
      {results.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onChange(r)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5"
              >
                <span className="truncate text-zinc-200">{r.name}</span>
                <span className="shrink-0 text-xs text-zinc-500">{Math.round(r.kcal)} kcal</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function LogForm({
  initialMode,
  initialRecipe,
  initialPlace,
  initialDishId,
  initialSlot,
  location,
}: {
  initialMode: Mode;
  initialRecipe: RecipeOption | null;
  initialPlace: PlaceOption | null;
  initialDishId: string | null;
  initialSlot: Slot | null;
  location: { lat: number; lng: number } | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [slot, setSlot] = useState<Slot>(initialSlot ?? slotForNow());
  const [portion, setPortion] = useState(1);
  const [rating, setRating] = useState<number | null>(null);
  const [pending, start] = useTransition();

  // recipe mode
  const [recipe, setRecipe] = useState<RecipeOption | null>(initialRecipe);

  // place mode
  const [placeSel, setPlaceSel] = useState<PlaceOption | null>(initialPlace);
  const [placeQ, setPlaceQ] = useState("");
  const initialDish = initialPlace?.dishes.find((d) => d.id === initialDishId) ?? null;
  const [dishName, setDishName] = useState(initialDish?.name ?? "");
  const [estimate, setEstimate] = useState<RecipeOption | null>(null);
  const [manual, setManual] = useState({ kcal: "", protein: "" });

  // custom mode
  const [custom, setCustom] = useState({ name: "", kcal: "", protein: "", carbs: "", fat: "" });

  const places = useSearch<{ id: string; name: string; distanceM: number; cuisines: string[] }>(
    (s) =>
      location
        ? `/api/places?lat=${location.lat}&lng=${location.lng}&radius=3000&sort=nearest&q=${encodeURIComponent(s)}`
        : null,
    placeQ,
  );

  async function choosePlace(id: string) {
    const res = await fetch(`/api/places/${id}`);
    if (res.ok) setPlaceSel(await res.json());
  }

  const knownDish = useMemo(() => {
    // Same normalisation as the server, so "chicken momo" matches "Chicken Momos".
    const key = dishKey(dishName);
    if (!key) return null;
    return placeSel?.dishes.find((d) => dishKey(d.name) === key && d.kcal !== null) ?? null;
  }, [dishName, placeSel]);

  const placeNutrition = knownDish
    ? { kcal: knownDish.kcal ?? 0, protein: knownDish.protein ?? 0, carbs: 0, fat: 0, from: "what others logged" }
    : estimate
      ? { kcal: estimate.kcal, protein: estimate.protein, carbs: estimate.carbs ?? 0, fat: estimate.fat ?? 0, from: `similar to “${estimate.name}”` }
      : manual.kcal
        ? { kcal: Number(manual.kcal), protein: Number(manual.protein) || 0, carbs: 0, fat: 0, from: "your estimate" }
        : null;

  function submit() {
    let input: LogInput;
    if (mode === "recipe") {
      if (!recipe) return toast.error("Pick the recipe you ate.");
      input = { source: "recipe", slot, portion, rating, recipeId: recipe.id };
    } else if (mode === "place") {
      if (!placeSel) return toast.error("Pick where you ate.");
      if (dishName.trim().length < 2) return toast.error("What did you eat there?");
      if (!placeNutrition) return toast.error("Pick a similar dish or enter calories.");
      input = {
        source: "place",
        slot,
        portion,
        rating,
        placeId: placeSel.id,
        dishName: dishName.trim(),
        kcal: placeNutrition.kcal,
        protein: placeNutrition.protein,
        carbs: placeNutrition.carbs,
        fat: placeNutrition.fat,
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

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white/5 p-1.5">
        {(
          [
            ["recipe", "A recipe", ChefHat],
            ["place", "At a place", MapPin],
            ["custom", "Something else", PenLine],
          ] as const
        ).map(([m, label, Icon]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
              mode === m ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {mode === "recipe" && (
        <section className="space-y-3">
          <h2 className="font-semibold text-white">What did you cook?</h2>
          <RecipePicker value={recipe} onChange={setRecipe} placeholder="Search recipes: omelette, curry…" />
        </section>
      )}

      {mode === "place" && (
        <section className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-semibold text-white">Where did you eat?</h2>
            {placeSel ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4">
                <span className="flex items-center gap-2 font-semibold text-white">
                  <MapPin className="h-4 w-4 text-orange-400" /> {placeSel.name}
                </span>
                <button type="button" onClick={() => setPlaceSel(null)} aria-label="Change place" className="rounded-full p-2 text-zinc-400 hover:bg-white/10">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : location ? (
              <div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    value={placeQ}
                    onChange={(e) => setPlaceQ(e.target.value)}
                    placeholder="Search places near you"
                    aria-label="Search places near you"
                    className={`${field} pl-11`}
                  />
                </div>
                {places.results.length > 0 && (
                  <ul className="mt-2 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
                    {places.results.slice(0, 8).map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => choosePlace(p.id)} className="flex w-full justify-between gap-3 px-4 py-3 text-left hover:bg-white/5">
                          <span className="truncate text-zinc-200">{p.name}</span>
                          <span className="shrink-0 text-xs text-zinc-500">
                            {p.distanceM < 1000 ? `${p.distanceM} m` : `${(p.distanceM / 1000).toFixed(1)} km`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-zinc-500">
                  Not listed?{" "}
                  <Link href={`/places/new?lat=${location.lat}&lng=${location.lng}`} className="text-orange-400 underline">
                    Add the place
                  </Link>
                </p>
              </div>
            ) : (
              <p className="rounded-2xl bg-white/5 p-4 text-sm text-zinc-400">
                Set your area in{" "}
                <Link href="/profile" className="text-orange-400 underline">
                  your profile
                </Link>{" "}
                to search places near you, or pick one on{" "}
                <Link href="/explore" className="text-orange-400 underline">
                  Explore
                </Link>
                .
              </p>
            )}
          </div>

          {placeSel && (
            <div className="space-y-3">
              <h2 className="font-semibold text-white">What did you have?</h2>
              <input
                value={dishName}
                onChange={(e) => {
                  setDishName(e.target.value);
                  setEstimate(null);
                }}
                list="dish-suggestions"
                placeholder="e.g. Chicken biryani"
                aria-label="Dish name"
                className={field}
                maxLength={80}
              />
              <datalist id="dish-suggestions">
                {placeSel.dishes.map((d) => (
                  <option key={d.id} value={d.name} />
                ))}
              </datalist>
              {placeSel.dishes.length > 0 && !dishName && (
                <div className="flex flex-wrap gap-2">
                  {placeSel.dishes.slice(0, 6).map((d) => (
                    <button key={d.id} type="button" onClick={() => setDishName(d.name)} className={chip(false)}>
                      {d.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {placeSel && dishName.trim().length >= 2 && (
            <div className="space-y-3">
              <h2 className="font-semibold text-white">Nutrition</h2>
              {knownDish ? (
                <p className="rounded-2xl bg-white/5 p-4 text-sm text-zinc-300">
                  ≈{Math.round(knownDish.kcal ?? 0)} kcal · {Math.round(knownDish.protein ?? 0)}g protein, from
                  what others logged here.
                </p>
              ) : (
                <>
                  <p className="text-sm text-zinc-400">Pick the closest recipe so we can estimate it…</p>
                  <RecipePicker
                    key={dishName}
                    value={estimate}
                    onChange={setEstimate}
                    placeholder="Closest recipe"
                    initialQuery={dishName}
                  />
                  {!estimate && (
                    <div className="grid grid-cols-2 gap-3">
                      <input type="number" inputMode="numeric" placeholder="…or calories" aria-label="Calories" value={manual.kcal} onChange={(e) => setManual({ ...manual, kcal: e.target.value })} className={field} />
                      <input type="number" inputMode="numeric" placeholder="Protein (g)" aria-label="Protein" value={manual.protein} onChange={(e) => setManual({ ...manual, protein: e.target.value })} className={field} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      )}

      {mode === "custom" && (
        <section className="space-y-3">
          <h2 className="font-semibold text-white">What did you eat?</h2>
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
        <h2 className="font-semibold text-white">Meal</h2>
        <div className="flex flex-wrap gap-2">
          {SLOTS.map((s) => (
            <button key={s.value} type="button" onClick={() => setSlot(s.value)} className={chip(slot === s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-white">How much?</h2>
        <div className="flex flex-wrap gap-2">
          {PORTIONS.map((p) => (
            <button key={p} type="button" onClick={() => setPortion(p)} className={chip(portion === p)}>
              {p === 1 ? "Regular" : `${p}×`}
            </button>
          ))}
        </div>
      </section>

      {mode !== "custom" && (
        <section className="space-y-2">
          <h2 className="font-semibold text-white">How was it?</h2>
          <Stars value={rating} onChange={setRating} />
          {mode === "place" && (
            <p className="text-xs text-zinc-500">Your rating helps people nearby find what&apos;s actually good.</p>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-orange-500 text-lg font-bold text-white hover:bg-orange-600 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-5 w-5 animate-spin" />} Log it
      </button>
    </div>
  );
}
