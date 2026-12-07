import Navbar from "@/components/Navbar";
import PageHero from "@/components/food/PageHero";
import { getFoodPhotos } from "@/lib/photos";
import LogForm, { type CustomPrefill } from "@/components/log/LogForm";
import { requireProfile } from "@/lib/session";
import { getRecipe } from "@/lib/recipes";
import type { Slot } from "@/db/schema";
import { page } from "@/lib/ui";

export const metadata = { title: "Log a meal · GourmetGo" };

const SLOTS = new Set(["breakfast", "lunch", "dinner", "snack"]);
const num = (v: string | undefined) => (v && Number.isFinite(Number(v)) && Number(v) >= 0 ? String(Math.round(Number(v))) : "");

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => !!e[1]));
  await requireProfile(`/log${qs.size ? `?${qs}` : ""}`);

  const recipeId = Number(sp.recipe);
  const recipe = Number.isInteger(recipeId) && recipeId > 0 ? await getRecipe(recipeId) : null;
  const photos = await getFoodPhotos(10, 3);
  // Prefilled from the Nutrition Lab: /log?name=…&kcal=…&protein=…
  const custom: CustomPrefill | null =
    !recipe && sp.kcal && num(sp.kcal)
      ? { name: (sp.name ?? "").slice(0, 80), kcal: num(sp.kcal), protein: num(sp.protein), carbs: num(sp.carbs), fat: num(sp.fat) }
      : null;

  return (
    <main className="min-h-screen pb-24">
      <Navbar backdrop={false} />
      <PageHero
        photos={photos}
        width="regular"
        eyebrow="Food diary"
        title="What did you"
        accent="eat?"
        sub="Something you cooked, a single food weighed in grams, or anything else. Log it to close your rings."
      />
      <div className={page.regular}>
        <div className="max-w-[720px]">
          <LogForm
            initialMode={custom ? "custom" : "recipe"}
            initialRecipe={
              recipe
                ? { id: recipe.id, name: recipe.name, image: recipe.image, kcal: recipe.kcal, protein: recipe.protein, carbs: recipe.carbs, fat: recipe.fat }
                : null
            }
            initialCustom={custom}
            initialSlot={sp.slot && SLOTS.has(sp.slot) ? (sp.slot as Slot) : null}
          />
        </div>
      </div>
    </main>
  );
}
