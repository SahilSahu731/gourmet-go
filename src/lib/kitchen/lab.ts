/**
 * Nutrition Lab: analyse any ingredient list the way we analyse our recipes. Runs in the browser
 * with the same USDA table and parser the recipe pipeline uses.
 */
import {
  computeRecipeNutrition,
  type IngredientTable,
  type Macros,
} from "@/lib/nutrition/compute";
import { matchUnit } from "@/lib/nutrition/measure";

const WORD_NUMBERS: Record<string, string> = {
  a: "1",
  an: "1",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  twelve: "12",
  half: "0.5",
  dozen: "12",
};

const FRACTION = /^[½¼¾⅓⅔⅛⅜]$/;
const NUMERIC = /^\d+(?:[.,]\d+)?(?:\/\d+)?[a-z]*$|^\d*[½¼¾⅓⅔⅛⅜]$/;
const TRAILING_OPTIONAL = /[\s,;-]*\b(to taste|for (serving|garnish|frying|greasing)|to serve|optional)\s*$/i;

/**
 * Split one line of a recipe into an amount and an ingredient name.
 * "2 large eggs" → ["2 large", "eggs"]; "chicken breast, 200g" → ["200g", "chicken breast"];
 * "1 can chickpeas (400g)" → ["1 can (400g)", "chickpeas"]; "pinch of salt" → ["pinch", "salt"].
 */
export function splitLine(raw: string): { measure: string; name: string } {
  let line = raw
    .replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, "") // list bullets "- ", "1. "
    .replace(/\s+/g, " ")
    .trim();
  if (!line) return { measure: "", name: "" };

  const extras: string[] = [];
  line = line.replace(/\(([^)]*)\)/g, (_, inner: string) => {
    extras.push(`(${inner})`);
    return " ";
  });
  const optional = line.match(TRAILING_OPTIONAL);
  if (optional) {
    extras.push(optional[1]);
    line = line.slice(0, optional.index).trim();
  }

  const tokens = line.split(" ").filter(Boolean);
  const taken: string[] = [];
  let i = 0;
  for (; i < tokens.length; i++) {
    const t = tokens[i].toLowerCase().replace(/[,:]$/, "");
    if (NUMERIC.test(t) || FRACTION.test(t)) {
      taken.push(t);
    } else if (i === 0 && t in WORD_NUMBERS && tokens.length > 1) {
      taken.push(WORD_NUMBERS[t]);
    } else if ((t === "x" || t === "×") && taken.length) {
      taken.push("x");
    } else if (t === "of" && taken.length) {
      continue;
    } else if (matchUnit(t) && (taken.length || !["large", "medium", "small", "whole"].includes(t)) && i < tokens.length - 1) {
      taken.push(t);
    } else {
      break;
    }
  }
  let measure = taken.join(" ");
  let name = tokens.slice(i).join(" ");

  // "Chicken breast, 200g" / "Chicken breast - 200 g" / "Rice: 1 cup"
  if (!measure) {
    const m = name.match(/^(.*?)\s*(?:,|:|\s-|–)\s*(\d.*)$/);
    if (m) {
      name = m[1];
      measure = m[2];
    }
  }
  name = name.replace(/^of\s+/i, "").replace(/[,;:.]+$/, "").trim();
  measure = [measure, ...extras].filter(Boolean).join(" ").trim();
  return { measure, name };
}

export type LineStatus = "ok" | "seasoning" | "unknown-food" | "unknown-amount";

export interface LabLine {
  raw: string;
  name: string;
  measure: string;
  key: string | null;
  food: string | null;
  grams: number | null;
  macros: Macros;
  status: LineStatus;
}

export interface LabResult {
  lines: LabLine[];
  total: Macros;
  coverage: number;
}

export function analyse(text: string, table: IngredientTable): LabResult {
  const rows = text
    .split(/\r?\n/)
    .map((raw) => ({ raw: raw.trim(), ...splitLine(raw) }))
    .filter((r) => r.name);
  const n = computeRecipeNutrition(
    rows.map((r) => ({ name: r.name, measure: r.measure })),
    table,
  );
  const lines = n.ingredients.map((ing, i): LabLine => {
    const food = ing.key ? table.foods[ing.key] : undefined;
    const status: LineStatus = !ing.key
      ? "unknown-food"
      : ing.grams !== null
        ? "ok"
        : ing.covered
          ? "seasoning"
          : "unknown-amount";
    return {
      raw: rows[i].raw,
      name: ing.name,
      measure: ing.measure,
      key: ing.key,
      food: food?.description ?? null,
      grams: ing.grams,
      macros: ing.macros,
      status,
    };
  });
  return { lines, total: n.total, coverage: n.coverage };
}

/** Energy split by macro (4/4/9 kcal per gram), as fractions that sum to 1. */
export function energySplit(m: Pick<Macros, "protein" | "carbs" | "fat">) {
  const p = m.protein * 4;
  const c = m.carbs * 4;
  const f = m.fat * 9;
  const sum = p + c + f;
  if (sum <= 0) return { protein: 0, carbs: 0, fat: 0 };
  return { protein: p / sum, carbs: c / sum, fat: f / sum };
}
