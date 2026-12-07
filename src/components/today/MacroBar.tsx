export default function MacroBar({
  label,
  value,
  target,
  color,
  unit = "g",
}: {
  label: string;
  value: number;
  target: number;
  /** CSS color, e.g. "var(--carbs)". */
  color: string;
  unit?: string;
}) {
  const pct = Math.min(100, (value / Math.max(target, 1)) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-2 type-subhead font-medium text-foreground">
          <span className="size-2.5 rounded-full" style={{ background: color }} aria-hidden />
          {label}
        </span>
        <span className="type-subhead tabular-nums text-muted-foreground">
          <span className="font-semibold text-foreground">{Math.round(value).toLocaleString()}</span>
          {" / "}
          {target.toLocaleString()} {unit}
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full"
        style={{ background: `color-mix(in srgb, ${color} 16%, transparent)` }}
      >
        <div className="bar-progress h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
