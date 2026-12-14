import { useState } from "react";
import { Expand } from "lucide-react";

import { DracoClose } from "@/components/draco/Draco";
import { PopupSurface } from "@/components/Floating";
import { usePopupClass } from "@/hooks/usePopupClass";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { useDragon } from "@/hooks/useDragon";
import type { MemorableImage } from "@/lib/portfolio";
import { MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";
import { HOVER_POPUP_CLOSE_DELAY_MS, HOVER_POPUP_DELAY_MS } from "@/lib/ui";
import { cn } from "@/lib/utils";

function Caption({ m }: { m: MemorableImage }) {
  if (!m.title && !m.caption && !m.taken_on) return null;
  return (
    <div className="px-1 pb-0.5 pt-2 text-xs">
      {m.title ? <p className="font-medium">{m.title}</p> : null}
      {m.caption ? <p className="mt-0.5 text-muted-foreground">{m.caption}</p> : null}
      {m.taken_on ? <p className="mt-0.5 font-mono text-muted-foreground">{m.taken_on}</p> : null}
    </div>
  );
}

function MemoryTile({ m }: { m: MemorableImage }) {
  const dragon = useDragon();
  const popupClass = usePopupClass();
  const [open, setOpen] = useState(false);
  const url = getPublicUrl(MEDIA_BUCKET, m.image_path);
  if (!url) return null;
  const label = m.title || "Memorable photo";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* The preview opens after the pointer has rested on the photo for 1 second;
          clicking (or tapping, where there is no hover) opens the full-size view. */}
      <HoverCard openDelay={HOVER_POPUP_DELAY_MS} closeDelay={HOVER_POPUP_CLOSE_DELAY_MS}>
        <HoverCardTrigger asChild>
          <DialogTrigger asChild>
            <button
              type="button"
              className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card/60 text-left shadow-sm transition-transform duration-300 hover:-translate-y-0.5 hover:glow-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Open ${label}`}
            >
              <img
                src={url}
                alt={label}
                loading="lazy"
                decoding="async"
                className="block w-full object-cover"
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="truncate">{m.title}</span>
                <Expand className="h-3.5 w-3.5 shrink-0" />
              </span>
            </button>
          </DialogTrigger>
        </HoverCardTrigger>
        <HoverCardContent
          side="top"
          align="center"
          sideOffset={8}
          collisionPadding={16}
          className={cn("w-[min(26rem,calc(100vw-2rem))] p-2", popupClass)}
        >
          <PopupSurface>
            <img
              src={url}
              alt={label}
              className="max-h-[60vh] w-full rounded-md border border-border object-contain"
            />
            <Caption m={m} />
          </PopupSurface>
        </HoverCardContent>
      </HoverCard>

      <DialogContent
        hideClose={dragon}
        className="max-h-[92vh] max-w-4xl overflow-y-auto p-3 sm:p-4"
      >
        {dragon ? (
          <div className="absolute right-2 top-2 z-10">
            <DracoClose size="xs" onClose={() => setOpen(false)} />
          </div>
        ) : null}
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="sr-only">{m.caption || "Memorable photo"}</DialogDescription>
        <img src={url} alt={label} className="max-h-[75vh] w-full rounded-lg object-contain" />
        <Caption m={m} />
      </DialogContent>
    </Dialog>
  );
}

/** A masonry wall of memorable photos. Photos come from Supabase Storage (portfolio-media). */
export function MemoryGallery({ images }: { images: MemorableImage[] }) {
  return (
    <div className="columns-2 gap-4 sm:columns-3">
      {images.map((m) => (
        <MemoryTile key={m.id} m={m} />
      ))}
    </div>
  );
}
