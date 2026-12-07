"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { useShoppingStore } from "@/store/useShoppingStore";
import { btn } from "@/lib/ui";

export default function AddToShoppingListButton({
  ingredient,
  measure,
}: {
  ingredient: string;
  measure: string;
}) {
  const addItem = useShoppingStore((state) => state.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem({ name: `${ingredient} - ${measure}` });
    setAdded(true);
    toast.success(`Added ${ingredient} to your shopping list`);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      aria-label={`Add ${ingredient} to shopping list`}
      className={`${btn(added ? "ghost" : "plain", "iconSm")} ${added ? "text-success" : ""}`}
    >
      {added ? <Check strokeWidth={2.75} /> : <Plus strokeWidth={2.25} />}
    </button>
  );
}
