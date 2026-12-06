/**
 * Ranking from our own users' logs. Pure functions so they're easy to test.
 */

/** Prior: an unrated dish is assumed "decent" (3.5★) with the weight of 3 ratings. */
export const PRIOR_MEAN = 3.5;
export const PRIOR_WEIGHT = 3;

/**
 * Bayesian average: a dish with one 5★ rating doesn't beat one with
 * forty 4.6★ ratings.
 */
export function bayesianRating(sum: number, count: number, m = PRIOR_MEAN, c = PRIOR_WEIGHT) {
  return (c * m + sum) / (c + count);
}

/** Recent activity, each log decaying with a ~5-day half-life-ish curve. */
export function trendingScore(ageDays: number[], tau = 5): number {
  return ageDays.reduce((s, age) => s + Math.exp(-Math.max(age, 0) / tau), 0);
}

export interface RankStats {
  ratingSum: number;
  ratingCount: number;
  logCount: number;
  trending: number;
  distanceM: number;
}

/** Overall "good near you" score: quality first, then buzz, then closeness. */
export function placeScore(s: RankStats) {
  const quality = bayesianRating(s.ratingSum, s.ratingCount); // ~1..5
  const buzz = Math.log1p(s.logCount) * 0.15 + Math.log1p(s.trending) * 0.25;
  const near = Math.max(0, 1 - s.distanceM / 3000) * 0.4;
  return quality + buzz + near;
}
