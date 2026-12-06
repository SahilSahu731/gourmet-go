import Navbar from "@/components/Navbar";
import ExploreView from "@/components/places/ExploreView";
import { getProfile, getSession } from "@/lib/session";

export const metadata = { title: "Food spots near you · GourmetGo" };

type Params = Record<string, string | undefined>;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const session = await getSession();
  const profile = session ? await getProfile(session.user.id) : null;

  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const fromUrl =
    sp.lat && sp.lng && Number.isFinite(lat) && Number.isFinite(lng)
      ? { name: sp.name ?? "Selected area", lat, lng }
      : null;
  const fromProfile =
    profile?.lat != null && profile?.lng != null
      ? { name: profile.localityName ?? "My area", lat: profile.lat, lng: profile.lng }
      : null;

  const kcal = Number(sp.kcal);
  const protein = Number(sp.protein);
  const mealHint =
    sp.slot && kcal > 0 && protein > 0 ? { slot: sp.slot, kcal, protein } : null;

  return (
    <main className="min-h-screen">
      <Navbar />
      <ExploreView initialLocation={fromUrl ?? fromProfile} mealHint={mealHint} />
    </main>
  );
}
