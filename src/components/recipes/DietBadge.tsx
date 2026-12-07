import type { DietType } from "@/db/schema";
import { Egg, Fish, Leaf } from "lucide-react";

const LABELS: Record<DietType, { label: string; Icon?: typeof Leaf }> = {
  vegan: { label: "Vegan", Icon: Leaf },
  vegetarian: { label: "Vegetarian", Icon: Egg },
  pescatarian: { label: "Pescatarian", Icon: Fish },
  any: { label: "" },
};

/** Neutral badge: the icon and word carry the meaning, so it needs no color of its own. */
export default function DietBadge({ diet }: { diet: DietType }) {
  const d = LABELS[diet];
  if (!d.label) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-fill px-2 py-0.5 type-caption font-medium text-foreground">
      {d.Icon && <d.Icon className="size-3 text-success" aria-hidden />}
      {d.label}
    </span>
  );
}
