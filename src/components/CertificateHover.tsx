import type { ReactElement } from "react";
import { ArrowUpRight } from "lucide-react";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { PopupSurface } from "@/components/Floating";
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
