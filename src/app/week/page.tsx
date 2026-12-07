import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarRange, ChefHat, Clock, Flame, RefreshCw, Shuffle, Store, UtensilsCrossed } from "lucide-react";
import Navbar from "@/components/Navbar";
import SubmitButton from "@/components/SubmitButton";
import SwapSheet from "@/components/plan/SwapSheet";
import { SlotIcon } from "@/components/food/icons";
import AddAllToListButton from "@/components/kitchen/AddAllToListButton";
import CopyListButton from "@/components/kitchen/CopyListButton";
import { addDays } from "@/lib/dates";
import { formatGrams } from "@/lib/kitchen/groceries";
import { groceriesFor, weekPlans } from "@/lib/kitchen/service";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { btn, page } from "@/lib/ui";
import { regenerateDayAction } from "./actions";

export const metadata: Metadata = { title: "Your week · GourmetGo" };

const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

function dayName(iso: string, today: string) {
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
}
function dayDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export default async function WeekPage() {
  const { profile } = await requireProfile("/week");
  const today = await userToday();
  const week = await weekPlans(profile, today);
  const allItems = week.flatMap((d) => d.items);
  const groceries = await groceriesFor(allItems);

  const dayTotals = week.map((d) => ({
    kcal: d.items.reduce((s, i) => s + (i.kcal ?? i.targetKcal), 0),
    protein: d.items.reduce((s, i) => s + (i.protein ?? i.targetProtein), 0),
  }));
  const avgKcal = Math.round(dayTotals.reduce((s, d) => s + d.kcal, 0) / week.length);
  const avgProtein = Math.round(dayTotals.reduce((s, d) => s + d.protein, 0) / week.length);
  const cooked = allItems.filter((i) => i.recipeId);
  const uniqueRecipes = new Set(cooked.map((i) => i.recipeId)).size;
  const minutes = cooked.reduce((s, i) => s + (i.recipeMinutes ?? 0), 0);
  const groceryCount = groceries.reduce((s, g) => s + g.items.length, 0);
  const listItems = groceries.flatMap((g) =>
    g.items.map((i) => ({ name: i.label, measure: i.grams ? `≈ ${formatGrams(i.grams)}` : i.extras.join(", ") || undefined })),
  );
  const listText = groceries
    .map((g) => `${g.aisle}\n${g.items.map((i) => `- ${i.label}${i.grams ? ` (${formatGrams(i.grams)})` : ""}`).join("\n")}`)
    .join("\n\n");

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <section className={`${page.wide} pt-10 sm:pt-16`}>
        <p className="rise inline-flex items-center gap-2 type-eyebrow text-tint">
          <CalendarRange className="size-4" /> Week planner
        </p>
        <h1 className="rise mt-3 type-display text-balance" style={{ animationDelay: "60ms" }}>
          Seven days, <span className="text-gradient-brand">one shop.</span>
        </h1>
        <p className="rise mt-4 max-w-[56ch] type-callout text-muted-foreground" style={{ animationDelay: "120ms" }}>
          Every day planned to your {profile.targetKcal.toLocaleString()} kcal and {profile.targetProtein} g protein targets, with no
          repeats. Shuffle anything you don&apos;t fancy, then shop for the whole week at once.
        </p>

        <dl className="rise mt-8 grid grid-cols-2 overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#070707] sm:grid-cols-4" style={{ animationDelay: "180ms" }}>
          {[
            { v: avgKcal.toLocaleString(), u: "kcal", l: `avg a day · target ${profile.targetKcal.toLocaleString()}` },
            { v: String(avgProtein), u: "g", l: `protein a day · target ${profile.targetProtein}` },
            { v: String(uniqueRecipes), u: "", l: "different recipes" },
            { v: String(groceryCount), u: "", l: "things to buy" },
          ].map((s, i) => (
            <div key={s.l} className={`p-5 sm:p-6 ${i % 2 ? "border-l border-white/[0.06]" : ""} ${i > 1 ? "border-t border-white/[0.06] sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
              <dd className="font-display text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">
                {s.v}
                {s.u && <span className="ml-1 text-base font-medium tracking-normal text-muted-foreground">{s.u}</span>}
              </dd>
              <dt className="mt-2 type-footnote text-muted-foreground">{s.l}</dt>
            </div>
          ))}
        </dl>
        {minutes > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 type-footnote text-muted-foreground">
            <Clock className="size-3.5" /> About {minutes >= 90 ? `${Math.round(minutes / 60)} hours` : `${minutes} minutes`} of cooking across the week where we know prep times.
          </p>
        )}
      </section>

      {/* ---------- Days ---------- */}
      <section className={`${page.wide} mt-14`} aria-label="Days">
        <ol className="space-y-4">
          {week.map((d, n) => {
            const t = dayTotals[n];
            const pct = Math.min(1.2, t.kcal / profile.targetKcal);
            return (
              <li key={d.date} className="stagger surface rounded-[28px] p-3 sm:p-4" style={{ ["--i" as string]: n }}>
                <div className="grid gap-4 lg:grid-cols-[200px_1fr]">
                  <div className="flex items-start justify-between gap-3 px-2 pt-2 lg:flex-col lg:justify-between lg:pb-2">
                    <div>
                      <p className={`font-display text-[22px] font-bold tracking-[-0.03em] ${d.date === today ? "text-gradient-brand" : ""}`}>
                        {dayName(d.date, today)}
                      </p>
                      <p className="type-footnote text-muted-foreground">{dayDate(d.date)}</p>
                      <p className="mt-3 type-footnote tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">{Math.round(t.kcal).toLocaleString()}</span> kcal ·{" "}
                        <span className="font-semibold text-protein">{Math.round(t.protein)}</span> g protein
                      </p>
                      <span className="mt-2 block h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
                        <span className="block h-full rounded-full bg-brand" style={{ width: `${(pct / 1.2) * 100}%` }} />
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {d.date === today && (
                        <Link href="/today" className={btn("tinted", "sm")}>
                          Open today
                        </Link>
                      )}
                      <form action={regenerateDayAction}>
                        <input type="hidden" name="date" value={d.date} />
                        <SubmitButton title={`New plan for ${dayName(d.date, today)}`} className={btn("secondary", "iconSm")}>
                          <RefreshCw />
                        </SubmitButton>
                      </form>
                    </div>
                  </div>

                  <ul className={`grid gap-2 sm:grid-cols-2 ${d.items.length >= 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
                    {d.items.map((item) => {
                      const eatOut = item.mode === "eat_out" || !item.recipeId;
                      return (
                        <li key={item.position} className="group relative overflow-hidden rounded-[20px] bg-[#0d0d0e] ring-1 ring-inset ring-white/[0.06]">
                          {eatOut ? (
                            <div className="flex h-full min-h-[150px] flex-col justify-between bg-[radial-gradient(circle_at_80%_0%,rgb(255_140_40/0.16),transparent_60%)] p-4">
                              <span className="inline-flex items-center gap-1.5 type-eyebrow text-muted-foreground">
                                <SlotIcon slot={item.slot} className="size-3.5" /> {SLOT_LABEL[item.slot]}
                              </span>
                              <div>
                                <p className="inline-flex items-center gap-1.5 type-headline">
                                  <Store className="size-4 text-tint" /> Eating out
                                </p>
                                <p className="mt-1 type-footnote tabular-nums text-muted-foreground">
                                  Aim ~{item.targetKcal} kcal · {item.targetProtein} g protein
                                </p>
                                <SwapSheet date={d.date} position={item.position} className={`${btn("secondary", "sm")} mt-3`}>
                                  <ChefHat /> Cook instead
                                </SwapSheet>
                              </div>
                            </div>
                          ) : (
                            <>
                              <Link href={`/recipes/${item.recipeId}`} className="relative block h-[150px]">
                                {item.recipeImage ? (
                                  <Image src={item.recipeImage} alt="" fill sizes="(max-width: 640px) 90vw, 260px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                                ) : (
                                  <span className="flex h-full items-center justify-center">
                                    <UtensilsCrossed className="size-6 text-muted-foreground" />
                                  </span>
                                )}
                                <span className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide backdrop-blur-md">
                                  <SlotIcon slot={item.slot} className="size-3 text-tint" /> {SLOT_LABEL[item.slot]}
                                </span>
                                <span className="absolute inset-x-3 bottom-3">
                                  <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{item.recipeName}</span>
                                  <span className="mt-1 flex gap-2.5 text-[12px] tabular-nums text-foreground/75">
                                    <span className="inline-flex items-center gap-1">
                                      <Flame className="size-3 text-tint" /> {Math.round(item.kcal ?? 0)}
                                    </span>
                                    <span className="text-protein">{Math.round(item.protein ?? 0)} g P</span>
                                    {item.portion !== 1 && <span>{item.portion}×</span>}
                                  </span>
                                </span>
                              </Link>
                              <SwapSheet
                                date={d.date}
                                position={item.position}
                                current={item.recipeName}
                                className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/60 text-foreground backdrop-blur-md ring-1 ring-inset ring-white/15 transition-opacity hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                              >
                                <Shuffle className="size-4" />
                              </SwapSheet>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ---------- Groceries ---------- */}
      <section className={`${page.wide} mt-20`} aria-labelledby="grocery-heading">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="type-eyebrow text-tint">One shop</p>
            <h2 id="grocery-heading" className="mt-2 type-title1">
              The week&apos;s groceries
            </h2>
            <p className="mt-2 max-w-[56ch] type-subhead text-muted-foreground">
              Every ingredient scaled to your portions and added up across recipes, sorted by aisle. Weights are estimates; round
              up when you shop.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AddAllToListButton items={listItems} label="Add all to shopping list" variant="primary" size="md" />
            <CopyListButton text={listText} />
          </div>
        </div>

        {groceries.length === 0 ? (
          <p className="mt-8 rounded-[24px] border border-dashed border-white/15 p-8 text-center type-subhead text-muted-foreground">
            Nothing to cook this week. Switch some meals to recipes to build a list.
          </p>
        ) : (
          <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {groceries.map((g) => (
              <div key={g.aisle} className="surface mb-4 break-inside-avoid rounded-[24px] p-5">
                <p className="flex items-center justify-between type-eyebrow text-muted-foreground">
                  {g.aisle} <span className="tabular-nums">{g.items.length}</span>
                </p>
                <ul className="mt-3 space-y-2">
                  {g.items.map((i) => (
                    <li key={i.label} className="flex items-baseline justify-between gap-3 type-callout">
                      <span className="min-w-0">
                        {i.label}
                        {i.recipes > 1 && <span className="ml-1.5 type-caption text-muted-foreground">×{i.recipes} recipes</span>}
                      </span>
                      <span className="shrink-0 type-footnote tabular-nums text-muted-foreground">
                        {i.grams ? formatGrams(i.grams) : i.extras[0] ?? ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
