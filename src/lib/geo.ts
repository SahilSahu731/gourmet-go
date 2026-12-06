import "server-only";

export interface Locality {
  name: string;
  lat: number;
  lng: number;
}

const NOMINATIM = "https://nominatim.openstreetmap.org";
const USER_AGENT = "GourmetGo/0.1 (food planner; contact via project repository)";

/** Nominatim allows ~1 request/second; serialise our calls and cache results. */
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, { at: number; value: unknown }>();
const TTL = 1000 * 60 * 60 * 24;

async function nominatim<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < TTL) return hit.value as T;
  const run = queue.then(async () => {
    const res = await fetch(`${NOMINATIM}${path}`, {
      headers: { "user-agent": USER_AGENT, "accept-language": "en" },
      signal: AbortSignal.timeout(10_000),
    });
    await new Promise((r) => setTimeout(r, 1100));
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return res.json() as Promise<T>;
  });
  queue = run.catch(() => undefined);
  const value = await run;
  cache.set(path, { at: Date.now(), value });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value;
}

interface NominatimPlace {
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  address?: Record<string, string>;
}

function shortName(p: NominatimPlace) {
  const a = p.address ?? {};
  const local =
    a.neighbourhood ?? a.suburb ?? a.quarter ?? a.city_district ?? a.village ?? a.town ?? p.name;
  const city = a.city ?? a.town ?? a.county ?? a.state;
  return [local, city].filter((v, i, arr) => v && arr.indexOf(v) === i).join(", ") ||
    p.display_name.split(",").slice(0, 2).join(",");
}

export async function searchLocalities(q: string): Promise<Locality[]> {
  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    limit: "6",
  });
  const rows = await nominatim<NominatimPlace[]>(`/search?${params}`);
  return rows.map((p) => ({ name: shortName(p), lat: Number(p.lat), lng: Number(p.lon) }));
}

export async function reverseGeocode(lat: number, lng: number): Promise<Locality> {
  const params = new URLSearchParams({
    lat: lat.toFixed(5),
    lon: lng.toFixed(5),
    format: "jsonv2",
    addressdetails: "1",
    zoom: "16",
  });
  const p = await nominatim<NominatimPlace>(`/reverse?${params}`);
  return { name: shortName(p), lat, lng };
}
