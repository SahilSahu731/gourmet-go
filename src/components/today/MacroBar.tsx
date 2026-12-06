export default function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const pct = Math.min(100, (value / Math.max(target, 1)) * 100);
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-medium text-zinc-300">{label}</span>
        <span className="text-zinc-400">
          <b className="text-white">{Math.round(value)}</b> / {target} g
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
