import { describe, expect, it } from "vitest";
import {
  planDay,
  portionFor,
  rng,
  slotMode,
  suitsSlot,
  type PlannerInput,
  type PlannerRecipe,
} from "../planner";

let nextId = 1;
const recipe = (p: Partial<PlannerRecipe>): PlannerRecipe => ({
  id: nextId++,
  name: "r",
  category: "Chicken",
  diet: "any",
  kcal: 600,
  protein: 40,
  carbs: 50,
  fat: 20,
  nutritionCoverage: 1,
  ...p,
});

const recipes: PlannerRecipe[] = [
  recipe({ category: "Breakfast", diet: "vegetarian", kcal: 450, protein: 25 }),
  recipe({ category: "Breakfast", diet: "vegan", kcal: 480, protein: 15 }),
  recipe({ category: "Breakfast", diet: "any", kcal: 520, protein: 30 }),
  recipe({ category: "Snack", diet: "vegetarian", kcal: 200, protein: 14 }),
  recipe({ category: "Chicken", kcal: 650, protein: 50 }),
  recipe({ category: "Beef", kcal: 700, protein: 45 }),
  recipe({ category: "Vegetarian", diet: "vegetarian", kcal: 550, protein: 20 }),
  recipe({ category: "Vegan", diet: "vegan", kcal: 500, protein: 22 }),
  recipe({ category: "Seafood", diet: "pescatarian", kcal: 480, protein: 38 }),
  recipe({ category: "Dessert", diet: "vegetarian", kcal: 400, protein: 5 }),
  recipe({ category: "Chicken", kcal: 600, protein: 45, nutritionCoverage: 0.4 }),
];

const base: PlannerInput = {
  targetKcal: 2200,
  targetProtein: 130,
  mealsPerDay: 3,
  cookPreference: "mostly_cook",
  dietType: "any",
  recipes,
  seed: 42,
};

describe("planner helpers", () => {
  it("rng is deterministic per seed", () => {
    const a = rng(7);
    const b = rng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("portions stay between half and double, in quarters", () => {
    expect(portionFor(600, 600)).toBe(1);
    expect(portionFor(300, 800)).toBe(2);
    expect(portionFor(1200, 400)).toBe(0.5);
    expect(portionFor(400, 500)).toBe(1.25);
  });

  it("maps categories to slots", () => {
    expect(suitsSlot("Breakfast", "breakfast")).toBe(true);
    expect(suitsSlot("Dessert", "dinner")).toBe(false);
    expect(suitsSlot("Chicken", "lunch")).toBe(true);
    expect(suitsSlot("Snack", "snack")).toBe(true);
  });

  it("decides cook vs eat-out from habits", () => {
    expect(slotMode("lunch", "mix")).toBe("eat_out");
    expect(slotMode("dinner", "mix")).toBe("cook");
    expect(slotMode("dinner", "mostly_eat_out")).toBe("eat_out");
    expect(slotMode("breakfast", "mostly_eat_out")).toBe("cook");
  });
});

describe("planDay", () => {
  it("plans one meal per slot that adds up close to the target", () => {
    const plan = planDay(base);
    expect(plan.map((m) => m.slot)).toEqual(["breakfast", "lunch", "dinner"]);
    const total = plan.reduce((s, m) => s + (m.kcal ?? 0), 0);
    expect(Math.abs(total - base.targetKcal) / base.targetKcal).toBeLessThan(0.15);
  });

  it("is reproducible for the same seed and varies with another", () => {
    expect(planDay(base)).toEqual(planDay(base));
    const seeds = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((seed) =>
        planDay({ ...base, seed }).map((m) => m.recipeId).join(","),
      ),
    );
    expect(seeds.size).toBeGreaterThan(1);
  });

  it("never repeats a recipe within a day", () => {
    for (let seed = 0; seed < 20; seed++) {
      const ids = planDay({ ...base, seed }).map((m) => m.recipeId).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("respects diet type", () => {
    const byId = new Map(recipes.map((r) => [r.id, r]));
    for (let seed = 0; seed < 20; seed++) {
      for (const m of planDay({ ...base, dietType: "vegan", seed })) {
        if (m.recipeId) expect(byId.get(m.recipeId)!.diet).toBe("vegan");
      }
    }
  });

  it("skips low-confidence recipes", () => {
    const lowId = recipes[recipes.length - 1].id;
    for (let seed = 0; seed < 20; seed++) {
      expect(planDay({ ...base, seed }).some((m) => m.recipeId === lowId)).toBe(false);
    }
  });

  it("leaves eat-out slots without a recipe", () => {
    const plan = planDay({ ...base, cookPreference: "mix" });
    const lunch = plan.find((m) => m.slot === "lunch")!;
    expect(lunch.mode).toBe("eat_out");
    expect(lunch.recipeId).toBeNull();
    expect(lunch.targetKcal).toBe(Math.round(2200 * 0.38));
  });

  it("adds a snack slot for four meals a day", () => {
    const plan = planDay({ ...base, mealsPerDay: 4 });
    expect(plan.map((m) => m.slot)).toEqual(["breakfast", "lunch", "snack", "dinner"]);
  });

  it("falls back to eat-out when nothing fits", () => {
    const plan = planDay({ ...base, recipes: [] });
    expect(plan.every((m) => m.mode === "eat_out")).toBe(true);
  });
});
