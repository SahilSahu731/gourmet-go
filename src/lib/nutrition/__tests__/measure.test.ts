import { describe, expect, it } from "vitest";
import { parseMeasure } from "../measure";

describe("parseMeasure", () => {
  it.each([
    ["250g", 250, "g"],
    ["1 kg", 1000, "g"],
    ["1/2 kg chopped", 500, "g"],
    ["150g/6oz", 150, "g"],
    ["1 lb", 453.6, "g"],
    ["16 oz", 453.6, "g"],
    ["275ml", 275, "ml"],
    ["1 L", 1000, "ml"],
    ["1 1/2 cups", 1.5, "cup"],
    ["1-½ cups", 1.5, "cup"],
    ["1 and 1/8 cup", 1.125, "cup"],
    ["2 tbs chopped", 2, "tbsp"],
    ["10 tblsp", 10, "tbsp"],
    ["½ tsp", 0.5, "tsp"],
    ["1-2tbsp", 1.5, "tbsp"],
    ["6-8 slices", 7, "slice"],
    ["3 cloves", 3, "clove"],
    ["1 large clove", 1, "clove"],
    ["2 large", 2, "large"],
    ["4", 4, "each"],
    ["1 can", 1, "can"],
    ["pinch", 1, "pinch"],
    ["2 x 400g", 800, "g"],
    ["3 400g Cans", 1200, "g"],
    ["1 1/2 cups (360 milliliters)", 360, "ml"],
    ["6 tablespoons (85 grams)", 85, "g"],
    ["Juice of 2", 2, "juice"],
    ["Zest and juice of 1", 1, "zest"],
  ])("%s → %s %s", (raw, qty, unit) => {
    const m = parseMeasure(raw);
    expect(m.unit).toBe(unit);
    expect(m.qty).toBeCloseTo(qty, 3);
  });

  it("marks serving notes as optional", () => {
    expect(parseMeasure("To taste").optional).toBe(true);
    expect(parseMeasure("For brushing").optional).toBe(true);
    expect(parseMeasure("Garnish").qty).toBeNull();
  });

  it("handles empty input", () => {
    expect(parseMeasure("")).toEqual({ qty: null, unit: null, optional: false });
  });
});
