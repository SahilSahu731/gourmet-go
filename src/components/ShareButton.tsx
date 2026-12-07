"use client";

import { Facebook, Link as LinkIcon, Printer, Share, Twitter } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { btn } from "@/lib/ui";

export default function ShareButton({ title, url }: { title: string; url: string }) {
  const copyLink = () => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied");
  };

  const openShare = (platform: "twitter" | "facebook") => {
    const shareUrl =
      platform === "twitter"
        ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out this recipe: ${title}`)}&url=${encodeURIComponent(url)}`
        : `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(shareUrl, "_blank", "width=600,height=400");
  };

  /** Prefer the system share sheet where the browser has one. */
  const systemShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      // dismissed
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => window.print()} aria-label="Print recipe" className={btn("secondary", "icon")}>
        <Printer />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Share recipe" className={btn("secondary", "icon")}>
          <Share />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-56 rounded-xl p-1.5">
          {typeof navigator !== "undefined" && "share" in navigator && (
            <>
              <DropdownMenuItem onSelect={systemShare} className="rounded-lg">
                <Share /> Share…
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onSelect={copyLink} className="rounded-lg">
            <LinkIcon /> Copy link
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openShare("twitter")} className="rounded-lg">
            <Twitter /> Share on X (Twitter)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openShare("facebook")} className="rounded-lg">
            <Facebook /> Share on Facebook
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
