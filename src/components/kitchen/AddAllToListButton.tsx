"use client";

import { useState } from "react";
import { Check, ShoppingBasket } from "lucide-react";
import { toast } from "sonner";
import { useShoppingStore } from "@/store/useShoppingStore";
import { btn, type ButtonSize, type ButtonVariant } from "@/lib/ui";

/** Adds several items to the shopping list at once, skipping ones already on it. */
export default function AddAllToListButton({
  items,
  label = "Add to shopping list",
  variant = "secondary",
  size = "sm",
  className = "",
}: {
  items: { name: string; measure?: string }[];
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const addItem = useShoppingStore((s) => s.addItem);
  const [done, setDone] = useState(false);

  function add() {
    const existing = new Set(
      useShoppingStore
        .getState()
        .items.filter((i) => !i.completed)
        .map((i) => i.name.toLowerCase()),
    );
    const fresh = items.filter((i) => !existing.has(i.name.toLowerCase()));
    fresh.forEach((i) => addItem(i));
    setDone(true);
    toast.success(
      fresh.length
        ? `Added ${fresh.length} item${fresh.length > 1 ? "s" : ""} to your shopping list`
        : "Everything's already on your list",
    );
    setTimeout(() => setDone(false), 2200);
  }

  return (
    <button type="button" onClick={add} disabled={!items.length} className={`${btn(variant, size)} ${className}`}>
      {done ? <Check strokeWidth={2.75} /> : <ShoppingBasket />} {done ? "Added" : label}
    </button>
  );
}
