import { Store } from "lucide-react";

/** Backdrop for "eating out" plan slots: a warm glow with a plate and a calorie budget ring. */
export default function EatOutArt({ kcal, className = "", align = "center" }: { kcal?: number; className?: string; align?: "center" | "top" }) {
  return (
    <div
      aria-hidden
      className={`absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_30%_20%,rgb(255_140_40/0.32),transparent_60%),radial-gradient(circle_at_80%_90%,rgb(229_72_77/0.25),transparent_55%),#0b0b0c] ${className}`}
    >
      <div className="absolute inset-0 bg-dots opacity-50" />
      <div className={`absolute inset-0 flex justify-center ${align === "top" ? "items-start pt-[14%]" : "items-center"}`}>
        <div className="float relative flex size-28 items-center justify-center rounded-full border border-white/10 bg-black/40 shadow-[0_30px_60px_-20px_rgb(255_122_26/0.6)] backdrop-blur sm:size-32">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="5" />
            <circle cx="50" cy="50" r="44" fill="none" stroke="url(#eatout-g)" strokeWidth="5" strokeLinecap="round" strokeDasharray="200 277" />
            <defs>
              <linearGradient id="eatout-g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffc35a" />
                <stop offset="1" stopColor="#ff7a1a" />
              </linearGradient>
            </defs>
          </svg>
          <span className="flex flex-col items-center">
            <Store className="size-6 text-tint" />
            {kcal && <span className="mt-1 text-[13px] font-bold tabular-nums text-foreground">~{kcal}</span>}
          </span>
        </div>
      </div>
      <div className="grain absolute inset-0" />
    </div>
  );
}
