import { searchRecipes } from "@/lib/recipes";

/**
 * Dish photos from the recipe library, for decorative backdrops. Returns [] if the database is
 * unreachable so pages still render.
 */
export async function getFoodPhotos(count = 12, offsetPage = 1): Promise<string[]> {
  try {
    const { rows } = await searchRecipes({ perPage: count, page: offsetPage });
    return rows.map((r) => r.image).filter((src): src is string => Boolean(src));
  } catch {
    return [];
  }
}
