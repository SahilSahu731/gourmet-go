import { describe, expect, it } from "vitest";
import table from "@/data/ingredients.json";
import { aggregateGroceries, aisleFor, formatGrams } from "../groceries";

describe("aisleFor", () => {
  it.each([
    ["red pepper", "Produce"],
    ["black pepper", "Herbs & spices"],
    ["peanut butter", "Pantry & baking"],
    ["butter", "Dairy & eggs"],
    ["olive oil", "Pantry & baking"],
    ["black olive", "Tins, jars & sauces"],
    ["coconut milk", "Tins, jars & sauces"],
    ["chicken stock", "Tins, jars & sauces"],
    ["chicken thigh", "Meat & fish"],
    ["egg noodle", "Grains & bakery"],
    ["kidney bean", "Tins, jars & sauces"],
    ["green bean", "Produce"],
    ["cocoa powder", "Pantry & baking"],
    ["strawberry", "Produce"],
  ])("%s → %s", (key, aisle) => {
    expect(aisleFor(key)).toBe(aisle);
  });

  it("files almost every known ingredient somewhere specific", () => {
    const other = Object.keys(table.foods).filter((k) => aisleFor(k) === "Other");
    expect(other.length).toBeLessThan(8);
  });
});

describe("aggregateGroceries", () => {
  it("scales by portion, sums across recipes and groups by aisle", () => {
    const groups = aggregateGroceries([
      { key: "onion", name: "Onion", grams: 300, measure: "2", factor: 0.5, recipeId: 1 },
      { key: "onion", name: "onions", grams: 100, measure: "1", factor: 1, recipeId: 2 },
      { key: "salt", name: "Salt", grams: null, measure: "to taste", factor: 1, recipeId: 1 },
      { key: "water", name: "Water", grams: 500, measure: "500ml", factor: 1, recipeId: 1 },
      { key: null, name: "Za'atar", grams: null, measure: "1 tbsp", factor: 1, recipeId: 2 },
    ]);
    const produce = groups.find((g) => g.aisle === "Produce")!;
    expect(produce.items).toEqual([{ label: "Onion", grams: 250, extras: [], recipes: 2 }]);
    const spices = groups.find((g) => g.aisle === "Herbs & spices")!;
    expect(spices.items[0]).toMatchObject({ label: "Salt", grams: null, extras: ["to taste"] });
    expect(groups.flatMap((g) => g.items).some((i) => i.label === "Water")).toBe(false);
    expect(groups.at(-1)!.aisle).toBe("Other");
  });
});

describe("formatGrams", () => {
  it("rounds like a shopping list", () => {
    expect(formatGrams(3.2)).toBe("3 g");
    expect(formatGrams(47)).toBe("45 g");
    expect(formatGrams(234)).toBe("230 g");
    expect(formatGrams(1260)).toBe("1.3 kg");
  });
});
