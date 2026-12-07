/**
 * The signature element: two concentric rings, calories outside and protein inside, the two
 * numbers every plan is built around. Draws in once; still under reduced motion.
 */

function Ring({
  r,
  stroke,
  pct,
  color,
  track,
  delay = 0,
}: {
  r: number;
  stroke: number;
  pct: number;
  color: string;
  track: string;
  delay?: number;
}) {
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(1, pct)));
  return (
    <>
      <circle cx="100" cy="100" r={r} fill="none" stroke={track} strokeWidth={stroke} />
      {pct > 0.002 && (
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          className="ring-progress"
          style={
            {
              strokeDashoffset: offset,
              "--ring-c": c,
              animationDelay: `${delay}ms`,
            } as React.CSSProperties
          }
        />
      )}
    </>
  );
}

export default function DayRings({
  kcal,
  kcalTarget,
  protein,
  proteinTarget,
  size = 200,
  id = "rings",
  center = true,
}: {
  kcal: number;
  kcalTarget: number;
  protein: number;
  proteinTarget: number;
  size?: number;
  /** Unique per page, for the gradient id. */
  id?: string;
  center?: boolean;
}) {
  const left = Math.round(kcalTarget - kcal);
  const over = left < 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`${Math.round(kcal)} of ${kcalTarget} kcal and ${Math.round(protein)} of ${proteinTarget} g protein`}
      >
        <defs>
          <linearGradient id={`${id}-energy`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="var(--energy)" />
            <stop offset="1" stopColor="var(--energy-end)" />
          </linearGradient>
        </defs>
        <Ring
          r={84}
          stroke={20}
          pct={kcal / Math.max(kcalTarget, 1)}
          color={over ? "var(--destructive)" : `url(#${id}-energy)`}
          track="color-mix(in srgb, var(--energy) 16%, transparent)"
        />
        <Ring
          r={60}
          stroke={20}
          pct={protein / Math.max(proteinTarget, 1)}
          color="var(--protein)"
          track="color-mix(in srgb, var(--protein) 16%, transparent)"
          delay={120}
        />
      </svg>
      {center && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-display font-semibold tabular-nums tracking-[-0.03em] text-foreground"
            style={{ fontSize: size * 0.15, lineHeight: 1 }}
          >
            {Math.abs(left).toLocaleString()}
          </span>
          <span className="mt-1 type-caption font-medium text-muted-foreground">
            {over ? "kcal over" : "kcal left"}
          </span>
        </div>
      )}
    </div>
  );
}
