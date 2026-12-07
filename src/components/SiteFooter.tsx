import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/Logo";
import { page } from "@/lib/ui";

const COLS = [
  {
    title: "Plan",
    links: [
      ["Today", "/today"],
      ["Week planner", "/week"],
      ["Progress", "/progress"],
      ["Log a meal", "/log"],
    ],
  },
  {
    title: "Cook",
    links: [
      ["Recipes", "/recipes"],
      ["Fridge Raid", "/fridge"],
      ["Nutrition Lab", "/lab"],
    ],
  },
  {
    title: "About",
    links: [
      ["How the numbers work", "/about-data"],
      ["Set your goals", "/onboarding"],
    ],
  },
] as const;

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#040404]">
      <div className={`${page.wide} grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]`}>
        <div>
          <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="GourmetGo home">
            <LogoMark size={28} id="footer-mark" />
            <Wordmark />
          </Link>
          <p className="mt-4 max-w-[34ch] type-subhead text-muted-foreground">
            A meal plan built around your goal, recipes with real nutrition, and tools that turn what&apos;s in your kitchen into dinner.
          </p>
        </div>
        {COLS.map((col) => (
          <div key={col.title}>
            <p className="type-eyebrow text-muted-foreground">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="type-subhead text-foreground/80 transition-colors hover:text-tint">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className={`${page.wide} flex flex-col gap-2 border-t border-white/[0.06] py-6 type-footnote text-muted-foreground sm:flex-row sm:justify-between`}>
        <p>Recipes: TheMealDB · Nutrition: USDA FoodData Central (SR Legacy).</p>
        <p>Estimates, not medical advice.</p>
      </div>
    </footer>
  );
}
