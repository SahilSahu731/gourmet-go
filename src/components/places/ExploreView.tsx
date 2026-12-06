"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Flame,
  Loader2,
  MapPin,
  Plus,
  Search,
  Star,
  TrendingUp,
} from "lucide-react";
import type { NearbyPlace, NearbySort } from "@/lib/places/service";
import { KIND_LABEL } from "@/lib/places/osm";
import LocationPicker, { type PickedLocation } from "@/components/profile/LocationPicker";

const PlacesMap = dynamic(() => import("./PlacesMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-zinc-900" />,
});

const SORTS: { value: NearbySort; label: string; Icon: typeof Star }[] = [
  { value: "best", label: "Best rated", Icon: Star },
  { value: "trending", label: "Trending", Icon: TrendingUp },
  { value: "nearest", label: "Nearest", Icon: MapPin },
];

function distance(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export default function ExploreView({
  initialLocation,
  mealHint,
}: {
  initialLocation: PickedLocation | null;
  mealHint: { slot: string; kcal: number; protein: number } | null;
}) {
  const router = useRouter();
  const [location, setLocation] = useState<PickedLocation | null>(initialLocation);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<NearbySort>("best");
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  /** Which request the current results belong to; loading = they differ. */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [mapDataDown, setMapDataDown] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const requestKey = location
    ? new URLSearchParams({
        lat: String(location.lat),
        lng: String(location.lng),
        sort,
        ...(query ? { q: query } : {}),
      }).toString()
    : null;
  const loading = requestKey !== null && requestKey !== loadedKey;

  useEffect(() => {
    if (!requestKey) return;
    const ctrl = new AbortController();
    fetch(`/api/places?${requestKey}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        setPlaces(data.places ?? []);
        setMapDataDown(data.mapData === "unavailable");
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setLoadedKey(requestKey);
      });
    return () => ctrl.abort();
  }, [requestKey]);

  useEffect(() => {
    if (!selected) return;
    listRef.current
      ?.querySelector(`[data-id="${selected}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  const mapPlaces = useMemo(
    () => places.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, logCount: p.logCount })),
    [places],
  );

  if (!location) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-32">
        <h1 className="text-4xl font-bold tracking-tight">Food spots near you</h1>
        <p className="mt-3 text-zinc-400">
          Share your location or search your area to see restaurants, cafés and street food
          around you, ranked by what people actually ate and rated.
        </p>
        <div className="mt-8">
          <LocationPicker value={null} onChange={setLocation} />
        </div>
      </div>
    );
  }

  const addHref = `/places/new?lat=${location.lat}&lng=${location.lng}`;

  return (
    <div className="flex flex-col pt-20 lg:h-[calc(100dvh-5rem)] lg:flex-row">
      {/* List */}
      <section className="order-2 flex flex-col border-white/10 lg:order-1 lg:min-h-0 lg:max-w-md lg:flex-1 lg:border-r">
        <div className="space-y-3 border-b border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => setLocation(null)}
              className="flex min-w-0 items-center gap-2 text-left"
              title="Change location"
            >
              <MapPin className="h-4 w-4 shrink-0 text-orange-400" />
              <span className="truncate font-semibold text-white">{location.name}</span>
              <span className="text-xs text-zinc-500 underline">change</span>
            </button>
            <Link
              href={addHref}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <Plus className="h-3.5 w-3.5" /> Add a place
            </Link>
          </div>
          {mealHint && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-100">
              <b className="capitalize">{mealHint.slot}</b>: aim for about {mealHint.kcal} kcal with{" "}
              {mealHint.protein}g+ protein. Spots where people logged dishes show what they had.
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(q.trim());
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onBlur={() => setQuery(q.trim())}
              placeholder="Search dish, cuisine or place: biryani, pizza…"
              aria-label="Search places"
              className="h-11 w-full rounded-full border border-white/10 bg-zinc-900 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
            />
          </form>
          <div className="flex gap-2">
            {SORTS.map((s) => (
              <button
                key={s.value}
                onClick={() => setSort(s.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  sort === s.value ? "bg-orange-500 text-white" : "bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                <s.Icon className="h-3.5 w-3.5" /> {s.label}
              </button>
            ))}
          </div>
        </div>

        {mapDataDown && (
          <div className="mx-4 mt-3 flex gap-2 rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            OpenStreetMap data couldn&apos;t be loaded right now, so only places already saved
            here are shown. Try again in a few minutes.
          </div>
        )}

        <ul ref={listRef} className="space-y-2 p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {loading && places.length === 0 && (
            <li className="flex items-center justify-center gap-2 py-10 text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Finding food spots…
            </li>
          )}
          {!loading && places.length === 0 && (
            <li className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-400">
              {query ? `Nothing matching “${query}” nearby.` : "No food spots found here yet."}{" "}
              Know a good one?{" "}
              <Link href={addHref} className="font-semibold text-orange-400 hover:underline">
                Add it
              </Link>
              .
            </li>
          )}
          {places.map((p) => (
            <li key={p.id} data-id={p.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelected(p.id)}
                onDoubleClick={() => router.push(`/places/${p.id}`)}
                onKeyDown={(e) => e.key === "Enter" && router.push(`/places/${p.id}`)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  selected === p.id
                    ? "border-orange-500 bg-orange-500/10"
                    : "border-white/5 bg-zinc-900/60 hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/places/${p.id}`}
                      className="block truncate font-semibold text-white hover:text-orange-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.name}
                    </Link>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {KIND_LABEL[p.kind] ?? "Food spot"}
                      {p.cuisines.length > 0 && ` · ${p.cuisines.slice(0, 3).join(", ")}`}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs text-zinc-400">
                    {distance(p.distanceM)}
                    {p.rating !== null && (
                      <div className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-300">
                        <Star className="h-3 w-3 fill-current" /> {p.rating.toFixed(1)}
                        <span className="font-normal text-zinc-500">({p.ratingCount})</span>
                      </div>
                    )}
                  </div>
                </div>
                {p.topDishes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.topDishes.map((d) => (
                      <span
                        key={d.name}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2 py-0.5 text-[11px] text-orange-200"
                      >
                        <Flame className="h-3 w-3" /> {d.name}
                        {d.rating !== null && ` ${d.rating.toFixed(1)}★`}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="border-t border-white/10 px-4 py-2 text-[10px] text-zinc-500">
          Places © OpenStreetMap contributors. Ratings come from GourmetGo users.
        </p>
      </section>

      {/* Map */}
      <section className="order-1 h-[45vh] shrink-0 lg:order-2 lg:h-auto lg:flex-1">
        <PlacesMap
          center={location}
          places={mapPlaces}
          selectedId={selected}
          onSelect={setSelected}
        />
      </section>
    </div>
  );
}
