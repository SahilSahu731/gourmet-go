import { NextResponse, type NextRequest } from "next/server";
import { searchRecipes } from "@/lib/recipes";

/** GET /api/recipes/search?q=paneer: lightweight search for the log form. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });
  const { rows } = await searchRecipes({ q: q.slice(0, 60), perPage: 8, sort: "popular" });
  return NextResponse.json({
    results: rows.map((r) => ({
      id: r.id,
      name: r.name,
      image: r.image,
      kcal: r.kcal,
      protein: r.protein,
    })),
  });
}
