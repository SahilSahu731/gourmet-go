/**
 * Builds src/data/ingredients.json from the USDA FoodData Central
 * "SR Legacy" CSV download (public domain).
 *
 *   1. Download and unzip:
 *      https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
 *   2. npm run data:ingredients -- <path to the unzipped folder>
 */
import fs from "node:fs";
import path from "node:path";
import { ALIASES, CANON } from "./data/ingredient-sources";
import type { FoodData, IngredientTable } from "../src/lib/nutrition/compute";

const NUTRIENTS: Record<string, keyof FoodData["per100"]> = {
  "1008": "kcal",
  "1003": "protein",
  "1005": "carbs",
  "1004": "fat",
  "1079": "fiber",
};

/** Minimal RFC 4180 CSV reader (quoted fields, escaped quotes). */
function* readCsv(file: string): Generator<Record<string, string>> {
  const text = fs.readFileSync(file, "utf8");
  let header: string[] | null = null;
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (!header) header = row;
      else if (row.length > 1) {
        yield Object.fromEntries(header.map((h, j) => [h, row[j] ?? ""]));
      }
      row = [];
    } else field += c;
  }
}

/** Map a USDA portion modifier ("cup, chopped", "medium (2-1/2\" dia)") to our unit. */
function portionUnit(modifier: string, unitName: string): string | null {
  const text = `${unitName === "undetermined" ? "" : unitName} ${modifier}`
    .toLowerCase()
    .trim();
  const first = text.split(/[\s,(]+/)[0];
  const table: [RegExp, string][] = [
    [/^cups?$/, "cup"],
    [/^(tbsp|tablespoons?)$/, "tbsp"],
    [/^(tsp|teaspoons?)$/, "tsp"],
    [/^(extra|jumbo)$/, "xl"],
    [/^large$/, "large"],
    [/^medium$/, "medium"],
    [/^small$/, "small"],
    [/^cloves?$/, "clove"],
    [/^slices?$/, "slice"],
    [/^sticks?$/, "stick"],
    [/^stalks?$/, "stalk"],
    [/^(heads?|bulbs?)$/, "head"],
    [/^(leaf|leaves)$/, "leaf"],
    [/^sprigs?$/, "sprig"],
    [/^(fillets?|filets?|breasts?|thighs?|legs?|wings?|chops?|steaks?)$/, "fillet"],
    [/^(each|whole|fruit|unit|egg|onion|banana|lemon|lime|pepper|tomato|potato|carrot|apple|orange|avocado|mango|pear|peach)$/, "each"],
    [/^(pieces?|links?|sausages?)$/, "piece"],
  ];
  for (const [re, unit] of table) if (re.test(first)) return unit;
  // "potato large (3\" to 4-1/4\" dia)", "pepper, medium": size word later on
  const size = text.match(/\b(large|medium|small)\b/);
  if (size) return size[1];
  return null;
}

function main() {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(path.join(dir, "food.csv"))) {
    console.error("Usage: npm run data:ingredients -- <unzipped SR Legacy folder>");
    process.exit(1);
  }

  const wanted = new Map<string, string[]>(); // description → keys
  for (const [key, desc] of Object.entries(CANON)) {
    wanted.set(desc, [...(wanted.get(desc) ?? []), key]);
  }

  const fdcByDesc = new Map<string, number>();
  for (const r of readCsv(path.join(dir, "food.csv"))) {
    if (wanted.has(r.description)) fdcByDesc.set(r.description, Number(r.fdc_id));
  }

  const missing = [...wanted.keys()].filter((d) => !fdcByDesc.has(d));
  if (missing.length) {
    console.error(`✖ ${missing.length} USDA descriptions not found:`);
    for (const d of missing) console.error(`   - ${wanted.get(d)!.join(", ")}: "${d}"`);
    process.exit(1);
  }

  const ids = new Set(fdcByDesc.values());
  const per100 = new Map<number, FoodData["per100"]>();
  for (const r of readCsv(path.join(dir, "food_nutrient.csv"))) {
    const fdc = Number(r.fdc_id);
    const nutrient = NUTRIENTS[r.nutrient_id];
    if (!nutrient || !ids.has(fdc)) continue;
    const entry = per100.get(fdc) ?? { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    entry[nutrient] = Number(r.amount) || 0;
    per100.set(fdc, entry);
  }

  const units = new Map<string, string>();
  for (const r of readCsv(path.join(dir, "measure_unit.csv"))) units.set(r.id, r.name);

  const portions = new Map<number, Record<string, number>>();
  for (const r of readCsv(path.join(dir, "food_portion.csv"))) {
    const fdc = Number(r.fdc_id);
    if (!ids.has(fdc)) continue;
    const unit = portionUnit(r.modifier, units.get(r.measure_unit_id) ?? "");
    const amount = Number(r.amount) || 1;
    const grams = Number(r.gram_weight);
    if (!unit || !grams) continue;
    const entry = portions.get(fdc) ?? {};
    if (!(unit in entry)) entry[unit] = Math.round((grams / amount) * 10) / 10; // first wins
    portions.set(fdc, entry);
  }

  const foods: Record<string, FoodData> = {};
  for (const [key, desc] of Object.entries(CANON)) {
    const fdcId = fdcByDesc.get(desc)!;
    const { cup, tbsp, tsp, ...rest } = portions.get(fdcId) ?? {};
    foods[key] = {
      fdcId,
      description: desc,
      per100: per100.get(fdcId)!,
      volume: { cup, tbsp, tsp },
      units: rest,
    };
  }

  const badAliases = Object.entries(ALIASES).filter(([, k]) => !(k in foods));
  if (badAliases.length) {
    console.error("✖ Aliases pointing at unknown keys:", badAliases);
    process.exit(1);
  }

  const out: IngredientTable = { foods, aliases: ALIASES };
  const file = path.join(process.cwd(), "src/data/ingredients.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
  console.log(`✔ Wrote ${Object.keys(foods).length} foods, ${Object.keys(ALIASES).length} aliases → ${file}`);
}

main();
