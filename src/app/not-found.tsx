import Link from "next/link";
import { ArrowRight } from "lucide-react";
import EmptyPlate from "@/components/food/EmptyPlate";
import { btn } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="aurora left-1/2 top-1/3 h-[420px] w-[520px] -translate-x-1/2 bg-[#ff7a1a]/35" />
        <div className="absolute inset-0 bg-dots opacity-70" />
        <div className="grain absolute inset-0" />
      </div>
      <div className="rise flex items-center gap-1 sm:gap-3" aria-hidden>
        <span className="text-gradient-brand font-display text-[clamp(6rem,20vw,12rem)] font-bold leading-none tracking-[-0.06em]">4</span>
        <EmptyPlate size={200} className="float max-sm:w-[130px]" />
        <span className="text-gradient-brand font-display text-[clamp(6rem,20vw,12rem)] font-bold leading-none tracking-[-0.06em]">4</span>
      </div>
      <h1 className="rise mt-8 type-display" style={{ animationDelay: "80ms" }}>
        Someone ate this page.
      </h1>
      <p className="rise mt-4 max-w-sm type-callout text-muted-foreground" style={{ animationDelay: "140ms" }}>
        Only crumbs left. It may have moved, or the recipe or place no longer exists.
      </p>
      <div className="rise mt-9 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "200ms" }}>
        <Link href="/recipes" className={`${btn("primary", "lg")} group`}>
          Find something tasty <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/" className={btn("secondary", "lg")}>
          Go home
        </Link>
      </div>
    </main>
  );
}
