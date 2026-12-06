"use server";

import { z } from "zod";
import { requireUser } from "@/lib/session";
import { createUserPlace, findSimilarPlaces } from "@/lib/places/service";
import { parseCuisines } from "@/lib/places/osm";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  kind: z.enum(["restaurant", "cafe", "fast_food", "food_court", "ice_cream", "street_food", "other"]),
  cuisines: z.string().max(200).optional().default(""),
  address: z.string().trim().max(200).optional().default(""),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  force: z.boolean().optional(),
});

export type CreatePlaceResult =
  | { ok: true; id: string }
  | { ok: false; error: string }
  | { ok: false; similar: { id: string; name: string }[] };

export async function createPlaceAction(input: unknown): Promise<CreatePlaceResult> {
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Add a name and drop a pin on the map." };
  const d = parsed.data;
  if (!d.force) {
    const similar = await findSimilarPlaces(d.name, d.lat, d.lng);
    if (similar.length) return { ok: false, similar };
  }
  const id = await createUserPlace({
    name: d.name,
    kind: d.kind,
    cuisines: parseCuisines(d.cuisines),
    address: d.address || null,
    lat: d.lat,
    lng: d.lng,
    userId: user.id,
  });
  return { ok: true, id };
}
