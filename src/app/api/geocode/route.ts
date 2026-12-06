import { NextResponse, type NextRequest } from "next/server";
import { reverseGeocode, searchLocalities } from "@/lib/geo";

/** GET /api/geocode?q=Koramangala  or  /api/geocode?lat=..&lng=.. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  try {
    if (q) {
      if (q.length < 3 || q.length > 100) return NextResponse.json({ results: [] });
      return NextResponse.json({ results: await searchLocalities(q) });
    }
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return NextResponse.json({ result: await reverseGeocode(lat, lng) });
    }
    return NextResponse.json({ error: "Pass q or lat & lng" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Location service unavailable" }, { status: 502 });
  }
}
