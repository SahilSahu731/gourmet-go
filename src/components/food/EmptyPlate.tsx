/** Top-down empty plate with cutlery and a few crumbs (404 / empty states). */
export default function EmptyPlate({ size = 220, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" aria-hidden className={className}>
      <defs>
        <radialGradient id="plate-face" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#262626" />
          <stop offset="1" stopColor="#121212" />
        </radialGradient>
        <linearGradient id="plate-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9e9e9" />
          <stop offset="1" stopColor="#8a8a8a" />
        </linearGradient>
        <linearGradient id="plate-crumb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="1" stopColor="#ff6a14" />
        </linearGradient>
      </defs>
      {/* fork */}
      <g transform="translate(18 40)">
        <rect x="8" y="58" width="8" height="104" rx="4" fill="url(#plate-steel)" />
        <path d="M2 0v44a10 10 0 0 0 20 0V0" fill="none" stroke="url(#plate-steel)" strokeWidth="4" strokeLinecap="round" />
        <path d="M12 0v40" stroke="url(#plate-steel)" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* knife */}
      <g transform="translate(204 40)">
        <path d="M6 0c10 10 12 38 4 62H2V8C2 3 3 1 6 0Z" fill="url(#plate-steel)" />
        <rect x="1" y="62" width="9" height="100" rx="4.5" fill="url(#plate-steel)" />
      </g>
      {/* plate */}
      <circle cx="120" cy="120" r="84" fill="#0b0b0b" stroke="rgb(255 255 255 / 0.12)" strokeWidth="1.5" />
      <circle cx="120" cy="120" r="76" fill="url(#plate-face)" />
      <circle cx="120" cy="120" r="56" fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="1.5" />
      <path d="M72 88a58 58 0 0 1 40-26" stroke="rgb(255 255 255 / 0.18)" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* crumbs */}
      <g fill="url(#plate-crumb)">
        <circle cx="138" cy="140" r="3.2" />
        <circle cx="146" cy="132" r="2" />
        <circle cx="104" cy="150" r="2.4" />
        <circle cx="130" cy="98" r="1.8" />
        <circle cx="96" cy="118" r="1.5" />
      </g>
    </svg>
  );
}
