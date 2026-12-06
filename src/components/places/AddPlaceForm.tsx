"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { createPlaceAction } from "@/app/places/actions";
import { KIND_LABEL } from "@/lib/places/osm";

const PlacesMap = dynamic(() => import("./PlacesMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-zinc-900" />,
});

const KINDS = ["restaurant", "cafe", "fast_food", "street_food", "food_court", "ice_cream", "other"];

export default function AddPlaceForm({ center }: { center: { lat: number; lng: number } }) {
  const router = useRouter();
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("restaurant");
  const [cuisines, setCuisines] = useState("");
  const [address, setAddress] = useState("");
  const [similar, setSimilar] = useState<{ id: string; name: string }[]>([]);
  const [pending, start] = useTransition();

  function submit(force = false) {
    if (!pin) {
      toast.error("Tap the map to drop a pin where the place is.");
      return;
    }
    start(async () => {
      const res = await createPlaceAction({ name, kind, cuisines, address, ...pin, force });
      if (res.ok) {
        toast.success("Place added. Thanks!");
        router.push(`/places/${res.id}`);
      } else if ("similar" in res) {
        setSimilar(res.similar);
      } else {
        toast.error(res.error);
      }
    });
  }

  const input =
    "h-12 w-full rounded-2xl border border-white/10 bg-zinc-900 px-4 text-white placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-zinc-300">Name</span>
          <input
            className={`${input} mt-2`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sharma Dhaba"
            maxLength={120}
          />
        </label>
        <div>
          <span className="text-sm font-medium text-zinc-300">Type</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${
                  kind === k ? "bg-orange-500 text-white" : "bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="text-sm font-medium text-zinc-300">Cuisines (optional)</span>
          <input
            className={`${input} mt-2`}
            value={cuisines}
            onChange={(e) => setCuisines(e.target.value)}
            placeholder="north indian, chinese"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-zinc-300">Address or landmark (optional)</span>
          <input
            className={`${input} mt-2`}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Near the metro station"
          />
        </label>

        {similar.length > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
            <p className="font-semibold">Is it one of these? They&apos;re already here:</p>
            <ul className="mt-2 space-y-1">
              {similar.map((s) => (
                <li key={s.id}>
                  <Link href={`/places/${s.id}`} className="underline">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => submit(true)}
              className="mt-3 text-xs font-semibold underline"
            >
              No, it&apos;s a different place. Add it anyway.
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => submit(false)}
          disabled={pending || name.trim().length < 2}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-orange-500 text-lg font-bold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-5 w-5 animate-spin" />} Add place
        </button>
      </div>
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm text-zinc-400">
          <MapPin className="h-4 w-4 text-orange-400" />
          {pin ? "Pin dropped. Tap again to move it." : "Tap the map where the place is."}
        </p>
        <div className="h-[420px] overflow-hidden rounded-3xl border border-white/10">
          <PlacesMap
            center={center}
            places={[]}
            pin={pin}
            onMapClick={(lat, lng) => setPin({ lat, lng })}
            zoom={17}
          />
        </div>
      </div>
    </div>
  );
}
