import Link from "next/link";

/**
 * App mark (same artwork as src/app/icon.svg, no background): an open saffron ring (your day's
 * plan closing) with a leaf breaking out of it (fresh food).
 */
export function LogoMark({ size = 28, id = "gg" }: { size?: number; id?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={`${id}-g`} x1="6" y1="8" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="0.5" stopColor="#ffa62b" />
          <stop offset="1" stopColor="#ff5e14" />
        </linearGradient>
        <mask id={`${id}-v`}>
          <rect width="64" height="64" fill="#fff" />
          <path d="M41.5 21.5 52.5 11" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
        </mask>
      </defs>
      <circle
        cx="29"
        cy="37"
        r="19"
        fill="none"
        stroke={`url(#${id}-g)`}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray="89 119.4"
        transform="rotate(22 29 37)"
      />
      <path
        d="M37.5 25.5C37 13.5 45.5 5.5 59 5.5 59.5 18.5 51 26.5 37.5 25.5Z"
        fill={`url(#${id}-g)`}
        mask={`url(#${id}-v)`}
        className="origin-[38px_25px] transition-transform duration-500 ease-out group-hover:rotate-[-14deg]"
      />
      <circle cx="29" cy="37" r="5.5" fill={`url(#${id}-g)`} />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-[20px] font-bold tracking-[-0.04em] text-foreground ${className}`}>
      Gourmet<span className="text-gradient-brand">Go</span>
    </span>
  );
}

export default function Logo({ size = 28, href = "/" }: { size?: number; href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 rounded-lg"
      aria-label="GourmetGo home"
    >
      <LogoMark size={size} id="nav-mark" />
      <Wordmark />
    </Link>
  );
}
