import { describe, expect, it } from "vitest";
import table from "@/data/ingredients.json";
import {
  computeRecipeNutrition,
  estimateServings,
  type IngredientTable,
} from "../compute";
import { resolveIngredientKey, singular } from "../normalize";

const t = table as IngredientTable;

describe("resolveIngredientKey", () => {
  it.each([
    ["Onions", "onion"],
    ["Chopped Red Onions", "red onion"],
    ["Plain Flour", "flour"],
    ["Gruyère", "gruyere"],
    ["Raw King Prawns", "prawn"],
    ["Birds-eye Chillies", "red chilli"],
    ["Free-range Eggs", "egg"],
    ["Chicken Thighs", "chicken thigh"],
  ])("%s → %s", (name, key) => {
    expect(resolveIngredientKey(name, t.foods, t.aliases)).toBe(key);
  });

  it("returns null for unknown foods", () => {
    expect(resolveIngredientKey("Unobtainium", t.foods, t.aliases)).toBeNull();
  });

  it("singularises common plurals", () => {
    expect(singular("tomatoes")).toBe("tomato");
    expect(singular("berries")).toBe("berry");
    expect(singular("chillies")).toBe("chilli");
    expect(singular("leaves")).toBe("leaf");
    expect(singular("asparagus")).toBe("asparagus");
  });
});

describe("computeRecipeNutrition", () => {
  it("matches USDA values for simple weights", () => {
    // 100 g of all-purpose flour ≈ 364 kcal
    const r = computeRecipeNutrition([{ name: "Plain Flour", measure: "100g" }], t);
    expect(r.total.kcal).toBeCloseTo(364, 0);
    expect(r.coverage).toBe(1);
  });

  it("converts counts and volumes through USDA portions", () => {
    const r = computeRecipeNutrition(
      [
        { name: "Eggs", measure: "2 large" }, // 2 × 50 g
        { name: "Butter", measure: "1 tbsp" }, // 14.2 g
      ],
      t,
    );
    expect(r.ingredients[0].grams).toBeCloseTo(100, 0);
    expect(r.ingredients[1].grams).toBeCloseTo(14.2, 1);
  });

  it("counts deep-frying oil as partly absorbed", () => {
    const r = computeRecipeNutrition([{ name: "Vegetable Oil", measure: "1 L" }], t);
    expect(r.ingredients[0].grams!).toBeLessThan(200);
  });

  it("excludes serving suggestions and keeps coverage honest", () => {
    const r = computeRecipeNutrition(
      [
        { name: "Rice", measure: "To serve" },
        { name: "Salt", measure: "to taste" },
        { name: "Unobtainium", measure: "100g" },
        { name: "Onion", measure: "1" },
      ],
      t,
    );
    expect(r.total.kcal).toBeCloseTo(44, 0); // only the onion
    expect(r.coverage).toBe(0.75);
  });
});

describe("estimateServings", () => {
  it("clamps to a sensible range", () => {
    expect(estimateServings(100, "Beef")).toBe(1);
    expect(estimateServings(2400, "Beef")).toBe(4);
    expect(estimateServings(99999, "Dessert")).toBe(12);
  });
});
