import Image from "next/image";
import Link from "next/link";
import { Flame, UtensilsCrossed } from "lucide-react";
import type { RecipeCardData } from "@/lib/recipes";
import DietBadge from "./DietBadge";

export default function RecipeCard({
  recipe,
  footer,
  className = "",
}: {
  recipe: RecipeCardData;
  footer?: React.ReactNode;
  className?: string;
}) {
  const approx = recipe.nutritionCoverage < 0.8 ? "≈" : "";
  const eyebrow = [recipe.category, recipe.cuisine].filter(Boolean).join(" · ");
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className={`surface group flex h-full flex-col overflow-hidden rounded-[24px] p-2 transition-[border-color,transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_24px_60px_-24px_rgb(255_166_43/0.25)] ${className}`}
    >
      <div className="relative aspect-4/3 overflow-hidden rounded-[18px] bg-fill">
        {recipe.image ? (
          <Image
            src={recipe.image}
            alt=""
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 25vw"
            className="object-cover brightness-[0.9] transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.05] group-hover:brightness-100"
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <UtensilsCrossed className="size-8 text-muted-foreground" />
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground ring-1 ring-inset ring-white/10 backdrop-blur-md">
          <Flame className="size-3 text-tint" aria-hidden />
          {approx}
          {Math.round(recipe.kcal)} kcal
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-3.5">
        {eyebrow && <p className="truncate type-footnote text-muted-foreground">{eyebrow}</p>}
        <h3 className="mt-1 line-clamp-2 font-display text-[17px] font-semibold leading-snug tracking-[-0.02em] transition-colors group-hover:text-tint">
          {recipe.name}
        </h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-3 type-footnote tabular-nums text-muted-foreground">
          <span>
            <span className="font-semibold text-protein">{Math.round(recipe.protein)} g</span> protein
          </span>
          <DietBadge diet={recipe.diet} />
        </div>
        {footer && <div className="mt-3">{footer}</div>}
      </div>
    </Link>
  );
}
