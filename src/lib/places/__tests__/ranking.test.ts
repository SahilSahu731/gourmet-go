import { describe, expect, it } from "vitest";
import { bayesianRating, placeScore, trendingScore } from "../ranking";

describe("bayesianRating", () => {
  it("pulls small samples toward the prior", () => {
    expect(bayesianRating(0, 0)).toBe(3.5);
    const oneFive = bayesianRating(5, 1);
    const manyGood = bayesianRating(4.6 * 40, 40);
    expect(oneFive).toBeLessThan(manyGood);
  });
});

describe("trendingScore", () => {
  it("weights recent logs more", () => {
    expect(trendingScore([0])).toBe(1);
    expect(trendingScore([0, 0])).toBeGreaterThan(trendingScore([10, 10]));
    expect(trendingScore([])).toBe(0);
  });
});

describe("placeScore", () => {
  const base = { ratingSum: 0, ratingCount: 0, logCount: 0, trending: 0, distanceM: 500 };
  it("prefers well-rated places over unrated ones", () => {
    expect(placeScore({ ...base, ratingSum: 45, ratingCount: 10, logCount: 10 })).toBeGreaterThan(
      placeScore(base),
    );
  });
  it("breaks ties by distance", () => {
    expect(placeScore({ ...base, distanceM: 100 })).toBeGreaterThan(
      placeScore({ ...base, distanceM: 2500 }),
    );
  });
  it("doesn't let a closer bad place beat a far good one", () => {
    const badNear = placeScore({ ...base, ratingSum: 10, ratingCount: 5, logCount: 5, distanceM: 50 });
    const goodFar = placeScore({ ...base, ratingSum: 24, ratingCount: 5, logCount: 5, distanceM: 2500 });
    expect(goodFar).toBeGreaterThan(badNear);
  });
});
