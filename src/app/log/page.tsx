import Navbar from "@/components/Navbar";
import LogForm from "@/components/log/LogForm";
import { requireProfile } from "@/lib/session";
import { getRecipe } from "@/lib/recipes";
import { getPlace } from "@/lib/places/service";
import type { Slot } from "@/db/schema";

export const metadata = { title: "Log a meal · GourmetGo" };

const SLOTS = new Set(["breakfast", "lunch", "dinner", "snack"]);

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => !!e[1]));
  const { profile } = await requireProfile(`/log${qs.size ? `?${qs}` : ""}`);

  const recipeId = Number(sp.recipe);
  const recipe = Number.isInteger(recipeId) && recipeId > 0 ? await getRecipe(recipeId) : null;
  const place = sp.place && /^[0-9a-f-]{36}$/.test(sp.place) ? await getPlace(sp.place) : null;

  return (
    <main className="min-h-screen pb-24">
      <Navbar />
      <div className="mx-auto max-w-xl px-4 pt-28">
        <h1 className="text-4xl font-bold tracking-tight">Log a meal</h1>
        <p className="mt-2 text-zinc-400">Tracks your day, and your rating helps everyone nearby.</p>
        <div className="mt-8">
          <LogForm
            initialMode={place ? "place" : recipe || !sp.slot ? "recipe" : "place"}
            initialRecipe={
              recipe
                ? { id: recipe.id, name: recipe.name, kcal: recipe.kcal, protein: recipe.protein, carbs: recipe.carbs, fat: recipe.fat }
                : null
            }
            initialPlace={
              place
                ? {
                    id: place.id,
                    name: place.name,
                    dishes: place.dishes.map((d) => ({ id: d.id, name: d.name, kcal: d.kcal, protein: d.protein, count: d.count })),
                  }
                : null
            }
            initialDishId={sp.dish ?? null}
            initialSlot={sp.slot && SLOTS.has(sp.slot) ? (sp.slot as Slot) : null}
            location={profile.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null}
          />
        </div>
      </div>
    </main>
  );
}
