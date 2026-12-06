import type { DietType } from "@/db/schema";
import { Leaf, Fish, Egg } from "lucide-react";

const LABELS: Record<DietType, { label: string; className: string; Icon?: typeof Leaf }> = {
  vegan: { label: "Vegan", className: "bg-emerald-500/15 text-emerald-300", Icon: Leaf },
  vegetarian: { label: "Vegetarian", className: "bg-lime-500/15 text-lime-300", Icon: Egg },
  pescatarian: { label: "Pescatarian", className: "bg-sky-500/15 text-sky-300", Icon: Fish },
  any: { label: "", className: "" },
};

export default function DietBadge({ diet }: { diet: DietType }) {
  const d = LABELS[diet];
  if (!d.label) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${d.className}`}
    >
      {d.Icon && <d.Icon className="h-3 w-3" />}
      {d.label}
    </span>
  );
}
