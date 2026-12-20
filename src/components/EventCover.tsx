import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Event, EventCategory } from "@/lib/types";
import { CategoryIcon, categoryGradients } from "./CategoryIcon";

interface EventCoverProps {
  category: EventCategory;
  name?: string;
  imageUrl?: string | null;
  className?: string;
  /** Show the category label chip + name overlay. */
  overlay?: boolean;
  rounded?: string;
}

/**
 * Event cover: renders the provided image when present, otherwise a themed,
 * always-looks-good generated gradient with the category icon watermark. If an
 * image URL fails to load we fall back to the gradient — no broken images.
 */
export function EventCover({
  category,
  name,
  imageUrl,
  className,
  overlay = false,
  rounded,
}: EventCoverProps) {
  const [broken, setBroken] = useState(false);
  const showImage = imageUrl && !broken;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-slate-900",
        rounded,
        className
      )}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={name ? `${name} cover` : "Event cover"}
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
          loading="lazy"
        />
      ) : (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center bg-gradient-to-br",
            categoryGradients[category]
          )}
        >
          <div className="absolute inset-0 bg-dot-emerald opacity-30" />
          <CategoryIcon
            category={category}
            className="h-1/3 w-1/3 max-h-24 max-w-24 text-white/25"
          />
        </div>
      )}

      {overlay && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
              <CategoryIcon category={category} className="h-3.5 w-3.5" />
              {category}
            </span>
            {name && (
              <h3 className="text-balance text-xl font-bold leading-tight text-white drop-shadow-sm">
                {name}
              </h3>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function eventCover(event: Pick<Event, "category" | "name" | "cover_image_url">) {
  return {
    category: event.category,
    name: event.name,
    imageUrl: event.cover_image_url,
  };
}
