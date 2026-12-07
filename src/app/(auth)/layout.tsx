import Image from "next/image";
import Link from "next/link";
import { ChefHat, ShieldCheck, Sparkles } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/Logo";
import { searchRecipes } from "@/lib/recipes";

const COLUMNS = 6;

/** Photos for the background wall. The page still renders (on a plain backdrop) if the DB is down. */
async function foodPhotos(): Promise<string[]> {
  try {
    const { rows } = await searchRecipes({ perPage: 36 });
    return rows.map((r) => r.image).filter((src): src is string => Boolean(src));
  } catch {
    return [];
  }
}

/** Slowly drifting wall of real dishes from the recipe library. */
function FoodWall({ photos }: { photos: string[] }) {
  if (photos.length < COLUMNS) return null;
  const columns = Array.from({ length: COLUMNS }, (_, c) => photos.filter((_, i) => i % COLUMNS === c));
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-1/2 flex w-[150vw] min-w-[1100px] -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] gap-4 opacity-75">
        {columns.map((col, c) => (
          <div key={c} className={`flex-1 ${c >= 3 ? "max-md:hidden" : ""}`}>
            <div
              className={`flex flex-col gap-4 ${c % 2 ? "marquee-y-reverse" : "marquee-y"}`}
              style={{ ["--marquee-duration" as string]: `${70 + c * 9}s` }}
            >
              {[...col, ...col].map((src, i) => (
                <div key={i} className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-[#111]">
                  <Image src={src} alt="" fill sizes="260px" className="object-cover" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const photos = await foodPhotos();

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-14">
      {/* Background: food wall, then shading so the form stays readable */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <FoodWall photos={photos} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_44%_62%_at_50%_50%,rgb(0_0_0/0.82)_0%,rgb(0_0_0/0.55)_55%,rgb(0_0_0/0.15)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent" />
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7a1a]/20 blur-[120px]" />
        <div className="grain absolute inset-0" />
      </div>

      <Link href="/" aria-label="GourmetGo home" className="rise group mb-8 flex items-center gap-2.5 rounded-2xl">
        <LogoMark size={40} id="auth-mark" />
        <Wordmark className="text-[24px]" />
      </Link>

      <div
        className="rise w-full max-w-[440px] rounded-[30px] border border-white/12 bg-black/60 p-7 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95),0_0_0_1px_rgb(255_255_255/0.03),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-2xl sm:p-9"
        style={{ animationDelay: "90ms" }}
      >
        {children}
      </div>

      <ul
        className="rise mt-8 flex flex-wrap items-center justify-center gap-2"
        style={{ animationDelay: "180ms" }}
      >
        {[
          { Icon: ChefHat, label: "800+ recipes" },
          { Icon: ShieldCheck, label: "USDA nutrition" },
          { Icon: Sparkles, label: "Cook from your fridge" },
        ].map(({ Icon, label }) => (
          <li
            key={label}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3.5 py-1.5 type-footnote text-foreground/85 backdrop-blur-md"
          >
            <Icon className="size-3.5 text-tint" aria-hidden /> {label}
          </li>
        ))}
      </ul>
    </main>
  );
}
