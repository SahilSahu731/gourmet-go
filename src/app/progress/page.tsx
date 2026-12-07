import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CalendarCheck, Flame, NotebookPen, Target, Trophy } from "lucide-react";
import Navbar from "@/components/Navbar";
import DailyChart, { CHART, type DailyPoint } from "@/components/progress/DailyChart";
import { addDays } from "@/lib/dates";
import { dailyTotals, topFoods } from "@/lib/kitchen/service";
import { energySplit } from "@/lib/kitchen/lab";
import { getStreak } from "@/lib/plan/service";
import { dayLevel, fillDays, summarize, weekStart, type DayLevel } from "@/lib/progress/stats";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { btn, page } from "@/lib/ui";

export const metadata: Metadata = { title: "Progress · GourmetGo" };

const WEEKS = 12;
const LEVELS: { level: DayLevel; label: string; cls: string }[] = [
  { level: 0, label: "Nothing logged", cls: "bg-white/[0.05]" },
  { level: 1, label: "Logged", cls: "bg-[#5a330c]" },
  { level: 2, label: "Calories on target", cls: "bg-[#b0600f]" },
  { level: 3, label: "Calories and protein on target", cls: "bg-[#ffa62b]" },
];

function short(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export default async function ProgressPage() {
  const { user, profile } = await requireProfile("/progress");
  const today = await userToday();
  const gridStart = addDays(weekStart(today), -7 * (WEEKS - 1));
  const monthStart = addDays(today, -29);
  const [rows, foods, streak] = await Promise.all([
    dailyTotals(user.id, gridStart, today),
    topFoods(user.id, monthStart),
    getStreak(user.id, today),
  ]);
  const targets = { kcal: profile.targetKcal, protein: profile.targetProtein };
  const all = fillDays(rows, gridStart, today);
  const month = all.filter((d) => d.day >= monthStart);
  const s = summarize(month, targets);
  const split = energySplit({ protein: s.avgProtein, carbs: s.avgCarbs, fat: s.avgFat });

  const points = (k: "kcal" | "protein"): DailyPoint[] =>
    month.map((d) => ({ day: d.day, label: short(d.day), value: Math.round(d[k]), logged: d.meals > 0 }));

  // Heatmap: columns are weeks (Mon–Sun), oldest first.
  const weeks = Array.from({ length: WEEKS }, (_, w) => all.slice(w * 7, w * 7 + 7));

  const empty = s.daysLogged === 0;

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <section className={`${page.wide} pt-10 sm:pt-16`}>
        <p className="rise inline-flex items-center gap-2 type-eyebrow text-tint">
          <Activity className="size-4" /> Progress
        </p>
        <h1 className="rise mt-3 type-display text-balance" style={{ animationDelay: "60ms" }}>
          How your <span className="text-gradient-brand">last 30 days</span> went.
        </h1>
        <p className="rise mt-4 max-w-[56ch] type-callout text-muted-foreground" style={{ animationDelay: "120ms" }}>
          Averages count only days you logged, so a day you forgot doesn&apos;t look like a fast.
        </p>
      </section>

      {empty ? (
        <section className={`${page.wide} mt-12`}>
          <div className="flex flex-col items-center rounded-[30px] border border-dashed border-white/15 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-tint/10 text-tint">
              <NotebookPen className="size-6" />
            </span>
            <p className="mt-4 type-title3">Nothing logged yet</p>
            <p className="mt-1 max-w-sm type-subhead text-muted-foreground">Log a few meals and your trends, streaks and favourite foods will show up here.</p>
            <Link href="/log" className={`${btn("primary", "md")} mt-6`}>
              Log your first meal
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* ---------- Headline numbers ---------- */}
          <section className={`${page.wide} mt-10`}>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { icon: Flame, v: s.avgKcal.toLocaleString(), u: "kcal", l: `average day · target ${profile.targetKcal.toLocaleString()}` },
                { icon: Target, v: String(s.avgProtein), u: "g", l: `protein a day · target ${profile.targetProtein}` },
                { icon: CalendarCheck, v: `${s.onTarget}`, u: `/ ${month.length}`, l: "days within 15% of your calories" },
                { icon: Trophy, v: String(streak), u: streak === 1 ? "day" : "days", l: `current streak · best ${s.bestStreak}` },
              ].map((c) => (
                <div key={c.l} className="surface rounded-[24px] p-5">
                  <c.icon className="size-5 text-tint" aria-hidden />
                  <dd className="mt-4 font-display text-[36px] font-bold leading-none tracking-[-0.04em] tabular-nums">
                    {c.v}
                    <span className="ml-1 text-base font-medium tracking-normal text-muted-foreground">{c.u}</span>
                  </dd>
                  <dt className="mt-2 type-footnote text-muted-foreground">{c.l}</dt>
                </div>
              ))}
            </dl>
          </section>

          {/* ---------- Charts ---------- */}
          <section className={`${page.wide} mt-4 grid gap-3 lg:grid-cols-2`}>
            <div className="surface rounded-[28px] p-5 sm:p-6">
              <h2 className="type-headline">Calories per day</h2>
              <p className="type-footnote text-muted-foreground">Last 30 days · line is your target</p>
              <div className="mt-4">
                <DailyChart data={points("kcal")} target={profile.targetKcal} unit="kcal" color={CHART.energy} label="Calories" />
              </div>
            </div>
            <div className="surface rounded-[28px] p-5 sm:p-6">
              <h2 className="type-headline">Protein per day</h2>
              <p className="type-footnote text-muted-foreground">Last 30 days · line is your target</p>
              <div className="mt-4">
                <DailyChart data={points("protein")} target={profile.targetProtein} unit="g" color={CHART.protein} label="Protein" />
              </div>
            </div>
          </section>

          <section className={`${page.wide} mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]`}>
            {/* ---------- Heatmap ---------- */}
            <div className="surface rounded-[28px] p-5 sm:p-6">
              <h2 className="type-headline">Consistency</h2>
              <p className="type-footnote text-muted-foreground">Last {WEEKS} weeks, Monday to Sunday</p>
              <div className="mt-5 overflow-x-auto pb-1">
                <div className="flex gap-[3px]" role="grid" aria-label="Daily consistency heatmap">
                  <div className="mr-1 grid grid-rows-7 gap-[3px] text-[10px] leading-none text-muted-foreground" aria-hidden>
                    {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => (
                      <span key={i} className="flex h-[18px] items-center">
                        {d}
                      </span>
                    ))}
                  </div>
                  {weeks.map((w, wi) => (
                    <div key={wi} className="grid grid-rows-7 gap-[3px]" role="row">
                      {Array.from({ length: 7 }, (_, di) => {
                        const d = w[di];
                        if (!d) return <span key={di} className="size-[18px]" />;
                        const lv = dayLevel(d, targets);
                        const tip = `${short(d.day)}: ${LEVELS[lv].label}${d.meals ? ` · ${Math.round(d.kcal)} kcal, ${Math.round(d.protein)} g protein` : ""}`;
                        return (
                          <span
                            key={di}
                            role="gridcell"
                            title={tip}
                            aria-label={tip}
                            className={`size-[18px] rounded-[5px] transition-transform hover:scale-125 ${LEVELS[lv].cls} ${d.day === today ? "ring-2 ring-white/70 ring-offset-1 ring-offset-black" : ""}`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 type-caption text-muted-foreground">
                {LEVELS.map((l) => (
                  <li key={l.level} className="inline-flex items-center gap-1.5">
                    <span className={`size-3 rounded-[3px] ${l.cls}`} aria-hidden /> {l.label}
                  </li>
                ))}
              </ul>
            </div>

            {/* ---------- Macro split ---------- */}
            <div className="surface rounded-[28px] p-5 sm:p-6">
              <h2 className="type-headline">Where your energy comes from</h2>
              <p className="type-footnote text-muted-foreground">Average logged day</p>
              <div className="mt-6 flex h-8 gap-[2px] overflow-hidden rounded-[8px]" role="img" aria-label={`Protein ${Math.round(split.protein * 100)}%, carbs ${Math.round(split.carbs * 100)}%, fat ${Math.round(split.fat * 100)}%`}>
                {(["protein", "carbs", "fat"] as const).map((k) => (
                  <span key={k} style={{ width: `${split[k] * 100}%`, background: CHART[k] }} title={`${k}: ${Math.round(split[k] * 100)}%`} />
                ))}
              </div>
              <dl className="mt-5 space-y-3">
                {(
                  [
                    ["protein", "Protein", s.avgProtein, profile.targetProtein],
                    ["carbs", "Carbs", s.avgCarbs, profile.targetCarbs],
                    ["fat", "Fat", s.avgFat, profile.targetFat],
                  ] as const
                ).map(([k, label, v, t]) => (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 type-subhead">
                      <span className="size-2.5 rounded-full" style={{ background: CHART[k] }} aria-hidden /> {label}
                    </dt>
                    <dd className="type-subhead tabular-nums">
                      <span className="font-semibold">{Math.round(split[k] * 100)}%</span>
                      <span className="ml-2 text-muted-foreground">
                        {v} g of {t} g
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* ---------- Top foods ---------- */}
          {foods.length > 0 && (
            <section className={`${page.wide} mt-3`}>
              <div className="surface rounded-[28px] p-5 sm:p-6">
                <h2 className="type-headline">Your regulars</h2>
                <p className="type-footnote text-muted-foreground">Most logged in the last 30 days</p>
                <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {foods.map((f, i) => {
                    const inner = (
                      <>
                        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold tabular-nums ${i === 0 ? "bg-brand text-primary-foreground" : "bg-white/[0.06] text-muted-foreground"}`}>
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate type-callout font-medium">{f.name}</span>
                          <span className="block type-footnote tabular-nums text-muted-foreground">
                            {f.times}× · ~{f.kcal} kcal · {f.protein} g protein{f.rating ? ` · ★ ${f.rating}` : ""}
                          </span>
                        </span>
                      </>
                    );
                    return (
                      <li key={f.name}>
                        {f.recipeId ? (
                          <Link href={`/recipes/${f.recipeId}`} className="flex items-center gap-3 rounded-[16px] bg-white/[0.03] p-3 transition-colors hover:bg-white/[0.06]">
                            {inner}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 rounded-[16px] bg-white/[0.03] p-3">{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          )}

          {/* ---------- Table view ---------- */}
          <section className={`${page.wide} mt-3`}>
            <details className="surface group rounded-[24px] p-5">
              <summary className="cursor-pointer type-subhead font-medium text-muted-foreground hover:text-foreground">Show the last 30 days as a table</summary>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left type-footnote tabular-nums">
                  <thead className="text-muted-foreground">
                    <tr>
                      {["Day", "Meals", "kcal", "Protein", "Carbs", "Fat"].map((h) => (
                        <th key={h} className="pb-2 pr-4 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...month].reverse().map((d) => (
                      <tr key={d.day} className="border-t border-white/[0.05]">
                        <td className="py-1.5 pr-4">{short(d.day)}</td>
                        <td className="pr-4">{d.meals}</td>
                        <td className="pr-4">{Math.round(d.kcal)}</td>
                        <td className="pr-4">{Math.round(d.protein)} g</td>
                        <td className="pr-4">{Math.round(d.carbs)} g</td>
                        <td className="pr-4">{Math.round(d.fat)} g</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        </>
      )}
    </main>
  );
}
