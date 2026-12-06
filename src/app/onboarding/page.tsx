import { redirect } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import ProfileForm from "@/components/profile/ProfileForm";
import { getProfile, requireUser } from "@/lib/session";

export const metadata = { title: "Set up your plan · GourmetGo" };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  if (await getProfile(user.id)) redirect("/today");
  return (
    <main className="min-h-screen px-4 py-10">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,rgba(249,115,22,0.12),transparent_60%)]" />
      <div className="relative mx-auto max-w-xl">
        <Link href="/" className="mb-10 inline-flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-orange-400 to-orange-600">
            <UtensilsCrossed className="h-5 w-5 text-white" />
          </span>
          <span className="text-lg font-bold">
            Gourmet<span className="text-orange-500">Go</span>
          </span>
        </Link>
        <ProfileForm mode="onboarding" />
      </div>
    </main>
  );
}
