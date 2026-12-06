import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChefHat,
  Clock,
  Flame,
  MapPin,
  Plus,
  RefreshCw,
  Shuffle,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SubmitButton from "@/components/SubmitButton";
import CalorieRing from "@/components/today/CalorieRing";
import MacroBar from "@/components/today/MacroBar";
import { requireProfile } from "@/lib/session";
import { userToday } from "@/lib/user-date";
import { formatDay } from "@/lib/dates";
import { getDayLog, getOrCreatePlan, getStreak, type PlanItem } from "@/lib/plan/service";
import {
  deleteLogAction,
  logPlannedMealAction,
  regeneratePlanAction,
  swapMealAction,
} from "./actions";

export const metadata = { title: "Today · GourmetGo" };

const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

const iconBtn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/10 px-4 text-sm font-medium text-zinc-300 transition hover:border-white/30 hover:text-white disabled:opacity-50";

function PlanCard({
  item,
  logged,
  hasLocation,
}: {
  item: PlanItem;
  logged: boolean;
  hasLocation: boolean;
}) {
  const header = (
    <div className="flex items-center justify-between">
      <span className="text-sm font-bold uppercase tracking-wider text-orange-400">
        {SLOT_LABEL[item.slot]}
      </span>
      <span className="text-xs text-zinc-500">
        aim ~{item.targetKcal} kcal · {item.targetProtein}g protein
      </span>
    </div>
  );

  if (item.mode === "eat_out" || !item.recipeId) {
    const exploreHref = `/explore?slot=${item.slot}&kcal=${item.targetKcal}&protein=${item.targetProtein}`;
    return (
      <article className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6">
        {header}
        <div className="mt-4 flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15">
            <Store className="h-7 w-7 text-sky-300" />
          </span>
          <div>
            <h3 className="text-xl font-bold text-white">Eat out</h3>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">
              Look for about {item.targetKcal} kcal with {item.targetProtein}g+ protein: a
              grilled or tandoori protein with rice or roti, a burrito bowl, or a big salad with
              chicken, paneer or tofu. Go easy on fried sides and sugary drinks.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={exploreHref} className={`${iconBtn} border-sky-500/40 text-sky-200`}>
            <MapPin className="h-4 w-4" /> {hasLocation ? "Spots near me" : "Find spots"}
          </Link>
          <Link href={`/log?slot=${item.slot}`} className={iconBtn}>
            <Plus className="h-4 w-4" /> Log what I ate
          </Link>
          <form action={swapMealAction}>
            <input type="hidden" name="position" value={item.position} />
            <input type="hidden" name="mode" value="cook" />
            <SubmitButton className={iconBtn}>
              <ChefHat className="h-4 w-4" /> Cook instead
            </SubmitButton>
          </form>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`overflow-hidden rounded-3xl border bg-zinc-900/60 ${logged ? "border-emerald-500/40" : "border-white/10"}`}
    >
      <div className="flex flex-col sm:flex-row">
        <Link
          href={`/recipes/${item.recipeId}`}
          className="relative h-44 w-full shrink-0 overflow-hidden bg-linear-to-br from-orange-500/30 to-zinc-800 sm:h-auto sm:w-48"
        >
          {item.recipeImage ? (
            <Image src={item.recipeImage} alt={item.recipeName ?? ""} fill sizes="200px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center">
              <UtensilsCrossed className="h-10 w-10 text-orange-300/70" />
            </span>
          )}
        </Link>
        <div className="flex-1 p-6">
          {header}
          <Link href={`/recipes/${item.recipeId}`} className="group">
            <h3 className="mt-3 text-xl font-bold text-white group-hover:text-orange-400">
              {item.recipeName}
            </h3>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-4 w-4 text-orange-400" /> {Math.round(item.kcal ?? 0)} kcal
            </span>
            <span>{Math.round(item.protein ?? 0)}g protein</span>
            {item.portion !== 1 && <span>{item.portion}× serving</span>}
            {item.recipeMinutes && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" /> {item.recipeMinutes} min
              </span>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {logged ? (
              <span className="inline-flex h-10 items-center gap-2 rounded-full bg-emerald-500/15 px-4 text-sm font-semibold text-emerald-300">
                <Check className="h-4 w-4" /> Logged
              </span>
            ) : (
              <form action={logPlannedMealAction}>
                <input type="hidden" name="position" value={item.position} />
                <SubmitButton className="inline-flex h-10 items-center gap-2 rounded-full bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600">
                  <Check className="h-4 w-4" /> I ate this
                </SubmitButton>
              </form>
            )}
            <form action={swapMealAction}>
              <input type="hidden" name="position" value={item.position} />
              <input type="hidden" name="mode" value="cook" />
              <SubmitButton className={iconBtn}>
                <Shuffle className="h-4 w-4" /> Swap
              </SubmitButton>
            </form>
            {item.slot !== "breakfast" && item.slot !== "snack" && (
              <form action={swapMealAction}>
                <input type="hidden" name="position" value={item.position} />
                <input type="hidden" name="mode" value="eat_out" />
                <SubmitButton className={iconBtn}>
                  <Store className="h-4 w-4" /> Eat out
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </div>
    </article>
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
  const plannedKcal = items.reduce((s, i) => s + (i.kcal ?? i.targetKcal), 0);
  const firstName = user.name?.split(" ")[0];

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <div className="container mx-auto max-w-5xl px-4 pt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-400">{formatDay(today)}</p>
            <h1 className="mt-1 text-4xl font-bold tracking-tight">
              {firstName ? `Hey ${firstName}, here's today` : "Here's today"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="inline-flex h-10 items-center gap-2 rounded-full bg-orange-500/15 px-4 text-sm font-semibold text-orange-300">
                <Flame className="h-4 w-4" /> {streak}-day streak
              </span>
            )}
            <form action={regeneratePlanAction}>
              <SubmitButton className={iconBtn}>
                <RefreshCw className="h-4 w-4" /> New plan
              </SubmitButton>
            </form>
          </div>
        </div>

        {/* Summary */}
        <section className="mt-8 flex flex-col items-center gap-8 rounded-3xl border border-white/10 bg-zinc-900/60 p-6 sm:flex-row sm:p-8">
          <CalorieRing eaten={totals.kcal} target={profile.targetKcal} />
          <div className="w-full flex-1 space-y-4">
            <MacroBar label="Protein" value={totals.protein} target={profile.targetProtein} color="bg-orange-500" />
            <MacroBar label="Carbs" value={totals.carbs} target={profile.targetCarbs} color="bg-sky-500" />
            <MacroBar label="Fat" value={totals.fat} target={profile.targetFat} color="bg-amber-400" />
            <p className="text-xs text-zinc-500">
              Today&apos;s plan adds up to about {Math.round(plannedKcal).toLocaleString()} kcal.{" "}
              <Link href="/profile" className="underline hover:text-zinc-300">
                Change goals
              </Link>
            </p>
          </div>
        </section>

        {/* Plan */}
        <section className="mt-10 space-y-4">
          <h2 className="text-2xl font-bold">Your plan</h2>
          {items.map((item) => (
            <PlanCard
              key={item.position}
              item={item}
              logged={loggedKey.has(`${item.slot}:${item.recipeId}`)}
              hasLocation={profile.lat !== null}
            />
          ))}
        </section>

        {/* Log */}
        <section className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">What you ate</h2>
            <Link
              href="/log"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"
            >
              <Plus className="h-4 w-4" /> Log something else
            </Link>
          </div>
          {logs.length === 0 ? (
            <p className="mt-4 rounded-3xl border border-dashed border-white/10 p-8 text-center text-zinc-400">
              Nothing logged yet. Tap <b className="text-zinc-200">I ate this</b> on a planned meal,
              or log anything else you eat.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-white/5 rounded-3xl border border-white/10 bg-zinc-900/60">
              {logs.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{l.name}</div>
                    <div className="text-xs text-zinc-500">
                      {SLOT_LABEL[l.slot]} · {Math.round(l.kcal)} kcal · {Math.round(l.protein)}g protein
                      {l.portion !== 1 && ` · ${l.portion}×`}
                      {l.rating && ` · ${"★".repeat(l.rating)}`}
                    </div>
                  </div>
                  <form action={deleteLogAction}>
                    <input type="hidden" name="id" value={l.id} />
                    <SubmitButton
                      title="Remove"
                      className="rounded-full p-2 text-zinc-500 hover:bg-white/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
