import { NextResponse, type NextRequest } from "next/server";
import { addDays, isISODate } from "@/lib/dates";
import { swapOptions } from "@/lib/plan/service";
import { getProfile, getSession } from "@/lib/session";
import { userToday } from "@/lib/user-date";

/** GET /api/plan/swap?date=2026-12-07&position=1[&q=curry]: alternatives for one planned meal. */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const profile = await getProfile(session.user.id);
  if (!profile) return NextResponse.json({ error: "Finish onboarding first" }, { status: 403 });

  const sp = req.nextUrl.searchParams;
  const today = await userToday();
  const date = sp.get("date") ?? today;
  const position = Number(sp.get("position"));
  if (!isISODate(date) || date < today || date > addDays(today, 6) || !Number.isInteger(position) || position < 0 || position > 5) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const res = await swapOptions(profile, date, position, sp.get("q") ?? undefined);
  if (!res) return NextResponse.json({ error: "No such meal" }, { status: 404 });
  return NextResponse.json(res);
}
