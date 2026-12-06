import "server-only";
import { and, desc, eq, gte, ilike, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { areaFetch, dish, mealLog, place } from "@/db/schema";
import {
  areaKey,
  boundingBox,
  haversine,
  overpassQuery,
  parseOverpass,
  type PlaceInput,
} from "./osm";
import { bayesianRating, placeScore } from "./ranking";

const DEFAULT_OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const OVERPASS_URLS = process.env.OVERPASS_URLS
  ? process.env.OVERPASS_URLS.split(",").map((s) => s.trim()).filter(Boolean)
  : DEFAULT_OVERPASS;

const FETCH_RADIUS_M = 2500;
const REFRESH_AFTER_MS = 7 * 24 * 60 * 60 * 1000;
const RETRY_FAILED_AFTER_MS = 10 * 60 * 1000;
/** Areas currently being fetched, so parallel requests share one Overpass call. */
const inflight = new Map<string, Promise<FetchResult>>();
/** Recent failures, so a down Overpass doesn't slow every page view. */
const recentFailures = new Map<string, number>();

export type FetchResult = { status: "fresh" | "fetched" } | { status: "failed"; error: string };

async function fetchOverpass(lat: number, lng: number): Promise<PlaceInput[]> {
  const query = overpassQuery(lat, lng, FETCH_RADIUS_M);
  let lastError: unknown;
  // Public Overpass servers are often busy: go through the list twice.
  const attempts = [...OVERPASS_URLS, ...OVERPASS_URLS];
  for (const [i, url] of attempts.entries()) {
    if (i === OVERPASS_URLS.length) await new Promise((r) => setTimeout(r, 1500));
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "user-agent": "GourmetGo/0.1 (food planner)",
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseOverpass(await res.text());
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All Overpass servers failed");
}

async function upsertPlaces(rows: PlaceInput[]) {
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    await db
      .insert(place)
      .values(chunk.map((p) => ({ ...p, source: "osm" as const })))
      .onConflictDoUpdate({
        target: place.osmId,
        set: {
          name: sql`excluded.name`,
          lat: sql`excluded.lat`,
          lng: sql`excluded.lng`,
          kind: sql`excluded.kind`,
          cuisines: sql`excluded.cuisines`,
          address: sql`excluded.address`,
          openingHours: sql`excluded.opening_hours`,
        },
      });
  }
}

/** Make sure OSM places around this point are in our database (cached ~7 days). */
export async function ensureArea(lat: number, lng: number): Promise<FetchResult> {
  const key = areaKey(lat, lng);
  const [row] = await db.select().from(areaFetch).where(eq(areaFetch.areaKey, key)).limit(1);
  if (row && Date.now() - row.fetchedAt.getTime() < REFRESH_AFTER_MS) return { status: "fresh" };
  const failedAt = recentFailures.get(key);
  if (failedAt && Date.now() - failedAt < RETRY_FAILED_AFTER_MS) {
    return { status: "failed", error: "Map data service is unavailable right now" };
  }

  const running = inflight.get(key);
  if (running) return running;

  const job = (async (): Promise<FetchResult> => {
    try {
      const places = await fetchOverpass(lat, lng);
      await upsertPlaces(places);
      const values = { areaKey: key, fetchedAt: new Date(), placeCount: places.length };
      await db
        .insert(areaFetch)
        .values(values)
        .onConflictDoUpdate({ target: areaFetch.areaKey, set: values });
      recentFailures.delete(key);
      return { status: "fetched" };
    } catch (err) {
      recentFailures.set(key, Date.now());
      console.warn("[places] Overpass fetch failed:", (err as Error).message);
      return { status: "failed", error: "Map data service is unavailable right now" };
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, job);
  return job;
}

export type NearbySort = "best" | "nearest" | "trending";

export interface NearbyPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: string;
  cuisines: string[];
  address: string | null;
  openingHours: string | null;
  source: "osm" | "user";
  distanceM: number;
  logCount: number;
  ratingCount: number;
  rating: number | null;
  trending: number;
  topDishes: { name: string; rating: number | null; count: number }[];
  score: number;
}

/** Aggregate our users' logs per place: counts, ratings and recent buzz. */
async function placeStats(placeIds: string[]) {
  if (!placeIds.length) return new Map<string, { logCount: number; ratingSum: number; ratingCount: number; trending: number }>();
  const rows = await db
    .select({
      placeId: mealLog.placeId,
      logCount: sql<number>`count(*)::int`,
      ratingSum: sql<number>`coalesce(sum(${mealLog.rating}), 0)::float`,
      ratingCount: sql<number>`count(${mealLog.rating})::int`,
      trending: sql<number>`coalesce(sum(case when ${mealLog.eatenOn} >= current_date - 14 then exp(-(current_date - ${mealLog.eatenOn})::float / 5) else 0 end), 0)::float`,
    })
    .from(mealLog)
    .where(inArray(mealLog.placeId, placeIds))
    .groupBy(mealLog.placeId);
  return new Map(rows.map((r) => [r.placeId!, r]));
}

/** Top dishes per place by Bayesian rating. */
export async function dishStats(placeIds: string[]) {
  if (!placeIds.length) return [];
  const rows = await db
    .select({
      id: dish.id,
      placeId: dish.placeId,
      name: dish.name,
      kcal: dish.kcal,
      protein: dish.protein,
      count: sql<number>`count(${mealLog.id})::int`,
      ratingSum: sql<number>`coalesce(sum(${mealLog.rating}), 0)::float`,
      ratingCount: sql<number>`count(${mealLog.rating})::int`,
      lastEaten: sql<string | null>`max(${mealLog.eatenOn})`,
    })
    .from(dish)
    .leftJoin(mealLog, eq(mealLog.dishId, dish.id))
    .where(inArray(dish.placeId, placeIds))
    .groupBy(dish.id);
  return rows
    .map((r) => ({
      ...r,
      rating: r.ratingCount ? r.ratingSum / r.ratingCount : null,
      score: bayesianRating(r.ratingSum, r.ratingCount),
    }))
    .sort((a, b) => b.score - a.score || b.count - a.count);
}

export async function nearbyPlaces(opts: {
  lat: number;
  lng: number;
  radiusM?: number;
  q?: string;
  sort?: NearbySort;
  limit?: number;
}): Promise<NearbyPlace[]> {
  const radius = opts.radiusM ?? 2000;
  const box = boundingBox(opts.lat, opts.lng, radius);
  const filters = [
    gte(place.lat, box.minLat),
    lte(place.lat, box.maxLat),
    gte(place.lng, box.minLng),
    lte(place.lng, box.maxLng),
  ];
  const q = opts.q?.trim().replace(/[%_]/g, "");
  if (q) {
    filters.push(
      or(
        ilike(place.name, `%${q}%`),
        sql`exists (select 1 from unnest(${place.cuisines}) c where c ilike ${`%${q}%`})`,
        sql`exists (select 1 from dish d where d.place_id = ${place.id} and d.name ilike ${`%${q}%`})`,
      )!,
    );
  }
  const rows = await db
    .select()
    .from(place)
    .where(and(...filters))
    .limit(2000);

  const inRange = rows
    .map((p) => ({ ...p, distanceM: haversine(opts.lat, opts.lng, p.lat, p.lng) }))
    .filter((p) => p.distanceM <= radius);
  const ids = inRange.map((p) => p.id);
  const [stats, dishes] = await Promise.all([placeStats(ids), dishStats(ids)]);
  const dishesByPlace = new Map<string, NearbyPlace["topDishes"]>();
  for (const d of dishes) {
    const list = dishesByPlace.get(d.placeId) ?? [];
    if (list.length < 3 && d.count > 0) list.push({ name: d.name, rating: d.rating, count: d.count });
    dishesByPlace.set(d.placeId, list);
  }

  const result: NearbyPlace[] = inRange.map((p) => {
    const s = stats.get(p.id) ?? { logCount: 0, ratingSum: 0, ratingCount: 0, trending: 0 };
    return {
      id: p.id,
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      kind: p.kind,
      cuisines: p.cuisines,
      address: p.address,
      openingHours: p.openingHours,
      source: p.source,
      distanceM: Math.round(p.distanceM),
      logCount: s.logCount,
      ratingCount: s.ratingCount,
      rating: s.ratingCount ? s.ratingSum / s.ratingCount : null,
      trending: s.trending,
      topDishes: dishesByPlace.get(p.id) ?? [],
      score: placeScore({ ...s, distanceM: p.distanceM }),
    };
  });

  const sort = opts.sort ?? "best";
  result.sort((a, b) =>
    sort === "nearest"
      ? a.distanceM - b.distanceM
      : sort === "trending"
        ? b.trending - a.trending || b.score - a.score
        : b.score - a.score,
  );
  return result.slice(0, opts.limit ?? 150);
}

export async function getPlace(id: string) {
  const [p] = await db.select().from(place).where(eq(place.id, id)).limit(1);
  if (!p) return null;
  const [dishes, stats, recent] = await Promise.all([
    dishStats([id]),
    placeStats([id]),
    db
      .select({
        name: mealLog.name,
        rating: mealLog.rating,
        eatenOn: mealLog.eatenOn,
      })
      .from(mealLog)
      .where(and(eq(mealLog.placeId, id), isNotNull(mealLog.rating)))
      .orderBy(desc(mealLog.createdAt))
      .limit(8),
  ]);
  const s = stats.get(id) ?? { logCount: 0, ratingSum: 0, ratingCount: 0, trending: 0 };
  return {
    ...p,
    dishes,
    recent,
    logCount: s.logCount,
    ratingCount: s.ratingCount,
    rating: s.ratingCount ? s.ratingSum / s.ratingCount : null,
  };
}

export async function createUserPlace(input: {
  name: string;
  lat: number;
  lng: number;
  kind: string;
  cuisines: string[];
  address: string | null;
  userId: string;
}) {
  const [row] = await db
    .insert(place)
    .values({
      source: "user",
      name: input.name,
      lat: input.lat,
      lng: input.lng,
      kind: input.kind,
      cuisines: input.cuisines,
      address: input.address,
      createdBy: input.userId,
    })
    .returning({ id: place.id });
  return row.id;
}

/** Possible duplicates within 80 m with a similar name, to warn before adding. */
export async function findSimilarPlaces(name: string, lat: number, lng: number) {
  const box = boundingBox(lat, lng, 80);
  return db
    .select({ id: place.id, name: place.name })
    .from(place)
    .where(
      and(
        gte(place.lat, box.minLat),
        lte(place.lat, box.maxLat),
        gte(place.lng, box.minLng),
        lte(place.lng, box.maxLng),
        ilike(place.name, `%${name.trim().slice(0, 30).replace(/[%_]/g, "")}%`),
      ),
    )
    .limit(5);
}
