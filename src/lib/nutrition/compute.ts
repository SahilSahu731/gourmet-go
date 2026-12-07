import { parseMeasure, type ParsedMeasure } from "./measure";
import { resolveIngredientKey } from "./normalize";

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface FoodData {
  fdcId: number;
  description: string;
  /** Nutrients per 100 g. */
  per100: Macros;
  /** Grams per cup / tbsp / tsp where USDA has them. */
  volume: { cup?: number; tbsp?: number; tsp?: number };
  /** Grams per countable unit: medium, large, clove, slice, stick… */
  units: Record<string, number>;
}

export interface IngredientTable {
  foods: Record<string, FoodData>;
  aliases: Record<string, string>;
}

/** Foods whose amount barely matters (seasoning) when we can't quantify it. */
export const NEGLIGIBLE = new Set([
  "salt",
  "black pepper",
  "white pepper",
  "cayenne",
  "paprika",
  "cumin",
  "coriander seed",
  "cinnamon",
  "nutmeg",
  "allspice",
  "bay leaf",
  "cardamom",
  "turmeric",
  "ground ginger",
  "clove",
  "garlic powder",
  "onion powder",
  "chili powder",
  "curry powder",
  "dried oregano",
  "dried thyme",
  "dried basil",
  "dried rosemary",
  "dried parsley",
  "dried mint",
  "marjoram",
  "sage",
  "saffron",
  "fennel seed",
  "mustard seed",
  "dill seed",
  "parsley",
  "coriander",
  "basil",
  "thyme",
  "rosemary",
  "dill",
  "mint",
  "chive",
  "lemongrass",
  "vanilla extract",
  "baking powder",
  "baking soda",
  "yeast",
  "water",
  "lemon zest",
  "hot sauce",
  "worcestershire sauce",
  "rose water",
  "almond extract",
]);

/**
 * Typical weight of one item when USDA has no "medium"/"each" portion,
 * e.g. "2 chicken breasts" or "4 garlic" (cloves).
 */
const DEFAULT_EACH: Record<string, number> = {
  garlic: 3,
  "chicken breast": 170,
  "chicken thigh": 110,
  "chicken leg": 250,
  "chicken drumstick": 110,
  "chicken wing": 90,
  chicken: 1400,
  cucumber: 300,
  celery: 40,
  shallot: 40,
  "spring onion": 15,
  cabbage: 900,
  "red cabbage": 900,
  lettuce: 360,
  "stock cube": 10,
  sausage: 70,
  chorizo: 100,
  prawn: 15,
  "pita bread": 60,
  tortilla: 45,
  "burger bun": 50,
  bread: 60, // "2 bread" in a sandwich recipe means two rolls, not two loaves
  celeriac: 700,
  "chicken stock": 10, // "1 chicken stock" is almost always a cube
  "beef stock": 10,
  "vegetable stock": 10,
  "filo pastry": 19,
  "puff pastry": 320,
  "shortcrust pastry": 320,
  plantain: 180,
  beetroot: 82,
  apricot: 35,
  "dried apricot": 7,
  prune: 10,
  walnut: 5,
  cashew: 1.5,
  squid: 150,
  broccoli: 300,
  tofu: 400,
  "egg noodle": 50,
  "salt cod": 300,
  aubergine: 450,
  courgette: 200,
  leek: 90,
  fennel: 230,
  "butternut squash": 1000,
  pumpkin: 2000,
  "red chilli": 15,
  "green chilli": 15,
  jalapeno: 14,
  "bay leaf": 0.2,
  cinnamon: 3,
  "vanilla extract": 5,
  steak: 250,
  "pork chop": 200,
  salmon: 170,
  cod: 170,
  "white fish": 170,
  lamb: 250,
  "egg yolk": 17,
  "egg white": 33,
};

const OILS = new Set([
  "olive oil",
  "vegetable oil",
  "sunflower oil",
  "sesame oil",
  "coconut oil",
  "canola oil",
  "peanut oil",
  "lard",
  "shortening",
]);

const ML_PER: Record<"cup" | "tbsp" | "tsp", number> = {
  cup: 236.6,
  tbsp: 14.8,
  tsp: 4.93,
};

const LOOSE_GRAMS: Record<string, number> = {
  can: 400,
  pack: 200,
  handful: 30,
  bunch: 50,
  knob: 15,
  pinch: 0.4,
  dash: 0.6,
  splash: 10,
  sprinkle: 2,
  frying: 15, // oil absorbed when frying a portion
  juice: 30, // juice of one lemon/lime
  zest: 2,
};

function volumeGrams(food: FoodData | undefined, unit: "cup" | "tbsp" | "tsp") {
  const v = food?.volume ?? {};
  if (v[unit]) return v[unit]!;
  // Derive from whichever volume we do know (1 cup = 16 tbsp = 48 tsp).
  const perMl = v.cup
    ? v.cup / ML_PER.cup
    : v.tbsp
      ? v.tbsp / ML_PER.tbsp
      : v.tsp
        ? v.tsp / ML_PER.tsp
        : 1; // unknown density: assume water-like
  return perMl * ML_PER[unit];
}

function unitGrams(
  food: FoodData | undefined,
  unit: string,
  key: string | null = null,
): number | null {
  if (!food) return null;
  const u = food.units;
  if (u[unit]) return u[unit];
  const each =
    u.medium ??
    u.each ??
    (key ? DEFAULT_EACH[key] : undefined) ??
    u.large ??
    u.small ??
    u.fillet ??
    u.clove ??
    u.slice ??
    null;
  switch (unit) {
    case "each":
    case "piece":
      return each;
    case "large":
      return u.large ?? (each ? each * 1.35 : null);
    case "small":
      return u.small ?? (each ? each * 0.65 : null);
    case "medium":
      return each;
    case "fillet":
      return u.fillet ?? (key ? DEFAULT_EACH[key] : undefined) ?? 170;
    case "slice":
      return u.slice ?? 30;
    case "head":
      return u.head ?? (u.clove ? u.clove * 10 : 500);
    case "stalk":
      return u.stalk ?? 40;
    case "leaf":
      return u.leaf ?? 0.5;
    case "sprig":
      return u.sprig ?? 1;
    case "stick":
      return u.stick ?? 113;
    case "clove":
      return u.clove ?? 3;
    case "cm":
      return 4; // a centimetre of ginger root or similar
    default:
      return null;
  }
}

/** Convert one parsed measure into grams for this food, or null if unknown. */
export function measureToGrams(
  parsed: ParsedMeasure,
  food: FoodData | undefined,
  key: string | null = null,
): number | null {
  const { qty, unit } = parsed;
  if (qty === null || unit === null) return null;
  switch (unit) {
    case "g":
      return qty;
    case "ml":
      return qty * (volumeGrams(food, "cup") / ML_PER.cup);
    case "cup":
    case "tbsp":
    case "tsp":
      return qty * volumeGrams(food, unit);
    default: {
      if (unit in LOOSE_GRAMS) return qty * LOOSE_GRAMS[unit];
      const g = unitGrams(food, unit, key);
      return g === null ? null : qty * g;
    }
  }
}

export interface IngredientResult {
  name: string;
  measure: string;
  key: string | null;
  grams: number | null;
  /** We could account for this ingredient's nutrition (or it's negligible). */
  covered: boolean;
  macros: Macros;
}

export interface RecipeNutrition {
  total: Macros;
  coverage: number;
  ingredients: IngredientResult[];
}

const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

export function computeRecipeNutrition(
  items: { name: string; measure: string }[],
  table: IngredientTable,
): RecipeNutrition {
  const total = { ...ZERO };
  let covered = 0;

  const ingredients = items.map(({ name, measure }) => {
    const key = resolveIngredientKey(name, table.foods, table.aliases);
    const food = key ? table.foods[key] : undefined;
    const parsed = parseMeasure(measure);
    let grams = measureToGrams(parsed, food, key);

    // A bare "Onion" usually means one of them.
    if (grams === null && parsed.qty === null && !parsed.optional && food) {
      grams = unitGrams(food, "each", key);
    }

    // Deep-frying: most of the oil stays in the pan. Count ~15% as absorbed.
    if (key && OILS.has(key) && grams !== null && grams > 200) {
      grams = Math.round(grams * 0.15);
    }

    const negligible = key !== null && NEGLIGIBLE.has(key);
    // "Rice: to serve", "Oil: for brushing" are served alongside, not part of the dish.
    const servedAlongside = parsed.optional && grams === null;
    const ok = Boolean(food && grams !== null) || negligible || servedAlongside;
    if (ok) covered++;

    const macros = { ...ZERO };
    if (food && grams !== null) {
      for (const k of Object.keys(macros) as (keyof Macros)[]) {
        macros[k] = (food.per100[k] * grams) / 100;
        total[k] += macros[k];
      }
    }
    return { name, measure, key, grams, covered: ok, macros };
  });

  return {
    total,
    coverage: items.length ? covered / items.length : 0,
    ingredients,
  };
}

/** Typical calories per serving by recipe category, used to guess servings. */
const KCAL_PER_SERVING: Record<string, number> = {
  Dessert: 380,
  Breakfast: 450,
  Side: 250,
  Starter: 300,
  Miscellaneous: 450,
};

/** TheMealDB has no serving counts, so estimate one from total energy. */
export function estimateServings(totalKcal: number, category: string | null) {
  const per = (category && KCAL_PER_SERVING[category]) || 600;
  return Math.min(12, Math.max(1, Math.round(totalKcal / per)));
}
