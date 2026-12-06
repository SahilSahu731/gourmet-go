import { notFound, permanentRedirect } from "next/navigation";
import { getRecipeIdByMealDbId } from "@/lib/recipes";

/** Old URLs used TheMealDB ids (/recipe/52772). Send them to the new page. */
export default async function LegacyRecipe({ params }: { params: Promise<{ id: string }> }) {
  const id = await getRecipeIdByMealDbId((await params).id);
  if (!id) notFound();
  permanentRedirect(`/recipes/${id}`);
}
