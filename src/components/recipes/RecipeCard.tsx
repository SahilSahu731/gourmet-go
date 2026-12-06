import Image from "next/image";
import Link from "next/link";
import { Flame, MapPin } from "lucide-react";
import type { RecipeCardData } from "@/lib/recipes";
import DietBadge from "./DietBadge";

export default function RecipeCard({
  recipe,
  footer,
}: {
  recipe: RecipeCardData;
  footer?: React.ReactNode;
}) {
  const approx = recipe.nutritionCoverage < 0.8 ? "≈" : "";
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/5 bg-zinc-900/50 shadow-xl transition-all duration-300 hover:border-orange-500/30 hover:bg-zinc-900 hover:shadow-orange-500/10"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-zinc-800">
        {recipe.image && (
          <Image
            src={recipe.image}
            alt={recipe.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-110"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 flex gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
            <Flame className="h-3 w-3 text-orange-400" />
            {approx}
            {Math.round(recipe.kcal)} kcal
          </span>
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
            {Math.round(recipe.protein)}g protein
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          {recipe.category && (
            <span className="rounded-full bg-orange-500/10 px-2.5 py-1 font-medium text-orange-400">
              {recipe.category}
            </span>
          )}
          <DietBadge diet={recipe.diet} />
          {recipe.cuisine && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {recipe.cuisine}
            </span>
          )}
        </div>
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-white transition-colors group-hover:text-orange-400">
          {recipe.name}
        </h3>
        {footer && <div className="mt-auto">{footer}</div>}
      </div>
    </Link>
  );
}
