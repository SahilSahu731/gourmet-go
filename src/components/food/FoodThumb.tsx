"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

/**
 * Small picture from TheMealDB's ingredient/category image sets. Those URLs are guessed from
 * names, so a missing picture quietly falls back to an icon.
 */
export default function FoodThumb({
  src,
  className = "",
  imgClassName = "object-contain p-1.5",
}: {
  src: string | null;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full ${imgClassName}`}
        />
      ) : (
        <UtensilsCrossed className="size-1/2 text-muted-foreground" strokeWidth={1.6} />
      )}
    </span>
  );
}
