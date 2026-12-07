"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import EmptyPlate from "@/components/food/EmptyPlate";
import { btn } from "@/lib/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="aurora left-1/2 top-1/3 h-[380px] w-[480px] -translate-x-1/2 bg-[#ff7a1a]/30" />
        <div className="absolute inset-0 bg-dots opacity-70" />
      </div>
      <EmptyPlate size={170} className="float" />
      <h1 className="mt-6 type-title1">Something burned in the kitchen</h1>
      <p className="mt-3 max-w-sm type-callout text-muted-foreground">
        Something went wrong on our side. Try again, and if it keeps happening, come back in a few
        minutes.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={() => reset()} className={btn("primary", "lg")}>
          <RotateCcw /> Try again
        </button>
        <Link href="/" className={btn("secondary", "lg")}>
          Go home
        </Link>
      </div>
    </main>
  );
}
