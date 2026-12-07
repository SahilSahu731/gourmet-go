"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { btn } from "@/lib/ui";

export default function CopyListButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text);
        toast.success("Grocery list copied");
      }}
      className={btn("secondary", "md")}
    >
      <Copy /> Copy as text
    </button>
  );
}
