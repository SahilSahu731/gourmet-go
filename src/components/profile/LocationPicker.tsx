"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";

export interface PickedLocation {
  name: string;
  lat: number;
  lng: number;
}

export default function LocationPicker({
  value,
  onChange,
}: {
  value: PickedLocation | null;
  onChange: (loc: PickedLocation | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedLocation[]>([]);
  const [busy, setBusy] = useState<"locate" | "search" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    timer.current = setTimeout(async () => {
      setBusy("search");
      setError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResults(data.results ?? []);
        if (!data.results?.length) setError("No places found. Try a nearby area or city.");
      } catch {
        setError("Location search is unavailable right now.");
      } finally {
        setBusy(null);
      }
    }, 450);
    return () => clearTimeout(timer.current);
  }, [query]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Your browser can't share location. Search instead.");
      return;
    }
    setBusy("locate");
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let name = "My location";
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          const data = await res.json();
          if (res.ok && data.result?.name) name = data.result.name;
        } catch {
          // keep generic name
        }
        onChange({ name, lat, lng });
        setBusy(null);
      },
      () => {
        setError("Couldn't get your location. Search for your area instead.");
        setBusy(null);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  }

  if (value) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4">
        <div className="flex items-center gap-3">
          <MapPin className="h-5 w-5 text-orange-400" />
          <div>
            <div className="font-semibold text-white">{value.name}</div>
            <div className="text-xs text-zinc-400">
              {value.lat.toFixed(3)}, {value.lng.toFixed(3)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
          aria-label="Change location"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={useMyLocation}
        disabled={busy === "locate"}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 font-semibold text-white transition hover:border-orange-500/50 hover:bg-white/10 disabled:opacity-60"
      >
        {busy === "locate" ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <LocateFixed className="h-5 w-5 text-orange-400" />
        )}
        Use my current location
      </button>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="…or search your area, e.g. Koramangala, Bangalore"
          aria-label="Search your area"
          className="h-12 w-full rounded-2xl border border-white/10 bg-zinc-900 pl-12 pr-10 text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
        />
        {busy === "search" && (
          <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-400" />
        )}
      </div>
      {results.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
          {results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                onClick={() => {
                  onChange(r);
                  setQuery("");
                  setResults([]);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-zinc-200 hover:bg-white/5"
              >
                <MapPin className="h-4 w-4 shrink-0 text-zinc-500" />
                {r.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-zinc-400">{error}</p>}
    </div>
  );
}
