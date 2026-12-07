"use client";

import { useState } from "react";
import { Check } from "lucide-react";

/** Method steps as cards; tap to mark a step done and move the highlight to the next one. */
export default function CookSteps({ steps }: { steps: string[] }) {
  const [doneUpTo, setDoneUpTo] = useState(-1);
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => {
        const done = i <= doneUpTo;
        const current = i === doneUpTo + 1;
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => setDoneUpTo(done ? i - 1 : i)}
              aria-pressed={done}
              className={`group grid w-full grid-cols-[auto_1fr] gap-4 rounded-[22px] border p-4 text-left transition-all duration-300 sm:gap-5 sm:p-5 ${
                current
                  ? "border-tint/40 bg-[linear-gradient(135deg,rgb(255_140_40/0.10),transparent_60%)] shadow-[0_20px_50px_-30px_rgb(255_140_40/0.6)]"
                  : done
                    ? "border-white/[0.05] bg-transparent"
                    : "border-white/[0.07] bg-[#0c0c0d] hover:border-white/15"
              }`}
            >
              <span
                className={`flex size-10 items-center justify-center rounded-xl font-display text-lg font-bold tabular-nums transition-all duration-300 ${
                  done
                    ? "bg-brand text-primary-foreground"
                    : current
                      ? "bg-tint/15 text-tint ring-1 ring-inset ring-tint/40"
                      : "bg-white/[0.05] text-muted-foreground"
                }`}
              >
                {done ? <Check className="size-5" strokeWidth={3} /> : i + 1}
              </span>
              <p
                className={`self-center type-body transition-colors ${
                  done ? "text-muted-foreground line-through decoration-white/20" : "text-foreground/90"
                }`}
              >
                {step}
              </p>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
