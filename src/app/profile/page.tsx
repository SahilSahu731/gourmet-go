import Navbar from "@/components/Navbar";
import ProfileForm from "@/components/profile/ProfileForm";
import { requireProfile } from "@/lib/session";

export const metadata = { title: "Profile & goals · GourmetGo" };

export default async function ProfilePage() {
  const { user, profile: p } = await requireProfile("/profile");
  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <div className="mx-auto max-w-xl px-4 pt-32">
        <h1 className="text-4xl font-bold tracking-tight">Profile & goals</h1>
        <p className="mt-2 text-zinc-400">
          Signed in as {user.email}. Changing these updates your targets and today&apos;s plan.
        </p>
        <div className="mt-10">
          <ProfileForm
            mode="edit"
            initial={{
              sex: p.sex,
              birthYear: p.birthYear,
              heightCm: p.heightCm,
              weightKg: p.weightKg,
              activity: p.activity,
              goal: p.goal,
              dietType: p.dietType,
              cookPreference: p.cookPreference,
              mealsPerDay: p.mealsPerDay === 4 ? 4 : 3,
              location:
                p.lat !== null && p.lng !== null
                  ? { name: p.localityName ?? "Saved location", lat: p.lat, lng: p.lng }
                  : null,
            }}
          />
        </div>
      </div>
    </main>
  );
}
