import { describe, expect, it } from "vitest";
import table from "@/data/ingredients.json";
import type { IngredientTable } from "@/lib/nutrition/compute";
import { analyse } from "../lab";

// Same lines as the landing page hero demo: every one must resolve to a food with a weight.
const LINES = [
  "1 tbsp olive oil", "1 onion", "1 red pepper", "1 can chopped tomatoes (400g)", "4 large eggs", "50g feta",
  "300g chicken breast", "1 cup rice", "1 tbsp soy sauce", "1 avocado", "100g sweetcorn", "juice of 1 lime",
  "60g oats", "250ml milk", "150g greek yogurt", "1 banana", "1 tbsp peanut butter",
];

describe("hero demo", () => {
  it.each(LINES)("%s", (line) => {
    const [l] = analyse(line, table as IngredientTable).lines;
    expect(l.status).toBe("ok");
    expect(l.grams).toBeGreaterThan(0);
  });
});
