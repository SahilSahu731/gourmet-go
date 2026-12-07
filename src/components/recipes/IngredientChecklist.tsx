"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import AddToShoppingListButton from "@/components/AddToShoppingListButton";
import FoodThumb from "@/components/food/FoodThumb";
import { ingredientImage } from "@/components/food/images";

export interface IngredientRow {
  position: number;
  name: string;
  measure: string;
  grams: number | null;
}

/** Ingredient list with pictures; tap a row to tick it off while you prep. */
export default function IngredientChecklist({ items }: { items: IngredientRow[] }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (p: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between px-1">
        <span className="type-footnote tabular-nums text-muted-foreground">
          {done.size} of {items.length} ready
        </span>
        <span className="h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.07]">
          <span
            className="block h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
            style={{ width: `${items.length ? (done.size / items.length) * 100 : 0}%` }}
          />
        </span>
      </div>
      <ul className="space-y-1.5">
        {items.map((ing) => {
          const ticked = done.has(ing.position);
          return (
            <li
              key={ing.position}
              className={`group flex items-center gap-3 rounded-2xl p-1.5 pr-1 transition-colors ${
                ticked ? "bg-tint/[0.06]" : "hover:bg-white/[0.04]"
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(ing.position)}
                aria-pressed={ticked}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="relative">
                  <FoodThumb
                    src={ingredientImage(ing.name)}
                    className={`size-12 rounded-[14px] bg-white/[0.05] ring-1 ring-inset ring-white/10 transition-opacity ${ticked ? "opacity-40" : ""}`}
                  />
                  <span
                    className={`absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-brand text-primary-foreground transition-all duration-300 ${
                      ticked ? "scale-100 opacity-100" : "scale-50 opacity-0"
                    }`}
                  >
                    <Check className="size-3" strokeWidth={3.5} />
                  </span>
                </span>
                <span className="min-w-0">
                  <span
                    className={`block truncate type-callout font-medium transition-colors ${
                      ticked ? "text-muted-foreground line-through decoration-tint/60" : ""
                    }`}
                  >
                    {ing.name}
                  </span>
                  <span className="block type-footnote text-muted-foreground">
                    {ing.measure}
                    {ing.grams !== null && ing.grams > 0 && !/\dg\b/i.test(ing.measure) && (
                      <span> · ≈{Math.round(ing.grams)} g</span>
                    )}
                  </span>
                </span>
              </button>
              <AddToShoppingListButton ingredient={ing.name} measure={ing.measure} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
