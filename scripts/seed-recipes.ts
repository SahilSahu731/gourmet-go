/**
 * Imports every TheMealDB recipe into our database with nutrition computed
 * from USDA ingredient data. Safe to re-run: recipes are upserted.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { createDb } from "../src/db/client";
import { recipe, recipeIngredient } from "../src/db/schema";
import table from "../src/data/ingredients.json";
import {
  computeRecipeNutrition,
  estimateServings,
  type IngredientTable,
} from "../src/lib/nutrition/compute";
import { classifyDiet } from "../src/lib/nutrition/diet";
import { SIMPLE_MEALS } from "../src/data/simple-meals";

interface MealDbMeal {
  idMeal: string;
  strMeal: string;
  strCategory: string | null;
  strArea: string | null;
  strInstructions: string | null;
  strMealThumb: string | null;
  strTags: string | null;
  strYoutube: string | null;
  [key: string]: string | null;
}

const KEY = process.env.MEALDB_API_KEY || "1";
const BASE = `https://www.themealdb.com/api/json/v1/${KEY}`;

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const res = await fetch(url, { headers: { "user-agent": "gourmet-go-seed/1.0" } });
  if (!res.ok) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`${res.status} ${res.statusText} for ${url}`);
  }
  return res.json() as Promise<T>;
}

async function fetchAllMeals(): Promise<MealDbMeal[]> {
  const meals = new Map<string, MealDbMeal>();
  for (const letter of "abcdefghijklmnopqrstuvwxyz") {
    const data = await fetchJson<{ meals: MealDbMeal[] | null }>(
      `${BASE}/search.php?f=${letter}`,
    );
    for (const m of data.meals ?? []) meals.set(m.idMeal, m);
    process.stdout.write(`\r  fetched ${meals.size} recipes (${letter})`);
  }
  process.stdout.write("\n");
  return [...meals.values()];
}

function ingredientsOf(m: MealDbMeal) {
  const items: { name: string; measure: string }[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m[`strIngredient${i}`] ?? "").trim();
    if (name) items.push({ name, measure: (m[`strMeasure${i}`] ?? "").trim() });
  }
  return items;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

async function main() {
  const db = createDb();
  console.log("→ Downloading recipes from TheMealDB");
  const meals = await fetchAllMeals();

  console.log("→ Computing nutrition and saving");
  let saved = 0;
  for (const m of meals) {
    const items = ingredientsOf(m);
    const n = computeRecipeNutrition(items, table as IngredientTable);
    const servings = estimateServings(n.total.kcal, m.strCategory);
    const values = {
      mealdbId: m.idMeal,
      name: m.strMeal.trim(),
      category: m.strCategory,
      cuisine: m.strArea && m.strArea !== "Unknown" ? m.strArea : null,
      image: m.strMealThumb,
      instructions: (m.strInstructions ?? "").trim(),
      youtube: m.strYoutube || null,
      tags: (m.strTags ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      diet: classifyDiet(
        items.map((i) => i.name),
        m.strCategory,
      ),
      servings,
      kcal: round1(n.total.kcal / servings),
      protein: round1(n.total.protein / servings),
      carbs: round1(n.total.carbs / servings),
      fat: round1(n.total.fat / servings),
      fiber: round1(n.total.fiber / servings),
      nutritionCoverage: Math.round(n.coverage * 100) / 100,
    };

    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(recipe)
        .values(values)
        .onConflictDoUpdate({ target: recipe.mealdbId, set: values })
        .returning({ id: recipe.id });
      await tx.delete(recipeIngredient).where(sql`${recipeIngredient.recipeId} = ${row.id}`);
      if (n.ingredients.length) {
        await tx.insert(recipeIngredient).values(
          n.ingredients.map((ing, position) => ({
            recipeId: row.id,
            position,
            name: ing.name,
            measure: ing.measure,
            grams: ing.grams === null ? null : round1(ing.grams),
            ingredientKey: ing.key,
          })),
        );
      }
    });
    saved++;
    if (saved % 50 === 0) process.stdout.write(`\r  saved ${saved}/${meals.length}`);
  }
  console.log(`\r✔ Saved ${saved} TheMealDB recipes`);

  console.log("→ Saving GourmetGo simple meals");
  for (const meal of SIMPLE_MEALS) {
    const n = computeRecipeNutrition(meal.ingredients, table as IngredientTable);
    const values = {
      slug: meal.slug,
      name: meal.name,
      category: meal.category,
      cuisine: null,
      image: null,
      instructions: meal.steps.join("\n"),
      youtube: null,
      tags: ["quick"],
      minutes: meal.minutes,
      diet: classifyDiet(meal.ingredients.map((i) => i.name), null),
      servings: 1,
      kcal: round1(n.total.kcal),
      protein: round1(n.total.protein),
      carbs: round1(n.total.carbs),
      fat: round1(n.total.fat),
      fiber: round1(n.total.fiber),
      nutritionCoverage: Math.round(n.coverage * 100) / 100,
    };
    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(recipe)
        .values(values)
        .onConflictDoUpdate({ target: recipe.slug, set: values })
        .returning({ id: recipe.id });
      await tx.delete(recipeIngredient).where(sql`${recipeIngredient.recipeId} = ${row.id}`);
      await tx.insert(recipeIngredient).values(
        n.ingredients.map((ing, position) => ({
          recipeId: row.id,
          position,
          name: ing.name,
          measure: ing.measure,
          grams: ing.grams === null ? null : round1(ing.grams),
          ingredientKey: ing.key,
        })),
      );
    });
    console.log(`  ${meal.name}: ${Math.round(n.total.kcal)} kcal, ${Math.round(n.total.protein)}g protein, coverage ${Math.round(n.coverage * 100)}%`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
