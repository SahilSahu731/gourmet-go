export default function CalorieRing({ eaten, target }: { eaten: number; target: number }) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, eaten / Math.max(target, 1));
  const over = eaten > target;
  const left = Math.round(target - eaten);
  return (
    <div className="relative h-44 w-44 shrink-0">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={over ? "#ef4444" : "#f97316"}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-black text-white">{Math.abs(left).toLocaleString()}</span>
        <span className="text-xs text-zinc-400">{over ? "kcal over" : "kcal left"}</span>
        <span className="mt-1 text-[11px] text-zinc-500">
          {Math.round(eaten).toLocaleString()} / {target.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
