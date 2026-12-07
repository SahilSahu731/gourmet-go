import { describe, expect, it } from "vitest";
import { countedIngredients, covers, keyFrequency, matchPantry, type PantryRecipe } from "../pantry";

const ing = (key: string | null, name = key ?? "", optional = false) => ({ key, name, optional });
const recipes: PantryRecipe<string>[] = [
  { id: 1, data: "Omelette", ingredients: [ing("egg"), ing("butter"), ing("salt"), ing("cheddar")] },
  { id: 2, data: "Shakshuka", ingredients: [ing("egg"), ing("tomato"), ing("red onion"), ing("cumin"), ing("olive oil")] },
  { id: 3, data: "Chicken curry", ingredients: [ing("chicken thigh"), ing("onion"), ing("curry paste"), ing("coconut milk")] },
  { id: 4, data: "Rice", ingredients: [ing("rice"), ing("water"), ing("salt")] },
  { id: 5, data: "Mystery", ingredients: [ing("egg"), ing(null, "Za'atar"), ing("parsley", "Parsley", true)] },
];

describe("covers", () => {
  it("matches varieties and parts, not products", () => {
    expect(covers("onion", "red onion")).toBe(true);
    expect(covers("chicken", "chicken thigh")).toBe(true);
    expect(covers("lemon", "lemon juice")).toBe(true);
    expect(covers("chicken", "chicken stock")).toBe(false);
    expect(covers("egg", "egg noodle")).toBe(false);
    expect(covers("red onion", "onion")).toBe(false);
  });
});

describe("countedIngredients", () => {
  it("drops spices, optional extras and duplicates", () => {
    const out = countedIngredients([ing("egg"), ing("egg"), ing("cumin"), ing("parsley", "Parsley", true), ing(null, "Za'atar")]);
    expect(out.map((i) => i.key ?? i.name)).toEqual(["egg", "Za'atar"]);
  });
});

describe("matchPantry", () => {
  it("puts recipes you can cook right now first", () => {
    const res = matchPantry(recipes, ["egg", "tomato", "onion"]);
    expect(res[0]).toMatchObject({ data: "Shakshuka", missing: [] });
    expect(res.find((r) => r.data === "Omelette")!.missing).toEqual(["butter", "cheddar"]);
  });

  it("counts unknown ingredients as missing", () => {
    const res = matchPantry(recipes, ["egg"]);
    expect(res.find((r) => r.data === "Mystery")!.missing).toEqual(["za'atar"]);
  });

  it("needs at least one thing you picked, not just staples", () => {
    expect(matchPantry(recipes, ["cheddar"]).map((r) => r.data)).toEqual(["Omelette"]);
    expect(matchPantry(recipes, [])).toEqual([]);
  });

  it("can ignore the basics", () => {
    const withBasics = matchPantry(recipes, ["egg", "tomato", "onion"]);
    const without = matchPantry(recipes, ["egg", "tomato", "onion"], { basics: false });
    expect(withBasics.find((r) => r.data === "Shakshuka")!.missing).toEqual([]);
    expect(without.find((r) => r.data === "Shakshuka")!.missing).toEqual(["olive oil"]);
  });

  it("covers parts of what you picked", () => {
    const res = matchPantry(recipes, ["chicken", "onion"]);
    expect(res[0]).toMatchObject({ data: "Chicken curry", have: ["chicken thigh", "onion"] });
  });
});

describe("keyFrequency", () => {
  it("counts each recipe once per ingredient", () => {
    const f = keyFrequency(recipes);
    expect(f.get("egg")).toBe(3);
    expect(f.has("cumin")).toBe(false);
  });
});
