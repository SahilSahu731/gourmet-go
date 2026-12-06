import { NextResponse, type NextRequest } from "next/server";
import { ensureArea, nearbyPlaces, type NearbySort } from "@/lib/places/service";

/** GET /api/places?lat=..&lng=..&radius=2000&q=biryani&sort=best */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "lat and lng are required" }, { status: 400 });
  }
  const radius = Math.min(5000, Math.max(300, Number(sp.get("radius")) || 2000));
  const sortParam = sp.get("sort");
  const sort: NearbySort =
    sortParam === "nearest" || sortParam === "trending" ? sortParam : "best";

  const fetchResult = await ensureArea(lat, lng);
  const places = await nearbyPlaces({ lat, lng, radiusM: radius, q: sp.get("q") ?? undefined, sort });
  return NextResponse.json({
    places,
    mapData: fetchResult.status === "failed" ? "unavailable" : "ok",
  });
}
