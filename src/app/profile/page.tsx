import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ChefHat, Download, Flame, NotebookPen, Star, Trophy, UtensilsCrossed } from "lucide-react";
import Navbar from "@/components/Navbar";
import ProfileForm from "@/components/profile/ProfileForm";
import SignOutButton from "@/components/profile/SignOutButton";
import { getStreak } from "@/lib/plan/service";
import { bmi, bmr, computeTargets, weeklyChangeKg } from "@/lib/plan/targets";
import { profileStats } from "@/lib/profile/service";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { btn, page } from "@/lib/ui";

export const metadata: Metadata = { title: "Profile & goals · GourmetGo" };

const DIET_LABEL = { any: "Eats everything", pescatarian: "Pescatarian", vegetarian: "Vegetarian", vegan: "Vegan" };
const GOAL_LABEL = { lose: "Losing fat", maintain: "Eating better", gain: "Building muscle" };
const ACTIVITY_LABEL = { sedentary: "Mostly sitting", light: "Lightly active", moderate: "Moderately active", active: "Very active", very_active: "Athlete" };

const tile = "rounded-[26px] border border-white/[0.07] bg-[linear-gradient(180deg,#0f0f10,#080808)] p-5 sm:p-6";

function monthYear(d: Date) {
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export default async function ProfilePage() {
  const { user, profile: p } = await requireProfile("/profile");
  const today = await userToday();
  const [stats, streak] = await Promise.all([profileStats(user.id), getStreak(user.id, today)]);

  const body = { sex: p.sex, birthYear: p.birthYear, heightCm: p.heightCm, weightKg: p.weightKg, activity: p.activity, goal: p.goal };
  const { tdee } = computeTargets(body);
  const rest = Math.round(bmr(body));
  const b = bmi(p.heightCm, p.weightKg);
  const pace = weeklyChangeKg(p.targetKcal, tdee);
  const age = new Date().getFullYear() - p.birthYear;
  const initials = (user.name || user.email).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const energy = { protein: p.targetProtein * 4, carbs: p.targetCarbs * 4, fat: p.targetFat * 9 };
  const energySum = energy.protein + energy.carbs + energy.fat;
  // BMI 15–35 mapped onto the scale bar
  const bmiPos = Math.min(100, Math.max(0, ((b.value - 15) / 20) * 100));

  return (
    <main className="min-h-screen pb-24">
      <Navbar backdrop={false} />

      {/* ---------- Header ---------- */}
      <section className="relative isolate -mt-(--nav-h) overflow-hidden pb-10 pt-[calc(var(--nav-h)+2.5rem)] sm:pt-[calc(var(--nav-h)+3.5rem)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="aurora left-[-10%] top-[-30%] h-[460px] w-[560px] bg-[#ff7a1a]/40" />
          <div className="aurora right-[-10%] top-[-20%] h-[400px] w-[480px] bg-[#5e97f2]/20 [animation-delay:-8s]" />
          <div className="absolute inset-0 bg-dots opacity-50" />
          <div className="grain absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-black" />
        </div>
        <div className={`${page.wide} flex flex-col items-start gap-6 sm:flex-row sm:items-center`}>
          <div className="rise relative shrink-0 rounded-full bg-[conic-gradient(from_200deg,#ffd27a,#ff7a1a,#e5484d,#ffd27a)] p-[3px] shadow-[0_20px_60px_-20px_rgb(255_122_26/0.8)]">
            <div className="flex size-24 items-center justify-center rounded-full bg-[#0b0b0c] font-display text-[34px] font-bold tracking-[-0.04em] sm:size-28 sm:text-[40px]">
              {initials}
            </div>
            {streak > 0 && (
              <span className="absolute -bottom-1 -right-1 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[12px] font-bold tabular-nums text-primary-foreground ring-4 ring-black">
                <Flame className="size-3.5" /> {streak}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="rise type-eyebrow text-tint">Profile & goals</p>
            <h1 className="rise mt-2 truncate type-display" style={{ animationDelay: "60ms" }}>
              {user.name || "You"}
            </h1>
            <p className="rise mt-1 truncate type-subhead text-muted-foreground" style={{ animationDelay: "100ms" }}>
              {user.email} · member since {monthYear(new Date(user.createdAt))}
            </p>
            <div className="rise mt-4 flex flex-wrap gap-2" style={{ animationDelay: "140ms" }}>
              {[GOAL_LABEL[p.goal], DIET_LABEL[p.dietType], ACTIVITY_LABEL[p.activity], `${p.mealsPerDay} meals a day`].map((t) => (
                <span key={t} className="rounded-full bg-white/[0.06] px-3 py-1.5 type-footnote font-medium ring-1 ring-inset ring-white/10 backdrop-blur">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className={`${page.wide} space-y-3`}>
        {/* ---------- Numbers ---------- */}
        <section aria-label="Your numbers" className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className={`${tile} relative overflow-hidden lg:col-span-2`}>
            <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-[#ff7a1a]/15 blur-3xl" />
            <p className="relative type-eyebrow text-muted-foreground">Daily target</p>
            <p className="relative mt-2 font-display text-[56px] font-bold leading-none tracking-[-0.05em] tabular-nums">
              <span className="text-gradient-brand">{p.targetKcal.toLocaleString()}</span>
              <span className="ml-2 text-lg font-semibold tracking-normal text-muted-foreground">kcal</span>
            </p>
            <p className="relative mt-3 type-subhead text-muted-foreground">
              Maintenance is about <b className="font-semibold text-foreground tabular-nums">{tdee.toLocaleString()} kcal</b>.{" "}
              {pace < 0
                ? `That's a ${tdee - p.targetKcal} kcal daily deficit, about ${Math.abs(pace)} kg a week.`
                : pace > 0
                  ? `That's a ${p.targetKcal - tdee} kcal daily surplus, about ${pace} kg a week.`
                  : "You're eating to stay steady."}
            </p>
            <div className="relative mt-5 flex h-2 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`Protein ${Math.round((energy.protein / energySum) * 100)}%, carbs ${Math.round((energy.carbs / energySum) * 100)}%, fat ${Math.round((energy.fat / energySum) * 100)}% of calories`}>
              <span style={{ width: `${(energy.protein / energySum) * 100}%` }} className="bg-[#5e97f2]" />
              <span style={{ width: `${(energy.carbs / energySum) * 100}%` }} className="bg-[#26b083]" />
              <span style={{ width: `${(energy.fat / energySum) * 100}%` }} className="bg-[#a682ef]" />
            </div>
            <dl className="relative mt-4 grid grid-cols-3 gap-3">
              {(
                [
                  ["Protein", p.targetProtein, "#5e97f2"],
                  ["Carbs", p.targetCarbs, "#26b083"],
                  ["Fat", p.targetFat, "#a682ef"],
                ] as const
              ).map(([l, v, c]) => (
                <div key={l}>
                  <dt className="inline-flex items-center gap-1.5 type-footnote text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: c }} aria-hidden /> {l}
                  </dt>
                  <dd className="mt-0.5 font-display text-[24px] font-bold tabular-nums tracking-[-0.03em]">
                    {v}
                    <span className="ml-0.5 text-sm font-medium text-muted-foreground">g</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className={tile}>
            <p className="type-eyebrow text-muted-foreground">Body mass index</p>
            <p className="mt-2 font-display text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums">{b.value}</p>
            <p className="mt-1 type-subhead text-muted-foreground">{b.band}</p>
            <div className="relative mt-5 h-2 rounded-full bg-[linear-gradient(90deg,#5e97f2_0%,#26b083_17.5%,#26b083_50%,#f0b32a_50%,#f0b32a_75%,#e5484d_75%)]" aria-hidden>
              <span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-black bg-white" style={{ left: `${bmiPos}%` }} />
            </div>
            <p className="mt-3 type-caption text-muted-foreground">
              {p.heightCm} cm · {p.weightKg} kg. A rough guide that ignores muscle.
            </p>
          </div>

          <div className={tile}>
            <p className="type-eyebrow text-muted-foreground">Energy</p>
            <dl className="mt-3 space-y-3">
              {[
                ["At rest (BMR)", `${rest.toLocaleString()} kcal`],
                ["With activity", `${tdee.toLocaleString()} kcal`],
                ["Age", `${age}`],
                ["Protein per kg", `${(p.targetProtein / p.weightKg).toFixed(1)} g`],
              ].map(([l, v]) => (
                <div key={l} className="flex items-baseline justify-between gap-3 border-b border-white/[0.05] pb-2 last:border-0">
                  <dt className="type-subhead text-muted-foreground">{l}</dt>
                  <dd className="type-subhead font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------- Journey ---------- */}
        <section aria-label="Your journey" className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <div className={tile}>
            <div className="flex items-center justify-between gap-3">
              <p className="type-eyebrow text-muted-foreground">Your journey{stats.first ? ` since ${new Date(stats.first).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}</p>
              <Link href="/progress" className="type-footnote font-medium text-tint hover:underline">
                See progress
              </Link>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {[
                { icon: NotebookPen, v: stats.meals, l: "meals logged" },
                { icon: CalendarDays, v: stats.days, l: "days tracked" },
                { icon: ChefHat, v: stats.recipes, l: "recipes cooked" },
                { icon: Trophy, v: streak, l: "day streak" },
              ].map((x) => (
                <div key={x.l}>
                  <x.icon className="size-5 text-tint" aria-hidden />
                  <dd className="mt-3 font-display text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">{x.v.toLocaleString()}</dd>
                  <dt className="mt-1.5 type-footnote text-muted-foreground">{x.l}</dt>
                </div>
              ))}
            </dl>
            {stats.protein > 0 && (
              <p className="mt-6 rounded-2xl bg-white/[0.04] px-4 py-3 type-subhead text-muted-foreground ring-1 ring-inset ring-white/[0.05]">
                You&apos;ve logged <b className="font-semibold text-protein tabular-nums">{stats.protein >= 1000 ? `${(stats.protein / 1000).toFixed(1)} kg` : `${stats.protein} g`}</b> of protein so far.
              </p>
            )}
          </div>

          {stats.favourite ? (
            <Link href={`/recipes/${stats.favourite.id}`} className="group relative block min-h-[220px] overflow-hidden rounded-[26px] border border-white/[0.07] bg-card">
              {stats.favourite.image ? (
                <Image src={stats.favourite.image} alt="" fill sizes="(max-width: 1024px) 100vw, 420px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              ) : (
                <span className="flex h-full items-center justify-center">
                  <UtensilsCrossed className="size-8 text-muted-foreground" />
                </span>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute inset-x-5 bottom-5">
                <p className="type-eyebrow text-tint">Your go-to</p>
                <p className="mt-1 font-display text-[24px] font-bold leading-tight tracking-[-0.03em] text-balance">{stats.favourite.name}</p>
                <p className="mt-1 inline-flex items-center gap-2 type-footnote tabular-nums text-foreground/75">
                  {stats.favourite.times}× logged
                  {stats.favourite.rating && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 fill-star text-star" /> {stats.favourite.rating}
                    </span>
                  )}
                </p>
              </div>
            </Link>
          ) : (
            <div className={`${tile} flex flex-col items-start justify-center`}>
              <p className="type-headline">No favourite yet</p>
              <p className="mt-1 type-subhead text-muted-foreground">Log a few recipes and your go-to dish shows up here.</p>
              <Link href="/today" className={`${btn("secondary", "sm")} mt-4`}>
                Open today&apos;s plan
              </Link>
            </div>
          )}
        </section>

        {/* ---------- Edit ---------- */}
        <section aria-labelledby="edit-heading" className="pt-12">
          <h2 id="edit-heading" className="type-title1">
            Tune your plan
          </h2>
          <p className="mt-1 mb-6 type-subhead text-muted-foreground">Changes update your targets and the meals planned from today on.</p>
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
            }}
          />
        </section>

        {/* ---------- Account ---------- */}
        <section aria-labelledby="account-heading" className="pt-12">
          <h2 id="account-heading" className="type-title1">
            Account
          </h2>
          <div className={`${tile} mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between`}>
            <div>
              <p className="type-headline">Your data is yours</p>
              <p className="mt-1 max-w-[52ch] type-subhead text-muted-foreground">Download every meal you&apos;ve logged as a spreadsheet-ready CSV.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="/api/me/export" className={btn("secondary", "md")} download>
                <Download /> Export diary
              </a>
              <SignOutButton />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
