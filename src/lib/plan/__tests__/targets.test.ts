import { describe, expect, it } from "vitest";
import { bmr, computeTargets, type BodyInput } from "../targets";

const base: BodyInput = {
  sex: "male",
  birthYear: 2001,
  heightCm: 178,
  weightKg: 75,
  activity: "moderate",
  goal: "maintain",
};

describe("bmr", () => {
  it("matches the Mifflin-St Jeor formula", () => {
    // 10×75 + 6.25×178 − 5×25 + 5 = 1742.5
    expect(bmr(base, 2026)).toBeCloseTo(1742.5, 1);
    // female: 10×60 + 6.25×165 − 5×25 − 161 = 1345.25
    expect(
      bmr({ ...base, sex: "female", weightKg: 60, heightCm: 165 }, 2026),
    ).toBeCloseTo(1345.25, 2);
  });
});

describe("computeTargets", () => {
  it("maintains at TDEE", () => {
    const t = computeTargets(base, 2026);
    expect(t.tdee).toBe(2701); // 1742.5 × 1.55
    expect(t.kcal).toBe(2700);
    expect(t.protein).toBe(90); // 1.2 g/kg
  });

  it("creates a capped deficit when losing", () => {
    const t = computeTargets({ ...base, goal: "lose" }, 2026);
    expect(t.kcal).toBe(2160); // 2701 − 540
    expect(t.protein).toBe(120); // 1.6 g/kg
  });

  it("never drops below the safety floor", () => {
    const t = computeTargets(
      { ...base, sex: "female", weightKg: 45, heightCm: 150, birthYear: 1960, activity: "sedentary", goal: "lose" },
      2026,
    );
    expect(t.kcal).toBe(1300);
  });

  it("adds a surplus when gaining", () => {
    const t = computeTargets({ ...base, goal: "gain" }, 2026);
    expect(t.kcal).toBe(3020); // 2701 + 324 → rounded
  });

  it("macros add up to roughly the calorie target", () => {
    for (const goal of ["lose", "maintain", "gain"] as const) {
      const t = computeTargets({ ...base, goal }, 2026);
      const sum = t.protein * 4 + t.carbs * 4 + t.fat * 9;
      expect(Math.abs(sum - t.kcal)).toBeLessThan(15);
    }
  });
});

describe("bmi", () => {
  it("computes value and band", async () => {
    const { bmi } = await import("../targets");
    expect(bmi(178, 75)).toEqual({ value: 23.7, band: "Healthy range" });
    expect(bmi(160, 80).band).toBe("Obese range");
  });
});

describe("weeklyChangeKg", () => {
  it("turns a daily deficit into kg per week", async () => {
    const { weeklyChangeKg } = await import("../targets");
    expect(weeklyChangeKg(2000, 2550)).toBe(-0.5);
    expect(weeklyChangeKg(2500, 2500)).toBe(0);
  });
});
