import { describe, expect, it } from "vitest";
import { dishKey } from "../dish-key";

describe("dishKey", () => {
  it("groups spelling variants of the same dish", () => {
    expect(dishKey("Chicken Biryanis!")).toBe(dishKey("chicken  biryani"));
    expect(dishKey("Momos")).toBe("momo");
    expect(dishKey("Paneer Tikka (Half)")).toBe("paneer tikka");
    expect(dishKey("Crème brûlée")).toBe("creme brulee");
  });
});
