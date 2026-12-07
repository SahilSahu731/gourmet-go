/**
 * GourmetGo's own icon set for the landing page: duotone line glyphs with a saffron gradient
 * stroke and a soft fill. Drawn on a 40×40 grid. Server-safe (no hooks): pass a unique `id`
 * when the same glyph appears twice on a page.
 */

type GlyphProps = { size?: number; className?: string; id?: string };

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-s`} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ffd27a" />
        <stop offset="0.55" stopColor="#ffa62b" />
        <stop offset="1" stopColor="#ff5e14" />
      </linearGradient>
      <linearGradient id={`${id}-f`} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ffb547" stopOpacity="0.32" />
        <stop offset="1" stopColor="#ff5e14" stopOpacity="0.06" />
      </linearGradient>
    </defs>
  );
}

function Svg({ size = 40, className, id, children }: GlyphProps & { id: string; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden className={className}>
      <Defs id={id} />
      <g stroke={`url(#${id}-s)`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

/** A plate whose rim is a progress ring closing, with a fork. Daily plan. */
export function PlateGlyph({ id = "g-plate", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <circle cx="21" cy="21" r="10" fill={`url(#${id}-f)`} />
      <path d="M21 6.5a14.5 14.5 0 1 1-12.6 7.3" />
      <circle cx="21" cy="21" r="5.5" strokeOpacity="0.55" />
      <path d="M6 5v6.5M8.5 5v6.5M3.5 5v6.5M6 11.5V18" />
      <circle cx="21" cy="6.5" r="1.6" fill="#ffd27a" stroke="none" />
    </Svg>
  );
}

/** Seven day-columns rising to a check. Week planner. */
export function WeekGlyph({ id = "g-week", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <rect x="4" y="7" width="32" height="27" rx="7" fill={`url(#${id}-f)`} />
      <path d="M4 14h32M12 4.5v5M28 4.5v5" />
      <path d="M10 29v-5M15 29v-8M20 29v-6M25 29v-9" strokeOpacity="0.7" />
      <path d="m28.5 24 2.5 2.5 4-5" />
    </Svg>
  );
}

/** A fridge, door ajar, with a spark of light. Fridge Raid. */
export function FridgeGlyph({ id = "g-fridge", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <rect x="8" y="4" width="18" height="32" rx="4.5" fill={`url(#${id}-f)`} />
      <path d="M8 15h18M12 8.5v3M12 19.5v5" />
      <path d="M26 15.5 33.5 13v19L26 35.5" strokeOpacity="0.6" />
      <path d="M33 4.5v4M31 6.5h4" />
    </Svg>
  );
}

/** A flask with a measured liquid line and rising bubbles. Nutrition Lab. */
export function FlaskGlyph({ id = "g-flask", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <path d="M15 4.5h10M16.5 4.5v9.5L7.5 31a3.5 3.5 0 0 0 3.1 5h18.8a3.5 3.5 0 0 0 3.1-5l-9-17V4.5" />
      <path d="M11.2 24h17.6l3.5 7.2a3 3 0 0 1-2.7 4.3H10.4a3 3 0 0 1-2.7-4.3z" fill={`url(#${id}-f)`} stroke="none" />
      <path d="M11.5 24h17" strokeOpacity="0.7" />
      <circle cx="18" cy="29.5" r="1.4" />
      <circle cx="23.5" cy="27.5" r="0.9" />
      <path d="M28 10.5h3M28 14.5h2" strokeOpacity="0.55" />
    </Svg>
  );
}

/** Heatmap squares with a trend line breaking out. Progress. */
export function PulseGlyph({ id = "g-pulse", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <rect x="4" y="22" width="6" height="6" rx="1.8" strokeOpacity="0.5" />
      <rect x="12" y="22" width="6" height="6" rx="1.8" fill={`url(#${id}-f)`} />
      <rect x="4" y="30" width="6" height="6" rx="1.8" fill={`url(#${id}-f)`} />
      <rect x="12" y="30" width="6" height="6" rx="1.8" fill="#ffa62b" fillOpacity="0.55" />
      <rect x="20" y="30" width="6" height="6" rx="1.8" fill="#ffa62b" />
      <path d="M6 15.5 14 9l6 5 13-10.5" />
      <path d="M27.5 3.5H33V9" />
    </Svg>
  );
}

/** Concentric target with a dart. Goal setting. */
export function TargetGlyph({ id = "g-target", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <circle cx="18" cy="22" r="14" fill={`url(#${id}-f)`} />
      <circle cx="18" cy="22" r="8.5" strokeOpacity="0.65" />
      <circle cx="18" cy="22" r="2.5" fill="#ffa62b" stroke="none" />
      <path d="m18 22 15-15M28 4.5 33 7l2.5 5" />
    </Svg>
  );
}

/** A pan with steam. Cooking. */
export function PanGlyph({ id = "g-pan", ...p }: GlyphProps) {
  return (
    <Svg id={id} {...p}>
      <path d="M4 21h25v2a10 10 0 0 1-10 10h-5A10 10 0 0 1 4 23z" fill={`url(#${id}-f)`} />
      <path d="M29 22.5h7.5" />
      <path d="M11 15c-1.5-2 1.5-3.5 0-6M17 15c-1.5-2 1.5-3.5 0-6M23 15c-1.5-2 1.5-3.5 0-6" strokeOpacity="0.7" />
    </Svg>
  );
}

/** Four-point spark: the "magic" action. */
export function SparkGlyph({ size = 20, className }: GlyphProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 1.5c.6 5.3 3.2 7.9 8.5 8.5-5.3.6-7.9 3.2-8.5 8.5-.6-5.3-3.2-7.9-8.5-8.5 5.3-.6 7.9-3.2 8.5-8.5Z" fill="currentColor" />
      <path d="M19.5 15.5c.25 2 1 2.75 3 3-2 .25-2.75 1-3 3-.25-2-1-2.75-3-3 2-.25 2.75-1 3-3Z" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

/** Arrow with a long, soft tail: slides on hover via the parent `group`. */
export function TrailArrow({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size * 1.6} height={size} viewBox="0 0 29 18" fill="none" aria-hidden className={`transition-transform duration-300 ease-out group-hover:translate-x-1 ${className}`}>
      <path d="M1 9h25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 3 30" />
      <path d="M20 3l6.5 6L20 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Small check in a soft circle, for trust lists. */
export function TickGlyph({ className = "" }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden className={className}>
      <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.14" />
      <path d="m6 10.3 2.6 2.5L14 7.4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Rounded, glowing frame that seats a glyph. */
export function GlyphTile({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`relative inline-flex size-14 shrink-0 items-center justify-center rounded-[18px] bg-[linear-gradient(160deg,rgb(255_170_70/0.16),rgb(255_94_20/0.03))] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_14px_40px_-18px_rgb(255_122_26/0.8)] ring-1 ring-inset ring-tint/20 transition-transform duration-500 ease-out group-hover:-rotate-6 group-hover:scale-105 ${className}`}
    >
      {children}
    </span>
  );
}
