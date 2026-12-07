import { NextResponse } from "next/server";
import { csvField } from "@/lib/profile/csv";
import { allLogs } from "@/lib/profile/service";
import { getSession } from "@/lib/session";

/** GET /api/me/export: the signed-in user's food diary as CSV. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const rows = await allLogs(session.user.id);
  const header = ["date", "meal", "food", "portion", "kcal", "protein_g", "carbs_g", "fat_g", "rating"];
  const lines = [
    header.join(","),
    ...rows.map((r) => [r.eatenOn, r.slot, r.name, r.portion, Math.round(r.kcal), Math.round(r.protein), Math.round(r.carbs), Math.round(r.fat), r.rating ?? ""].map(csvField).join(",")),
  ];
  return new NextResponse(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gourmetgo-diary.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
