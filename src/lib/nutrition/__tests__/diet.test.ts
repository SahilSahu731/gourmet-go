import { describe, expect, it } from "vitest";
import { allowedDiets, classifyDiet } from "../diet";

describe("classifyDiet", () => {
  it.each([
    [["Chicken Thighs", "Onion"], null, "any"],
    [["Salmon", "Lemon"], null, "pescatarian"],
    [["Fish Sauce", "Rice Noodles"], null, "pescatarian"],
    [["Eggs", "Flour", "Sugar"], null, "vegetarian"],
    [["Coconut Milk", "Chickpeas", "Butter Beans"], null, "vegan"],
    [["Peanut Butter", "Oats"], null, "vegan"],
    [["Tofu", "Honey"], null, "vegetarian"],
    [["Vegetable Stock", "Lentils"], null, "vegan"],
    [["Beef Stock", "Onion"], null, "any"],
    [["Anything"], "Vegan", "vegan"],
  ])("%j → %s", (names, category, expected) => {
    expect(classifyDiet(names as string[], category as string | null)).toBe(expected);
  });

  it("lets vegetarians eat vegan food but not fish", () => {
    expect(allowedDiets("vegetarian")).toEqual(["vegan", "vegetarian"]);
  });
});
