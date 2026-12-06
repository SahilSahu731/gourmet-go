import Navbar from "@/components/Navbar";
import AddPlaceForm from "@/components/places/AddPlaceForm";
import { getProfile, requireUser } from "@/lib/session";

export const metadata = { title: "Add a place · GourmetGo" };

export default async function NewPlacePage({
  searchParams,
}: {
  searchParams: Promise<{ lat?: string; lng?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireUser(`/places/new?lat=${sp.lat ?? ""}&lng=${sp.lng ?? ""}`);
  const profile = await getProfile(user.id);
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const center =
    sp.lat && sp.lng && Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : profile?.lat != null && profile.lng != null
        ? { lat: profile.lat, lng: profile.lng }
        : { lat: 20, lng: 0 };

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <div className="container mx-auto max-w-5xl px-4 pt-28">
        <h1 className="text-4xl font-bold tracking-tight">Add a food spot</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">
          Missing from the map? Add it so you and others can log and rate what you eat there.
        </p>
        <div className="mt-10">
          <AddPlaceForm center={center} />
        </div>
      </div>
    </main>
  );
}
