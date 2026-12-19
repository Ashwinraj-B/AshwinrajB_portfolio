import { useState, type ReactElement } from "react";
import { ArrowUpRight, Award, Eye } from "lucide-react";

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
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { usePopupClass } from "@/hooks/usePopupClass";
import { cn } from "@/lib/utils";
import { HOVER_POPUP_CLOSE_DELAY_MS, HOVER_POPUP_DELAY_MS } from "@/lib/ui";

type CertificateInfo = {
  previewUrl: string;
  fileUrl: string;
  isPdf: boolean;
  name: string;
  issuer: string;
  year: string;
  credentialsUrl: string;
};

/** The certificate itself when a file exists, otherwise its details with a link to LinkedIn. */
function CertificateView({ info, pdfClass }: { info: CertificateInfo; pdfClass: string }) {
  const { previewUrl, fileUrl, isPdf, name, issuer, year, credentialsUrl } = info;
  if (previewUrl || fileUrl) {
    return previewUrl || !isPdf ? (
      <img
        src={previewUrl || fileUrl}
        alt={`${name} certificate`}
        className="w-full rounded-md border border-border bg-white"
      />
    ) : (
      <iframe
        src={`${fileUrl}#toolbar=0&navpanes=0&view=FitH`}
        title={`${name} certificate`}
        className={cn("w-full rounded-md border border-border bg-white", pdfClass)}
      />
    );
  }
  return (
    <div className="flex items-start gap-3 p-2">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary"
        aria-hidden="true"
      >
        <Award className="h-5 w-5 text-link" />
      </span>
      <div className="min-w-0 text-sm">
        <p className="break-words font-semibold">{name}</p>
        {issuer ? <p className="mt-1 break-words text-muted-foreground">{issuer}</p> : null}
        {year ? (
          <p className="mt-1 font-mono text-xs text-muted-foreground">Issued {year}</p>
        ) : null}
        {credentialsUrl ? (
          <a
            href={credentialsUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-link hover:underline"
          >
            View credential on LinkedIn <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Resting the pointer on the wrapped certificate row for 1 second pops up a large preview. */
export function CertificateHover({
  previewUrl,
  fileUrl,
  isPdf,
  name,
  issuer,
  year,
  credentialsUrl,
  children,
}: CertificateInfo & { children: ReactElement }) {
  const popupClass = usePopupClass();
  const info = { previewUrl, fileUrl, isPdf, name, issuer, year, credentialsUrl };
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
          <CertificateView info={info} pdfClass="h-72" />
          {previewUrl || fileUrl ? (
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
          ) : null}
        </PopupSurface>
      </HoverCardContent>
    </HoverCard>
  );
}

/** Tap/click version for touch screens (where hovering is not possible). */
export function CertificatePreviewButton(info: CertificateInfo) {
  const dragon = useDragon();
  const [open, setOpen] = useState(false);
  useEscapeClose(open, () => setOpen(false));
  const hasFile = Boolean(info.previewUrl || info.fileUrl);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {hasFile ? "Preview" : "Details"} <Eye className="h-3 w-3" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent hideClose={dragon} className="max-h-[90vh] max-w-3xl overflow-y-auto">
        {dragon ? (
          <div className="absolute right-2 top-2 z-10">
            <DracoClose size="xs" onClose={() => setOpen(false)} />
          </div>
        ) : null}
        <DialogHeader>
          <DialogTitle>{info.name}</DialogTitle>
          <DialogDescription>{info.issuer || "Certificate"}</DialogDescription>
        </DialogHeader>
        <CertificateView info={info} pdfClass="h-[70vh]" />
        {info.fileUrl ? (
          <a
            href={info.fileUrl}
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
