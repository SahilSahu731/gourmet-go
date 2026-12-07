"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Clock, Dices, Flame, Loader2, Search, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { chooseMealAction } from "@/app/plan/actions";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { SwapOption } from "@/lib/plan/service";
import { btn, fieldIcon } from "@/lib/ui";

interface Options {
  slot: string;
  targetKcal: number;
  targetProtein: number;
  options: SwapOption[];
}

/** Results per (date, position, query), shared across sheets and kept until the plan changes. */
const cache = new Map<string, Promise<Options>>();
const keyFor = (date: string, position: number, q: string) => `${date}|${position}|${q}`;
function load(date: string, position: number, q: string): Promise<Options> {
  const key = keyFor(date, position, q);
  let hit = cache.get(key);
  if (!hit) {
    hit = fetch(`/api/plan/swap?${new URLSearchParams({ date, position: String(position), ...(q ? { q } : {}) })}`).then((r) =>
      r.ok ? (r.json() as Promise<Options>) : Promise.reject(new Error(String(r.status))),
    );
    hit.catch(() => cache.delete(key));
    cache.set(key, hit);
  }
  return hit;
}

const SLOT = { breakfast: "breakfast", lunch: "lunch", dinner: "dinner", snack: "snack" } as Record<string, string>;

function Fit({ kcal, target }: { kcal: number; target: number }) {
  const off = (kcal - target) / target;
  const abs = Math.abs(off);
  if (abs <= 0.08)
    return <span className="rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-semibold text-success ring-1 ring-inset ring-success/25">Perfect fit</span>;
  if (abs <= 0.15)
    return <span className="rounded-full bg-tint/10 px-2 py-0.5 text-[11px] font-semibold text-tint ring-1 ring-inset ring-tint/25">Good fit</span>;
  return (
    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground ring-1 ring-inset ring-white/10">
      {off > 0 ? "+" : "−"}
      {Math.round(Math.abs(kcal - target))} kcal
    </span>
  );
}

/** Lets the user pick what replaces a planned meal: best fits, a search, or a surprise. */
export default function SwapSheet({
  date,
  position,
  current,
  className,
  children,
}: {
  date: string;
  position: number;
  current?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [data, setData] = useState<Options | null>(null);
  const [loading, setLoading] = useState(false);
  const [choosing, setChoosing] = useState<number | "random" | null>(null);
  const [, start] = useTransition();

  const query = q.trim().length >= 2 ? q.trim().toLowerCase() : "";
  useEffect(() => {
    if (!open) return;
    let live = true;
    const t = setTimeout(
      () => {
        setLoading(true);
        load(date, position, query)
          .then((d) => live && setData(d))
          .catch(() => live && toast.error("Couldn't load alternatives."))
          .finally(() => live && setLoading(false));
      },
      query ? 250 : 0,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [open, query, date, position]);

  /** Start fetching the best fits as soon as the user shows intent. */
  const prefetch = () => void load(date, position, "").catch(() => undefined);

  function choose(recipeId: number | null, name?: string) {
    setChoosing(recipeId ?? "random");
    start(async () => {
      const res = await chooseMealAction({ date, position, recipeId });
      setChoosing(null);
      if (!res.ok) {
        toast.error(res.error ?? "Couldn't swap that.");
        return;
      }
      toast.success(name ? `Swapped in ${name}` : "Swapped for a surprise pick");
      cache.clear();
      setOpen(false);
      setQ("");
      router.refresh();
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className={className} aria-label={current ? `Swap ${current}` : "Swap meal"} onPointerEnter={prefetch} onFocus={prefetch} onTouchStart={prefetch}>
        {children}
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col gap-0 border-l-0 bg-background p-0 sm:max-w-md">
        <SheetHeader className="px-5 pb-4 pt-6 pr-14">
          <SheetTitle className="type-title2">Swap {data ? SLOT[data.slot] : "meal"}</SheetTitle>
          <SheetDescription className="type-footnote">
            {data ? (
              <>
                Aiming for ~{data.targetKcal} kcal and {data.targetProtein} g protein. We scale whatever you pick to fit.
              </>
            ) : (
              "Pick what you'd rather eat."
            )}
          </SheetDescription>
          {current && <p className="mt-1 truncate type-footnote text-muted-foreground">Replacing: <span className="text-foreground">{current}</span></p>}
        </SheetHeader>

        <div className="flex gap-2 px-5 pb-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: omelette, curry, salad…" aria-label="Search recipes" className={fieldIcon} autoFocus />
          </div>
          <button type="button" onClick={() => choose(null)} disabled={choosing !== null} className={btn("secondary", "icon")} aria-label="Surprise me" title="Surprise me">
            {choosing === "random" ? <Loader2 className="animate-spin" /> : <Dices />}
          </button>
        </div>

        <p className="flex items-center justify-between px-5 pb-2 type-eyebrow text-muted-foreground">
          {query ? `Results for “${query}”` : "Best fits for this meal"}
          {loading && <Loader2 className="size-3.5 animate-spin" />}
        </p>
        <ul className="flex-1 space-y-2 overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {data?.options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                disabled={choosing !== null}
                onClick={() => choose(o.id, o.name)}
                className="group flex w-full items-center gap-3 rounded-[20px] border border-white/[0.07] bg-[#0c0c0d] p-2 pr-3 text-left transition-colors hover:border-tint/40 disabled:opacity-60"
              >
                <span className="relative size-16 shrink-0 overflow-hidden rounded-[14px] bg-white/[0.05]">
                  {o.image ? (
                    <Image src={o.image} alt="" fill sizes="64px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-muted-foreground">
                      <UtensilsCrossed className="size-5" />
                    </span>
                  )}
                  {choosing === o.id && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/60">
                      <Loader2 className="size-5 animate-spin text-tint" />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 type-callout font-semibold leading-snug group-hover:text-tint">{o.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 type-footnote tabular-nums text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="size-3 text-tint" /> {o.kcal}
                    </span>
                    <span className="text-protein">{o.protein} g P</span>
                    {o.minutes && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" /> {o.minutes}m
                      </span>
                    )}
                    {o.portion !== 1 && <span>{o.portion}×</span>}
                    {data && <Fit kcal={o.kcal} target={data.targetKcal} />}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {data && !loading && data.options.length === 0 && (
            <li className="rounded-[20px] border border-dashed border-white/15 p-6 text-center type-subhead text-muted-foreground">
              {query ? "Nothing matches that in your diet. Try another word." : "No alternatives found."}
            </li>
          )}
          {!data &&
            Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 rounded-[20px] border border-white/[0.05] p-2">
                <span className="size-16 animate-pulse rounded-[14px] bg-white/[0.05]" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3.5 w-3/4 animate-pulse rounded bg-white/[0.06]" />
                  <span className="block h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
                </span>
              </li>
            ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
