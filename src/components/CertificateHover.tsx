import { useState, type ReactElement } from "react";
import { ArrowUpRight, Eye } from "lucide-react";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DracoClose } from "@/components/draco/Draco";
import { PopupSurface } from "@/components/Floating";
import { useDragon } from "@/hooks/useDragon";
import { usePopupClass } from "@/hooks/usePopupClass";
import { cn } from "@/lib/utils";
import { HOVER_POPUP_CLOSE_DELAY_MS, HOVER_POPUP_DELAY_MS } from "@/lib/ui";

/** Resting the pointer on the wrapped certificate row for 1 second pops up a large preview. */
export function CertificateHover({
  previewUrl,
  fileUrl,
  isPdf,
  name,
  issuer,
  year,
  children,
}: {
  previewUrl: string;
  fileUrl: string;
  isPdf: boolean;
  name: string;
  issuer: string;
  year: string;
  children: ReactElement;
}) {
  const popupClass = usePopupClass();
  if (!previewUrl && !fileUrl) return children;
  return (
    <HoverCard openDelay={HOVER_POPUP_DELAY_MS} closeDelay={HOVER_POPUP_CLOSE_DELAY_MS}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className={cn("w-[min(30rem,calc(100vw-2rem))] p-2", popupClass)}
      >
        <PopupSurface>
          {previewUrl || !isPdf ? (
            <img
              src={previewUrl || fileUrl}
              alt={`${name} certificate`}
              className="w-full rounded-md border border-border bg-white"
            />
          ) : (
            <iframe
              src={`${fileUrl}#toolbar=0&navpanes=0&view=FitH`}
              title={`${name} certificate`}
              className="h-72 w-full rounded-md border border-border bg-white"
            />
          )}
          <div className="flex items-start justify-between gap-3 px-1 pb-0.5 pt-2">
            <p className="min-w-0 text-xs">
              <span className="font-medium">{name}</span>
              <span className="text-muted-foreground">
                {" "}
                · {issuer}
                {year ? ` · ${year}` : ""}
              </span>
            </p>
            {fileUrl ? (
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs text-link hover:underline"
              >
                Open full size <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        </PopupSurface>
      </HoverCardContent>
    </HoverCard>
  );
}

/** Tap/click version for touch screens (where hovering is not possible). */
export function CertificatePreviewButton({
  previewUrl,
  fileUrl,
  isPdf,
  name,
  issuer,
}: {
  previewUrl: string;
  fileUrl: string;
  isPdf: boolean;
  name: string;
  issuer: string;
}) {
  const dragon = useDragon();
  const [open, setOpen] = useState(false);
  if (!previewUrl && !fileUrl) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Preview <Eye className="h-3 w-3" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent hideClose={dragon} className="max-h-[90vh] max-w-3xl overflow-y-auto">
        {dragon ? (
          <div className="absolute right-2 top-2 z-10">
            <DracoClose size="xs" onClose={() => setOpen(false)} />
          </div>
        ) : null}
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>{issuer || "Certificate"}</DialogDescription>
        </DialogHeader>
        {previewUrl || !isPdf ? (
          <img
            src={previewUrl || fileUrl}
            alt={`${name} certificate`}
            className="w-full rounded-md border border-border bg-white"
          />
        ) : (
          <iframe
            src={`${fileUrl}#toolbar=0&navpanes=0&view=FitH`}
            title={`${name} certificate`}
            className="h-[70vh] w-full rounded-md border border-border bg-white"
          />
        )}
        {fileUrl ? (
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm text-link hover:underline"
          >
            Open full size <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
