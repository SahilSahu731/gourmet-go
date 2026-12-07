import Image from "next/image";
import { redirect } from "next/navigation";
import { ChefHat, ShieldCheck, Sparkles } from "lucide-react";
import Logo from "@/components/Logo";
import ProfileForm from "@/components/profile/ProfileForm";
import { getFoodPhotos } from "@/lib/photos";
import { getProfile, requireUser } from "@/lib/session";

export const metadata = { title: "Set up your plan · GourmetGo" };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  if (await getProfile(user.id)) redirect("/today");
  const photos = await getFoodPhotos(12);
  const cols = [0, 1, 2].map((c) => photos.filter((_, i) => i % 3 === c));

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Food wall (desktop) */}
      <aside className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        {photos.length >= 6 && (
          <div aria-hidden className="absolute inset-0 flex gap-3 p-3 opacity-80">
            {cols.map((col, c) => (
              <div key={c} className="flex-1 overflow-hidden">
                <div
                  className={`flex flex-col gap-3 ${c % 2 ? "marquee-y-reverse" : "marquee-y"}`}
                  style={{ ["--marquee-duration" as string]: `${60 + c * 12}s` }}
                >
                  {[...col, ...col].map((src, i) => (
                    <div key={i} className="relative aspect-[3/4] overflow-hidden rounded-[24px]">
                      <Image src={src} alt="" fill sizes="240px" className="object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#000_5%,rgb(0_0_0/0.4)_50%,rgb(0_0_0/0.6)_100%)]" />
        <div className="absolute inset-y-0 right-0 w-40 bg-gradient-to-r from-transparent to-black" />
        <div className="grain absolute inset-0" />
        <div className="absolute inset-x-10 bottom-12">
          <h2 className="type-display text-balance">
            Your plate, <span className="text-gradient-brand">planned.</span>
          </h2>
          <p className="mt-4 max-w-[40ch] type-callout text-foreground/75">
            A few quick questions and you get daily calorie and protein targets, plus a menu built
            around your body and your diet.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {[
              { Icon: ChefHat, label: "800+ recipes" },
              { Icon: ShieldCheck, label: "USDA nutrition" },
              { Icon: Sparkles, label: "Cook from your fridge" },
            ].map(({ Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3.5 py-1.5 type-footnote backdrop-blur-md"
              >
                <Icon className="size-3.5 text-tint" aria-hidden /> {label}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form */}
      <section className="relative isolate px-5 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-10 lg:px-16 lg:pt-10">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]">
          <div className="absolute inset-0 bg-glow opacity-60" />
          <div className="absolute inset-0 bg-dots opacity-50" />
        </div>
        <div className="mx-auto max-w-[600px]">
          <div className="mb-10 mt-2">
            <Logo />
          </div>
          <ProfileForm mode="onboarding" />
        </div>
      </section>
    </main>
  );
}
