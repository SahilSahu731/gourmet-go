import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = SITE.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social share card: dark, saffron glow, the brand ring, and the three big numbers. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          position: "relative",
          backgroundColor: "#000",
          color: "#f5f5f3",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ position: "absolute", left: -380, top: -420, width: 1000, height: 1000, display: "flex", backgroundImage: "radial-gradient(circle, rgba(255,122,26,0.5) 0%, rgba(0,0,0,0) 65%)" }} />
        <div style={{ position: "absolute", right: -420, bottom: -520, width: 1000, height: 1000, display: "flex", backgroundImage: "radial-gradient(circle, rgba(229,72,77,0.35) 0%, rgba(0,0,0,0) 65%)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <defs>
              <linearGradient id="g" x1="6" y1="8" x2="56" y2="60" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ffd27a" />
                <stop offset="0.5" stopColor="#ffa62b" />
                <stop offset="1" stopColor="#ff5e14" />
              </linearGradient>
            </defs>
            <circle cx="29" cy="37" r="19" fill="none" stroke="url(#g)" strokeWidth="9" strokeLinecap="round" strokeDasharray="89 119.4" transform="rotate(22 29 37)" />
            <path d="M37.5 25.5C37 13.5 45.5 5.5 59 5.5 59.5 18.5 51 26.5 37.5 25.5Z" fill="url(#g)" />
            <circle cx="29" cy="37" r="5.5" fill="url(#g)" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>GourmetGo</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 1, color: "#6f6f6f" }}>Your plate,</span>
          <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 1.05 }}>planned for</span>
          <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 1.05, color: "#ffa62b" }}>your goal.</span>
        </div>
        <div style={{ display: "flex", gap: 40, fontSize: 28, color: "#bdbdbd" }}>
          <span>800+ recipes</span>
          <span>·</span>
          <span>USDA nutrition</span>
          <span>·</span>
          <span>Fridge Raid</span>
          <span>·</span>
          <span>Week planner</span>
        </div>
      </div>
    ),
    size,
  );
}
