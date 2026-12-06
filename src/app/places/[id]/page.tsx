import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, ExternalLink, Flame, MapPin, Plus, Star, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import MiniMap from "@/components/places/MiniMap";
import { getPlace } from "@/lib/places/service";
import { KIND_LABEL } from "@/lib/places/osm";
import { getSession } from "@/lib/session";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = /^[0-9a-f-]{36}$/.test(id) ? await getPlace(id) : null;
  return { title: p ? `${p.name} · GourmetGo` : "Place · GourmetGo" };
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
      <Star className="h-4 w-4 fill-current" /> {value.toFixed(1)}
    </span>
  );
}

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [p, session] = await Promise.all([getPlace(id), getSession()]);
  if (!p) notFound();

  const logHref = session ? `/log?place=${p.id}` : `/sign-up?next=${encodeURIComponent(`/log?place=${p.id}`)}`;
  const osmUrl = p.osmId ? `https://www.openstreetmap.org/${p.osmId}` : null;
  const ratedDishes = p.dishes.filter((d) => d.count > 0);

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <div className="container mx-auto max-w-5xl px-4 pt-28">
        <Link
          href={`/explore?lat=${p.lat}&lng=${p.lng}&name=${encodeURIComponent(p.name)}`}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Spots around here
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-orange-500/15 px-3 py-1 font-medium text-orange-300">
                {KIND_LABEL[p.kind] ?? "Food spot"}
              </span>
              {p.cuisines.map((c) => (
                <span key={c} className="rounded-full bg-white/5 px-3 py-1 capitalize text-zinc-300">
                  {c}
                </span>
              ))}
            </div>
            <h1 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">{p.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-400">
              {p.rating !== null ? (
                <span className="inline-flex items-center gap-2">
                  <Stars value={p.rating} /> from {p.ratingCount} rating{p.ratingCount === 1 ? "" : "s"}
                </span>
              ) : (
                <span>No ratings yet: be the first</span>
              )}
              {p.logCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-4 w-4" /> {p.logCount} meal{p.logCount === 1 ? "" : "s"} logged
                </span>
              )}
              {p.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {p.address}
                </span>
              )}
              {p.openingHours && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4" /> {p.openingHours}
                </span>
              )}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={logHref}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-6 font-semibold text-white hover:bg-orange-600"
              >
                <Plus className="h-4 w-4" /> I ate here
              </Link>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/10 px-6 font-semibold text-white hover:bg-white/5"
              >
                Directions <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <section className="mt-12">
              <h2 className="text-2xl font-bold">What people eat here</h2>
              {ratedDishes.length === 0 ? (
                <p className="mt-4 rounded-3xl border border-dashed border-white/10 p-8 text-center text-zinc-400">
                  Nobody has logged a dish here yet. Ate here? Log it and rate it: it&apos;ll help
                  the next person decide.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-white/5 rounded-3xl border border-white/10 bg-zinc-900/60">
                  {ratedDishes.map((d, i) => (
                    <li key={d.id} className="flex items-center justify-between gap-4 px-6 py-4">
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="w-6 text-center text-sm font-bold text-zinc-500">{i + 1}</span>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-white">{d.name}</div>
                          <div className="text-xs text-zinc-500">
                            {d.count} logged
                            {d.kcal ? ` · ≈${Math.round(d.kcal)} kcal` : ""}
                            {d.protein ? ` · ${Math.round(d.protein)}g protein` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {d.rating !== null && <Stars value={d.rating} />}
                        <Link
                          href={session ? `/log?place=${p.id}&dish=${d.id}` : logHref}
                          className="rounded-full bg-white/5 p-2 text-zinc-300 hover:bg-white/10"
                          aria-label={`Log ${d.name}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {p.recent.length > 0 && (
              <section className="mt-10">
                <h2 className="text-lg font-bold">Recent ratings</h2>
                <ul className="mt-3 space-y-2 text-sm text-zinc-300">
                  {p.recent.map((r, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-orange-400" /> {r.name}
                      <span className="text-amber-300">{"★".repeat(r.rating ?? 0)}</span>
                      <span className="text-zinc-500">· {r.eatenOn}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="space-y-3">
            <div className="h-72 overflow-hidden rounded-3xl border border-white/10">
              <MiniMap lat={p.lat} lng={p.lng} name={p.name} />
            </div>
            <p className="text-xs text-zinc-500">
              {p.source === "osm" ? (
                <>
                  Place data ©{" "}
                  {osmUrl ? (
                    <a href={osmUrl} target="_blank" rel="noreferrer" className="underline">
                      OpenStreetMap
                    </a>
                  ) : (
                    "OpenStreetMap"
                  )}{" "}
                  contributors.
                </>
              ) : (
                "Added by a GourmetGo user."
              )}{" "}
              Ratings and dishes come from people who ate here.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
