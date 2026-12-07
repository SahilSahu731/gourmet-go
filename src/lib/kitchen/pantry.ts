/**
 * Fridge Raid: rank recipes by how much of them you can already make from what's in your kitchen.
 * Pure and deterministic, so it's easy to test and cheap to run on every request.
 */
import { NEGLIGIBLE } from "@/lib/nutrition/compute";

/** Things almost every kitchen has. Counted as "have" when the basics toggle is on. */
export const STAPLES = new Set([
  "water",
  "salt",
  "black pepper",
  "olive oil",
  "vegetable oil",
  "sunflower oil",
  "canola oil",
  "sugar",
]);

/** Cuts and parts: picking "chicken" means you have chicken breast, thighs, wings… */
const PARTS = new Set([
  "breast",
  "thigh",
  "leg",
  "wing",
  "drumstick",
  "yolk",
  "white",
  "juice",
  "zest",
  "chop",
  "shoulder",
  "belly",
]);

/**
 * Does having `have` cover a recipe that needs `need`?
 * Exact, a variety of it ("onion" → "red onion", "yogurt" → "greek yogurt"),
 * or a part of it ("chicken" → "chicken thigh", "lemon" → "lemon juice").
 * Not the other way round, and not products ("chicken" ≠ "chicken stock", "egg" ≠ "egg noodle").
 */
export function covers(have: string, need: string): boolean {
  if (have === need) return true;
  if (need.endsWith(` ${have}`)) return true;
  if (need.startsWith(`${have} `)) return PARTS.has(need.slice(have.length + 1));
  return false;
}

export interface PantryIngredient {
  /** Canonical ingredient key, or null when we couldn't identify it. */
  key: string | null;
  name: string;
  /** "To taste", "for serving" and the like: never counted as missing. */
  optional: boolean;
}

export interface PantryRecipe<T = unknown> {
  id: number;
  ingredients: PantryIngredient[];
  data: T;
}

export interface PantryMatch<T = unknown> {
  id: number;
  data: T;
  /** Ingredients you have (display names, deduped). */
  have: string[];
  /** Ingredients you'd still need (display names, deduped). */
  missing: string[];
  /** How many of the ingredients you have came from what you picked (not the basics). */
  picked: number;
  /** Share of the counted ingredients you have, 0–1. */
  score: number;
}

/** What a recipe really asks for: deduped, without seasoning and optional extras. */
export function countedIngredients(ingredients: PantryIngredient[]): PantryIngredient[] {
  const seen = new Set<string>();
  const out: PantryIngredient[] = [];
  for (const i of ingredients) {
    if (i.optional) continue;
    if (i.key && NEGLIGIBLE.has(i.key)) continue;
    const id = i.key ?? i.name.trim().toLowerCase();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(i);
  }
  return out;
}

export function matchPantry<T>(
  recipes: PantryRecipe<T>[],
  selected: Iterable<string>,
  { basics = true, limit = 48 }: { basics?: boolean; limit?: number } = {},
): PantryMatch<T>[] {
  const chosen = [...new Set(selected)];
  if (!chosen.length) return [];
  const pool = basics ? [...chosen, ...STAPLES] : chosen;
  const haveKey = (key: string) => pool.some((h) => covers(h, key));
  const pickedKey = (key: string) => chosen.some((h) => covers(h, key));

  const matches: PantryMatch<T>[] = [];
  for (const r of recipes) {
    const counted = countedIngredients(r.ingredients);
    if (counted.length < 2) continue;
    const have: string[] = [];
    const missing: string[] = [];
    let fromPicked = 0;
    for (const i of counted) {
      if (i.key && haveKey(i.key)) {
        have.push(i.key);
        if (pickedKey(i.key)) fromPicked++;
      } else {
        missing.push(i.key ?? i.name.trim().toLowerCase());
      }
    }
    // Staples alone don't make a match: at least one thing you picked must be in it.
    if (fromPicked === 0) continue;
    matches.push({ id: r.id, data: r.data, have, missing, picked: fromPicked, score: have.length / counted.length });
  }

  matches.sort(
    (a, b) =>
      a.missing.length - b.missing.length ||
      b.picked - a.picked ||
      b.have.length - a.have.length ||
      b.score - a.score ||
      a.id - b.id,
  );
  return matches.slice(0, limit);
}

/** How often each ingredient key appears across recipes: used to order the picker. */
export function keyFrequency(recipes: PantryRecipe[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const r of recipes) {
    for (const i of countedIngredients(r.ingredients)) {
      if (i.key) freq.set(i.key, (freq.get(i.key) ?? 0) + 1);
    }
  }
  return freq;
}
