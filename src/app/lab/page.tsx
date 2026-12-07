import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import NutritionLab from "@/components/kitchen/NutritionLab";
import { LAB_PRESETS } from "@/lib/kitchen/lab-presets";
import { page } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Nutrition Lab: calories and macros for any recipe · GourmetGo",
  description:
    "Paste any ingredient list and get calories, protein, carbs, fat and fibre per serving, matched line by line to USDA FoodData Central.",
};

export default async function LabPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const text = sp.r?.slice(0, 4000) || LAB_PRESETS[1].text;
  const servings = Math.min(20, Math.max(1, Number(sp.s) || (sp.r ? 1 : LAB_PRESETS[1].servings)));

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className={`${page.wide} pb-10 pt-10 sm:pt-16`}>
        <p className="rise inline-flex items-center gap-2 type-eyebrow text-tint">
          <FlaskConical className="size-4" /> Nutrition Lab
        </p>
        <h1 className="rise mt-3 max-w-3xl type-display text-balance" style={{ animationDelay: "60ms" }}>
          Any recipe. <span className="text-gradient-brand">Real numbers.</span>
        </h1>
        <p className="rise mt-4 max-w-[56ch] type-callout text-muted-foreground" style={{ animationDelay: "120ms" }}>
          Paste an ingredient list from anywhere. The same engine behind our 800+ recipes reads every line, converts cups,
          spoons and cans to grams, and matches each one to USDA data. Runs in your browser, nothing is uploaded.
        </p>
      </section>
      <div className={`${page.wide} pb-24`}>
        <NutritionLab initialText={text} initialServings={servings} />
      </div>
      <SiteFooter />
    </main>
  );
}
