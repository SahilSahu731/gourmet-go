import Image from "next/image";
import { page } from "@/lib/ui";

/**
 * Page header for app screens: a slow drifting row of real dish photos behind the title, shaded
 * so the text stays readable. Pull it under the sticky navbar (use <Navbar backdrop={false} />).
 */
export default function PageHero({
  photos,
  eyebrow,
  title,
  accent,
  sub,
  children,
  width = "wide",
}: {
  photos: string[];
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  accent?: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  width?: keyof typeof page;
}) {
  return (
    <section className="relative isolate -mt-(--nav-h) overflow-hidden pb-10 pt-[calc(var(--nav-h)+3rem)] sm:pb-14 sm:pt-[calc(var(--nav-h)+4.5rem)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {photos.length >= 4 && (
          <div className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_0%,#000_45%,transparent_100%)]">
            <div className="marquee flex w-max pt-6" style={{ ["--marquee-duration" as string]: "110s" }}>
              {[...photos, ...photos].map((src, i) => (
                <div key={i} className="pr-4">
                  <div
                    className="relative h-[250px] w-[200px] overflow-hidden rounded-[28px] sm:h-[330px] sm:w-[260px]"
                    style={{ transform: `translateY(${i % 2 ? 36 : -8}px) rotate(${i % 2 ? 2.5 : -2.5}deg)` }}
                  >
                    <Image src={src} alt="" fill sizes="260px" className="object-cover" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#000_0%,rgb(0_0_0/0.88)_32%,rgb(0_0_0/0.45)_70%,rgb(0_0_0/0.3)_100%)] max-sm:bg-black/70" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_80%_at_0%_0%,rgb(255_122_26/0.28),transparent_70%)]" />
        <div className="grain absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-black" />
      </div>
      <div className={page[width]}>
        <div className="max-w-2xl">
          {eyebrow && <div className="rise type-eyebrow text-tint">{eyebrow}</div>}
          <h1 className="rise mt-3 type-display text-balance" style={{ animationDelay: "60ms" }}>
            {title} {accent && <span className="text-gradient-brand">{accent}</span>}
          </h1>
          {sub && (
            <p className="rise mt-4 max-w-[52ch] type-callout text-foreground/75" style={{ animationDelay: "120ms" }}>
              {sub}
            </p>
          )}
        </div>
        {children && (
          <div className="rise mt-7" style={{ animationDelay: "180ms" }}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
