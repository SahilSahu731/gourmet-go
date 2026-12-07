import { describe, expect, it } from "vitest";
import table from "@/data/ingredients.json";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { analyse, energySplit, splitLine } from "../lab";

describe("splitLine", () => {
  it.each([
    ["200g chicken breast", "200g", "chicken breast"],
    ["2 large eggs", "2 large", "eggs"],
    ["1 1/2 cups rice", "1 1/2 cups", "rice"],
    ["½ tsp salt", "½ tsp", "salt"],
    ["pinch of salt", "pinch", "salt"],
    ["1 can chickpeas (400g)", "1 can (400g)", "chickpeas"],
    ["Chicken breast, 200g", "200g", "Chicken breast"],
    ["Rice: 1 cup", "1 cup", "Rice"],
    ["- 3 cloves garlic", "3 cloves", "garlic"],
    ["two tomatoes", "2", "tomatoes"],
    ["Salt to taste", "to taste", "Salt"],
    ["1 red onion", "1", "red onion"],
    ["Onion", "", "Onion"],
    ["Large onion", "", "Large onion"],
  ])("%s", (raw, measure, name) => {
    expect(splitLine(raw)).toEqual({ measure, name });
  });
});

describe("analyse", () => {
  it("adds up a simple list with USDA data", () => {
    const r = analyse("100g chicken breast\n1 tbsp olive oil\nsalt to taste\n1 cup dragonfruit glitter", table as IngredientTable);
    expect(r.lines.map((l) => l.status)).toEqual(["ok", "ok", "seasoning", "unknown-food"]);
    // ~120 kcal of chicken + ~120 kcal of oil
    expect(r.total.kcal).toBeGreaterThan(200);
    expect(r.total.kcal).toBeLessThan(290);
    expect(r.total.protein).toBeGreaterThan(20);
    expect(r.coverage).toBeCloseTo(0.75);
  });

  it("ignores blank lines", () => {
    expect(analyse("\n\n2 eggs\n\n", table as IngredientTable).lines).toHaveLength(1);
  });
});

describe("energySplit", () => {
  it("uses 4/4/9 kcal per gram", () => {
    const s = energySplit({ protein: 25, carbs: 25, fat: 0 });
    expect(s.protein).toBeCloseTo(0.5);
    expect(energySplit({ protein: 0, carbs: 0, fat: 0 })).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });
});

describe("presets", async () => {
  const { LAB_PRESETS } = await import("../lab-presets");
  it.each(LAB_PRESETS.map((p) => [p.name, p] as const))("%s is fully understood", (_, p) => {
    const r = analyse(p.text, table as IngredientTable);
    const bad = r.lines.filter((l) => l.status === "unknown-food" || l.status === "unknown-amount");
    expect(bad.map((l) => l.raw)).toEqual([]);
  });
});
