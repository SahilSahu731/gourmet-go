import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChefHat,
  Clock,
  Flame,
  Activity,
  CalendarRange,
  NotebookPen,
  PartyPopper,
  Plus,
  RefreshCw,
  Shuffle,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SubmitButton from "@/components/SubmitButton";
import SwapSheet from "@/components/plan/SwapSheet";
import EatOutArt from "@/components/food/EatOutArt";
import { SlotIcon } from "@/components/food/icons";
import DayRings from "@/components/today/DayRings";
import MacroBar from "@/components/today/MacroBar";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { formatDay } from "@/lib/dates";
import { getDayLog, getOrCreatePlan, getStreak, type PlanItem } from "@/lib/plan/service";
import { btn, link, page } from "@/lib/ui";
import {
  deleteLogAction,
  logPlannedMealAction,
  regeneratePlanAction,
  swapMealAction,
} from "./actions";

export const metadata = { title: "Today · GourmetGo" };

const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

const pill =
  "inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-[13px] font-medium tabular-nums ring-1 ring-inset ring-white/10";

function MealFacts({ item }: { item: PlanItem }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      <span className={pill}>
        <Flame className="size-3.5 text-energy" aria-hidden /> {Math.round(item.kcal ?? 0)} kcal
      </span>
      <span className={pill}>
        <span className="size-2 rounded-full bg-protein" aria-hidden /> {Math.round(item.protein ?? 0)} g protein
      </span>
      {item.recipeMinutes && (
        <span className={pill}>
          <Clock className="size-3.5 text-muted-foreground" aria-hidden /> {item.recipeMinutes} min
        </span>
      )}
      {item.portion !== 1 && <span className={pill}>{item.portion}× serving</span>}
    </div>
  );
}

function SwapForm({ item, mode, children }: { item: PlanItem; mode: "cook" | "eat_out"; children: React.ReactNode }) {
  return (
    <form action={swapMealAction}>
      <input type="hidden" name="position" value={item.position} />
      <input type="hidden" name="mode" value={mode} />
      <SubmitButton className={btn("secondary", "sm")}>{children}</SubmitButton>
    </form>
  );
}

function PlanCard({ item, logged, date }: { item: PlanItem; logged: boolean; date: string }) {
  const target = (
    <span className="type-footnote tabular-nums text-muted-foreground">
      Aim ~{item.targetKcal} kcal · {item.targetProtein} g protein
    </span>
  );

  if (item.mode === "eat_out" || !item.recipeId) {
    return (
      <article className="group grid overflow-hidden rounded-[26px] border border-white/[0.08] bg-[linear-gradient(180deg,#101011,#09090a)] sm:grid-cols-[220px_1fr]">
        <div className="relative h-36 bg-black sm:h-auto">
          <EatOutArt kcal={item.targetKcal} />
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="type-eyebrow text-tint">{SLOT_LABEL[item.slot]}</span>
            {target}
          </div>
          <h3 className="mt-2 font-display text-[22px] font-bold tracking-[-0.03em]">Eating out</h3>
          <p className="mt-1.5 type-subhead text-muted-foreground">
            You&apos;ve got about {item.targetKcal} kcal for this meal. Lean towards grilled, tandoori or bowl-style dishes to
            get {item.targetProtein} g of protein in, then log what you had.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {logged ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-tint/10 px-4 type-subhead font-semibold text-tint ring-1 ring-inset ring-tint/25">
                <Check className="size-4" strokeWidth={2.75} /> Logged
              </span>
            ) : (
              <Link href={`/log?slot=${item.slot}`} className={btn("primary", "sm")}>
                <Plus /> Log what I ate
              </Link>
            )}
            <SwapSheet date={date} position={item.position} className={btn("secondary", "sm")}>
              <ChefHat /> Cook instead
            </SwapSheet>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group grid overflow-hidden rounded-[26px] border bg-[linear-gradient(180deg,#101011,#09090a)] transition-[border-color,box-shadow] duration-300 sm:grid-cols-[220px_1fr] ${
        logged ? "border-tint/25" : "border-white/[0.08] hover:border-white/15 hover:shadow-[0_24px_60px_-30px_rgb(255_140_40/0.35)]"
      }`}
    >
      <Link href={`/recipes/${item.recipeId}`} tabIndex={-1} aria-hidden className="relative block h-44 overflow-hidden bg-fill sm:h-auto sm:min-h-[200px]">
        {item.recipeImage ? (
          <Image
            src={item.recipeImage}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 220px"
            className={`object-cover transition-[transform,filter] duration-700 ease-out group-hover:scale-105 ${logged ? "brightness-[0.55] saturate-50" : ""}`}
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <UtensilsCrossed className="size-8 text-muted-foreground" />
          </span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-black/30" />
        {logged && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex -rotate-12 items-center gap-1.5 rounded-xl border-2 border-tint px-3 py-1 font-display text-lg font-bold uppercase tracking-wider text-tint">
              <Check className="size-5" strokeWidth={3} /> Eaten
            </span>
          </span>
        )}
      </Link>
      <div className="flex flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="type-eyebrow text-tint">{SLOT_LABEL[item.slot]}</span>
          {target}
        </div>
        <Link href={`/recipes/${item.recipeId}`} className="mt-2 inline-flex items-start gap-1.5 hover:text-tint">
          <h3 className="font-display text-[22px] font-bold leading-tight tracking-[-0.03em] text-balance">{item.recipeName}</h3>
          <ArrowUpRight className="mt-1 size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        </Link>
        <MealFacts item={item} />
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {logged ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-tint/10 px-4 type-subhead font-semibold text-tint ring-1 ring-inset ring-tint/25">
              <Check className="size-4" strokeWidth={2.75} /> Logged
            </span>
          ) : (
            <form action={logPlannedMealAction}>
              <input type="hidden" name="position" value={item.position} />
              <SubmitButton className={btn("primary", "sm")}>
                <Check strokeWidth={2.75} /> I ate this
              </SubmitButton>
            </form>
          )}
          <SwapSheet date={date} position={item.position} current={item.recipeName} className={btn("secondary", "sm")}>
            <Shuffle /> Swap
          </SwapSheet>
          {item.slot !== "breakfast" && item.slot !== "snack" && (
            <SwapForm item={item} mode="eat_out">
              <Store /> Eat out
            </SwapForm>
          )}
        </div>
      </div>
    </article>
  );
}

/** Big "what's next" card in the header. */
function UpNext({ item }: { item: PlanItem | null }) {
  if (!item) {
    return (
      <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-[30px] border border-white/10 bg-[radial-gradient(circle_at_50%_30%,rgb(255_140_40/0.25),transparent_65%),#0b0b0c] p-8 text-center">
        <span className="float flex size-16 items-center justify-center rounded-2xl bg-brand text-primary-foreground shadow-[0_20px_50px_-10px_rgb(255_122_26/0.7)]">
          <PartyPopper className="size-8" />
        </span>
        <p className="mt-5 font-display text-2xl font-bold tracking-[-0.03em]">Every meal logged</p>
        <p className="mt-1 type-subhead text-muted-foreground">Nice work. See you tomorrow.</p>
      </div>
    );
  }
  const eatOut = item.mode === "eat_out" || !item.recipeId;
  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[30px] border border-white/10 bg-[#0b0b0c] shadow-[0_40px_100px_-40px_rgb(255_122_26/0.55)]">
      {eatOut ? (
        <EatOutArt kcal={item.targetKcal} align="top" />
      ) : (
        item.recipeImage && (
          <Image
            src={item.recipeImage}
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 520px"
            className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          />
        )
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
      <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold backdrop-blur-md ring-1 ring-inset ring-white/10">
        <SlotIcon slot={item.slot} className="size-3.5 text-tint" /> Up next · {SLOT_LABEL[item.slot]}
      </span>
      <div className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
        <p className="font-display text-[26px] font-bold leading-tight tracking-[-0.03em] text-balance sm:text-[30px]">
          {eatOut ? "Eating out" : item.recipeName}
        </p>
        <p className="mt-1.5 type-subhead tabular-nums text-foreground/75">
          {eatOut
            ? `Around ${item.targetKcal} kcal · ${item.targetProtein} g+ protein`
            : `${Math.round(item.kcal ?? 0)} kcal · ${Math.round(item.protein ?? 0)} g protein${item.recipeMinutes ? ` · ${item.recipeMinutes} min` : ""}`}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {eatOut ? (
            <Link href={`/log?slot=${item.slot}`} className={btn("primary", "md")}>
              <Plus /> Log what I ate
            </Link>
          ) : (
            <>
              <form action={logPlannedMealAction}>
                <input type="hidden" name="position" value={item.position} />
                <SubmitButton className={btn("primary", "md")}>
                  <Check strokeWidth={2.75} /> I ate this
                </SubmitButton>
              </form>
              <Link href={`/recipes/${item.recipeId}`} className={`${btn("secondary", "md")} bg-black/50! backdrop-blur-md`}>
                <ChefHat /> Cook it
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function TodayPage() {
  const { user, profile } = await requireProfile("/today");
  const today = await userToday();
  const [{ items }, { logs, totals }, streak] = await Promise.all([
    getOrCreatePlan(profile, today),
    getDayLog(user.id, today),
    getStreak(user.id, today),
  ]);

  const loggedKey = new Set(logs.map((l) => `${l.slot}:${l.recipeId}`));
  const isLogged = (i: PlanItem) => loggedKey.has(`${i.slot}:${i.recipeId}`);
  const next = items.find((i) => !isLogged(i)) ?? null;
  const plannedKcal = items.reduce((s, i) => s + (i.kcal ?? i.targetKcal), 0);
  const firstName = user.name?.split(" ")[0];
  const kcalLeft = Math.max(0, Math.round(profile.targetKcal - totals.kcal));
  const proteinLeft = Math.max(0, Math.round(profile.targetProtein - totals.protein));
  const ambient = next?.recipeImage ?? items.find((i) => i.recipeImage)?.recipeImage ?? null;

  return (
    <main className="min-h-screen pb-24">
      <Navbar backdrop={false} />

      {/* ---------- Header: greeting + what's next ---------- */}
      <section className="relative isolate -mt-(--nav-h) overflow-hidden pb-12 pt-[calc(var(--nav-h)+2.5rem)] sm:pt-[calc(var(--nav-h)+3.5rem)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {ambient && (
            <Image src={ambient} alt="" fill sizes="100vw" className="scale-125 object-cover opacity-40 blur-3xl saturate-150" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.35),#000_92%)]" />
          <div className="absolute inset-0 bg-dots opacity-50" />
          <div className="grain absolute inset-0" />
        </div>

        <div className={`${page.wide} grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]`}>
          <div>
            <p className="rise type-eyebrow text-tint">{formatDay(today)}</p>
            <h1 className="rise mt-3 type-display text-balance" style={{ animationDelay: "60ms" }}>
              {firstName ? `Hey ${firstName},` : "Hey there,"}{" "}
              <span className="text-gradient-brand">
                {next ? `${SLOT_LABEL[next.slot].toLowerCase()}'s up next.` : "you nailed today."}
              </span>
            </h1>
            <p className="rise mt-4 max-w-[46ch] type-callout text-foreground/75" style={{ animationDelay: "120ms" }}>
              {kcalLeft > 0 ? (
                <>
                  <span className="font-semibold text-foreground tabular-nums">{kcalLeft.toLocaleString()} kcal</span> and{" "}
                  <span className="font-semibold text-foreground tabular-nums">{proteinLeft} g protein</span> to go. Your
                  plan below adds up to about {Math.round(plannedKcal).toLocaleString()} kcal.
                </>
              ) : (
                "You've hit your calories for today. Anything else is a bonus."
              )}
            </p>
            <div className="rise mt-7 flex flex-wrap items-center gap-2" style={{ animationDelay: "180ms" }}>
              {streak > 0 && (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 type-subhead font-semibold tabular-nums text-primary-foreground shadow-[0_10px_30px_-10px_rgb(255_122_26/0.8)]">
                  <Flame className="size-4" aria-hidden /> {streak}-day streak
                </span>
              )}
              <Link href="/log" className={`${btn("secondary", "sm")} bg-black/40! backdrop-blur-md`}>
                <Plus /> Log a meal
              </Link>
              <form action={regeneratePlanAction}>
                <SubmitButton className={`${btn("secondary", "sm")} bg-black/40! backdrop-blur-md`}>
                  <RefreshCw /> New plan
                </SubmitButton>
              </form>
              <Link href="/week" className={`${btn("secondary", "sm")} bg-black/40! backdrop-blur-md`}>
                <CalendarRange /> Week
              </Link>
              <Link href="/progress" className={`${btn("secondary", "sm")} bg-black/40! backdrop-blur-md`}>
                <Activity /> Progress
              </Link>
            </div>
          </div>
          <div className="rise" style={{ animationDelay: "140ms" }}>
            <UpNext item={next} />
          </div>
        </div>
      </section>

      <div className={page.wide}>
        {/* ---------- Totals ---------- */}
        <section
          aria-label="Today's totals"
          className="stagger grid items-center gap-8 rounded-[30px] border border-white/[0.08] bg-[radial-gradient(ellipse_at_0%_0%,rgb(255_140_40/0.10),transparent_55%),linear-gradient(180deg,#0f0f10,#080808)] p-6 sm:p-8 md:grid-cols-[auto_1fr_1fr] md:gap-10"
        >
          <div className="mx-auto">
            <DayRings
              kcal={totals.kcal}
              kcalTarget={profile.targetKcal}
              protein={totals.protein}
              proteinTarget={profile.targetProtein}
              size={196}
              id="today"
            />
          </div>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-1">
            {(
              [
                ["Calories", totals.kcal, profile.targetKcal, "kcal", "bg-energy"],
                ["Protein", totals.protein, profile.targetProtein, "g", "bg-protein"],
              ] as const
            ).map(([label, v, t, unit, dot]) => (
              <div key={label}>
                <div className="flex items-center gap-2 type-eyebrow text-muted-foreground">
                  <span className={`size-2.5 rounded-full ${dot}`} aria-hidden /> {label}
                </div>
                <div className="mt-1.5 font-display text-[34px] font-bold leading-none tracking-[-0.04em] tabular-nums">
                  {Math.round(v).toLocaleString()}
                  <span className="ml-1 text-base font-medium tracking-normal text-muted-foreground">
                    / {t.toLocaleString()} {unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-5 md:border-l md:border-white/[0.06] md:pl-10">
            <MacroBar label="Carbs" value={totals.carbs} target={profile.targetCarbs} color="var(--carbs)" />
            <MacroBar label="Fat" value={totals.fat} target={profile.targetFat} color="var(--fat)" />
            <p className="type-footnote text-muted-foreground">
              Targets from your profile.{" "}
              <Link href="/profile" className={link}>
                Change goals
              </Link>
            </p>
          </div>
        </section>

        {/* ---------- Plan timeline ---------- */}
        <section className="mt-16" aria-labelledby="plan-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="type-eyebrow text-tint">The plan</p>
              <h2 id="plan-heading" className="mt-2 type-title1">
                Today&apos;s plan
              </h2>
            </div>
            <p className="type-subhead tabular-nums text-muted-foreground">
              {items.filter(isLogged).length} of {items.length} eaten
            </p>
          </div>
          <ol className="relative mt-8 space-y-5">
            <span
              aria-hidden
              className="absolute bottom-6 left-[23px] top-6 w-px bg-gradient-to-b from-tint/60 via-white/10 to-transparent max-sm:hidden"
            />
            {items.map((item, i) => {
              const done = isLogged(item);
              return (
                <li
                  key={item.position}
                  className="stagger relative grid gap-4 sm:grid-cols-[48px_1fr] sm:gap-6"
                  style={{ ["--i" as string]: i + 1 }}
                >
                  <span
                    className={`relative z-10 hidden size-12 items-center justify-center rounded-2xl ring-1 ring-inset sm:flex ${
                      done
                        ? "bg-brand text-primary-foreground ring-transparent shadow-[0_0_30px_-4px_rgb(255_140_40/0.7)]"
                        : item === next
                          ? "bg-[#1a1208] text-tint ring-tint/40"
                          : "bg-[#0e0e0f] text-muted-foreground ring-white/10"
                    }`}
                    aria-hidden
                  >
                    {done ? <Check className="size-5" strokeWidth={3} /> : <SlotIcon slot={item.slot} className="size-5" />}
                  </span>
                  <PlanCard item={item} logged={done} date={today} />
                </li>
              );
            })}
          </ol>
        </section>

        {/* ---------- Log ---------- */}
        <section className="mt-16" aria-labelledby="log-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="type-eyebrow text-tint">Your food diary</p>
              <h2 id="log-heading" className="mt-2 type-title1">
                What you ate
              </h2>
            </div>
            <Link href="/log" className={btn("secondary", "sm")}>
              <Plus /> Log something
            </Link>
          </div>
          {logs.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-[26px] border border-dashed border-white/15 px-6 py-12 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-tint/10 text-tint">
                <NotebookPen className="size-6" strokeWidth={1.8} />
              </span>
              <p className="mt-4 type-headline">Nothing logged yet</p>
              <p className="mt-1 max-w-sm type-subhead text-muted-foreground">
                Tap <span className="font-semibold text-foreground">I ate this</span> on a planned
                meal, or log anything else you eat.
              </p>
            </div>
          ) : (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {logs.map((l, i) => {
                return (
                  <li
                    key={l.id}
                    className="stagger flex items-center gap-4 rounded-[22px] border border-white/[0.08] bg-[#0c0c0d] p-3 pr-2"
                    style={{ ["--i" as string]: i }}
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-tint/10 text-tint">
                      <SlotIcon slot={l.slot} className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate type-callout font-semibold">{l.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 type-footnote tabular-nums text-muted-foreground">
                        <span>{SLOT_LABEL[l.slot]}</span>·<span>{Math.round(l.kcal)} kcal</span>·
                        <span>{Math.round(l.protein)} g protein</span>
                        {l.portion !== 1 && <span>· {l.portion}×</span>}
                        {l.rating && (
                          <span className="inline-flex items-center gap-0.5" aria-label={`${l.rating} stars`}>
                            {Array.from({ length: l.rating }, (_, k) => (
                              <Star key={k} className="size-3 fill-star text-star" aria-hidden />
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                    <form action={deleteLogAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <SubmitButton title={`Remove ${l.name}`} className={`${btn("ghost", "iconSm")} hover:text-destructive`}>
                        <Trash2 />
                      </SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
