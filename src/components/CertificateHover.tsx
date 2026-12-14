import type { ReactElement } from "react";
import { ArrowUpRight } from "lucide-react";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

/** Hovering the wrapped certificate row pops up a large preview of the certificate. */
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
  if (!previewUrl && !fileUrl) return children;
  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="w-[min(30rem,calc(100vw-2rem))] p-2"
      >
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
              className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
            >
              Open full size <ArrowUpRight className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
