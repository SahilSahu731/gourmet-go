import { NextResponse } from "next/server";
import { getPlace } from "@/lib/places/service";

/** GET /api/places/:id: place with its dishes (used by the log form). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const p = await getPlace(id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    id: p.id,
    name: p.name,
    dishes: p.dishes.map((d) => ({
      id: d.id,
      name: d.name,
      kcal: d.kcal,
      protein: d.protein,
      count: d.count,
      rating: d.rating,
    })),
  });
}
