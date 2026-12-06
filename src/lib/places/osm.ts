/** OpenStreetMap / Overpass helpers. Pure functions: no I/O here. */

export const FOOD_AMENITIES = ["restaurant", "cafe", "fast_food", "food_court", "ice_cream"] as const;
export type PlaceKind = (typeof FOOD_AMENITIES)[number] | "street_food" | "other";

export const KIND_LABEL: Record<string, string> = {
  restaurant: "Restaurant",
  cafe: "Café",
  fast_food: "Fast food",
  food_court: "Food court",
  ice_cream: "Ice cream",
  street_food: "Street food",
  other: "Food spot",
};

export interface PlaceInput {
  osmId: string;
  name: string;
  lat: number;
  lng: number;
  kind: string;
  cuisines: string[];
  address: string | null;
  openingHours: string | null;
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function overpassQuery(lat: number, lng: number, radiusM: number): string {
  const amenities = FOOD_AMENITIES.join("|");
  return `[out:json][timeout:25];nwr["amenity"~"^(${amenities})$"]["name"](around:${Math.round(radiusM)},${lat.toFixed(5)},${lng.toFixed(5)});out center tags 800;`;
}

/** "indian;north_indian" → ["indian", "north indian"] */
export function parseCuisines(tag: string | undefined): string[] {
  if (!tag) return [];
  return [
    ...new Set(
      tag
        .split(/[;,]/)
        .map((c) => c.trim().toLowerCase().replace(/_/g, " "))
        .filter((c) => c && c.length <= 40),
    ),
  ].slice(0, 6);
}

function address(tags: Record<string, string>): string | null {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const parts = [street, tags["addr:suburb"] ?? tags["addr:neighbourhood"], tags["addr:city"]]
    .map((p) => p?.trim())
    .filter(Boolean);
  return parts.length ? parts.join(", ") : (tags["addr:full"] ?? null);
}

/**
 * Overpass sometimes answers 200 with an HTML error page or a JSON "remark"
 * describing a runtime error. Treat those as failures so we try another server.
 */
export function parseOverpass(body: string): PlaceInput[] {
  let json: { elements?: OverpassElement[]; remark?: string };
  try {
    json = JSON.parse(body);
  } catch {
    throw new Error("Overpass returned a non-JSON response");
  }
  if (!Array.isArray(json.elements)) throw new Error("Overpass response has no elements");
  if (json.remark && /error|timed out|runtime/i.test(json.remark) && json.elements.length === 0) {
    throw new Error(`Overpass error: ${json.remark}`);
  }

  const out: PlaceInput[] = [];
  for (const el of json.elements) {
    const tags = el.tags ?? {};
    const name = (tags.name ?? tags["name:en"])?.trim();
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!name || lat === undefined || lng === undefined) continue;
    const amenity = tags.amenity ?? "other";
    out.push({
      osmId: `${el.type}/${el.id}`,
      name: name.slice(0, 120),
      lat,
      lng,
      kind: (FOOD_AMENITIES as readonly string[]).includes(amenity) ? amenity : "other",
      cuisines: parseCuisines(tags.cuisine),
      address: address(tags),
      openingHours: tags.opening_hours?.slice(0, 200) ?? null,
    });
  }
  return out;
}

/** Grid cell used to remember which areas were fetched (≈2 km). */
export function areaKey(lat: number, lng: number, cell = 0.02): string {
  return `${Math.round(lat / cell)}:${Math.round(lng / cell)}`;
}

/** Great-circle distance in metres. */
export function haversine(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Lat/lng box that contains a circle; used to prefilter in SQL. */
export function boundingBox(lat: number, lng: number, radiusM: number) {
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return { minLat: lat - dLat, maxLat: lat + dLat, minLng: lng - dLng, maxLng: lng + dLng };
}
