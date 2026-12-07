import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import table from "@/data/ingredients.json";
import { link, page } from "@/lib/ui";

export const metadata: Metadata = {
  title: "How the numbers work · GourmetGo",
  description: "How GourmetGo turns free-text recipes into calories and macros with USDA data, and how far to trust each number.",
};

const STEPS = [
  {
    n: "01",
    title: "Read the measure",
    body: "A parser turns recipe text into a quantity and unit: “1 1/2 cups (360 ml)”, “3 400g cans”, “juice of 2”, “a pinch”. Ranges are averaged and explicit weights in brackets win.",
    example: ["1 1/2 cups (360 ml)", "→ 360 ml"],
  },
  {
    n: "02",
    title: "Find the food",
    body: `The name is normalised (“2 Chopped Red Onions” → red onion) and matched against ${Object.keys(table.foods).length} hand-picked USDA foods and ${Object.keys(table.aliases).length} aliases, dropping descriptors word by word until something fits.`,
    example: ["Raw King Prawns", "→ prawn · USDA #175179"],
  },
  {
    n: "03",
    title: "Convert to grams",
    body: "USDA portion data turns cups, spoons and “1 medium onion” into grams for that specific food, so a cup of flour and a cup of honey weigh what they really do.",
    example: ["2 tbsp butter", "→ 28.4 g"],
  },
  {
    n: "04",
    title: "Add it up, honestly",
    body: "Nutrients per 100 g are scaled and summed. Deep-frying oil counts as ~15% absorbed. Every recipe keeps a coverage score, and anything under 80% is shown with ≈.",
    example: ["coverage 0.92", "→ shown exactly"],
  },
];

export default function AboutDataPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <section className={`${page.regular} pb-12 pt-10 sm:pt-16`}>
        <p className="rise inline-flex items-center gap-2 type-eyebrow text-tint">
          <Search className="size-4" /> Under the hood
        </p>
        <h1 className="rise mt-3 max-w-3xl type-display text-balance" style={{ animationDelay: "60ms" }}>
          How the <span className="text-gradient-brand">numbers</span> work.
        </h1>
        <p className="rise mt-4 max-w-[58ch] type-callout text-muted-foreground" style={{ animationDelay: "120ms" }}>
          Recipe sites usually guess. GourmetGo computes nutrition from each ingredient line with the same engine you can try in
          the <Link href="/lab" className={link}>Nutrition Lab</Link>.
        </p>
      </section>

      <section className={`${page.regular} grid gap-3 pb-16 sm:grid-cols-2`}>
        {STEPS.map((s) => (
          <article key={s.n} className="surface rounded-[26px] p-6">
            <p className="font-display text-[40px] font-bold leading-none tracking-[-0.05em] text-outline">{s.n}</p>
            <h2 className="mt-4 type-title3">{s.title}</h2>
            <p className="mt-2 type-subhead text-muted-foreground">{s.body}</p>
            <p className="mt-4 rounded-[14px] bg-black/60 px-4 py-3 font-mono text-[13px] ring-1 ring-inset ring-white/[0.06]">
              <span className="text-foreground/80">{s.example[0]}</span> <span className="text-tint">{s.example[1]}</span>
            </p>
          </article>
        ))}
      </section>

      <section className={`${page.regular} space-y-4 pb-24 type-body text-foreground/85`}>
        <h2 className="type-title2">Targets and planning</h2>
        <p>
          Daily calories use the Mifflin-St Jeor equation times an activity factor, then a goal adjustment with safety floors.
          Protein is set per kilogram of body weight for your goal. The planner splits the day across meals and picks recipes
          whose scaled portions land closest to each meal&apos;s calories and protein, avoiding repeats from the last week and
          favouring dishes you rated highly.
        </p>
        <h2 className="type-title2 pt-4">The small print</h2>
        <p className="text-muted-foreground">
          Recipes come from TheMealDB. Nutrition comes from USDA FoodData Central (SR Legacy). Ingredients vary, and so do
          portions, so treat every number as a good estimate rather than a lab result. Not medical advice.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
