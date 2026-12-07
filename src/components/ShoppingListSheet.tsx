"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useShoppingStore } from "@/store/useShoppingStore";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { btn, field, groupedList } from "@/lib/ui";

export default function ShoppingListSheet() {
  const { items, addItem, toggleItem, removeItem, clearCompleted } = useShoppingStore();
  const [newItem, setNewItem] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line
    setMounted(true);
  }, []);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    addItem({ name: newItem.trim() });
    setNewItem("");
  };

  const copyToClipboard = () => {
    const listText = items
      .map((i) => `${i.completed ? "[x]" : "[ ]"} ${i.name} ${i.measure ? `(${i.measure})` : ""}`)
      .join("\n");
    navigator.clipboard.writeText(listText);
    toast.success("List copied");
  };

  const activeCount = items.filter((i) => !i.completed).length;

  return (
    <Sheet>
      <SheetTrigger
        aria-label={`Shopping list${mounted && activeCount ? `, ${activeCount} items` : ""}`}
        className={`${btn("ghost", "iconSm")} relative`}
      >
        <ShoppingBasket />
        {mounted && activeCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold tabular-nums text-primary-foreground">
            {activeCount}
          </span>
        )}
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col gap-0 border-l-0 bg-background p-0 sm:max-w-md">
        <SheetHeader className="flex-row items-center justify-between gap-3 px-5 pb-4 pt-6 pr-14">
          <div>
            <SheetTitle className="type-title2">Shopping list</SheetTitle>
            <SheetDescription className="type-footnote">
              {mounted && items.length > 0
                ? `${activeCount} to buy · ${items.length - activeCount} done`
                : "Add ingredients from any recipe."}
            </SheetDescription>
          </div>
          {mounted && items.length > 0 && (
            <button type="button" onClick={copyToClipboard} aria-label="Copy list" className={btn("ghost", "iconSm")}>
              <Copy />
            </button>
          )}
        </SheetHeader>

        <form onSubmit={handleAddItem} className="flex gap-2 px-5 pb-4">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add an item, e.g. Milk"
            aria-label="New item"
            className={field}
          />
          <button type="submit" aria-label="Add item" className={btn("primary", "icon")} disabled={!newItem.trim()}>
            <Plus strokeWidth={2.5} />
          </button>
        </form>

        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {mounted &&
            (items.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center">
                <ShoppingBasket className="size-10 text-muted-foreground/60" strokeWidth={1.5} />
                <p className="mt-3 type-headline">Your list is empty</p>
                <p className="mt-1 type-subhead text-muted-foreground">
                  Tap + next to an ingredient on any recipe.
                </p>
              </div>
            ) : (
              <ul className={groupedList} style={{ ["--row-inset" as string]: "3.25rem" }}>
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={item.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group flex items-center gap-3 py-2.5 pl-4 pr-2"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.completed}
                        aria-label={item.name}
                        onClick={() => toggleItem(item.id)}
                        className={`flex size-[22px] shrink-0 items-center justify-center rounded-full transition-colors ${
                          item.completed ? "bg-primary text-primary-foreground" : "ring-[1.5px] ring-inset ring-muted-foreground/50"
                        }`}
                      >
                        {item.completed && <Check className="size-3.5" strokeWidth={3} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate type-callout transition-colors ${
                            item.completed ? "text-muted-foreground line-through" : ""
                          }`}
                        >
                          {item.name}
                        </div>
                        {item.measure && (
                          <div className="truncate type-footnote text-muted-foreground">{item.measure}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className={`${btn("ghost", "iconSm")} hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100`}
                      >
                        <Trash2 />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ))}
        </div>

        {mounted && items.some((i) => i.completed) && (
          <div className="border-t border-border/70 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={clearCompleted} className={`${btn("secondary", "md")} w-full`}>
              Clear completed
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
