import { ArrowUpRight, Award } from "lucide-react";

import { CertificateHover, CertificatePreviewButton } from "@/components/CertificateHover";
import { FloatingCard } from "@/components/Floating";
import type { Certification } from "@/lib/portfolio";
import { CERTIFICATES_BUCKET, getPublicUrl } from "@/lib/storage";

type LicenseCertificationListProps = {
  items: Certification[];
  label?: string;
  /** The profile's LinkedIn certifications page, linked when a certificate has no file. */
  credentialsUrl?: string;
};

export function LicenseCertificationList({
  items,
  label = "Licenses and certifications",
  credentialsUrl = "",
}: LicenseCertificationListProps) {
  if (!items.length) return null;

  return (
    <ul className="flex flex-col gap-3" aria-label={label}>
      {items.map((item) => {
        const previewPath =
          item.preview_path || (item.file_type?.startsWith("image/") ? item.file_path : "");
        const previewUrl = previewPath ? getPublicUrl(CERTIFICATES_BUCKET, previewPath) : "";
        const fileUrl = item.file_path ? getPublicUrl(CERTIFICATES_BUCKET, item.file_path) : "";

        const isPdf = item.file_type === "application/pdf" || /\.pdf($|\?)/i.test(item.file_path);

        const card = (
          <FloatingCard className="w-full p-4 sm:p-5">
            <div className="flex min-w-0 items-start gap-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={item.name + " certificate preview"}
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-24 shrink-0 rounded-lg border border-border/70 bg-background object-contain p-1"
                />
              ) : (
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary"
                  aria-hidden="true"
                >
                  <Award className="h-5 w-5 text-link" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="break-words font-semibold">{item.name}</h3>
                {item.issuer ? (
                  <p className="mt-1 break-words text-sm text-muted-foreground">{item.issuer}</p>
                ) : null}
                {item.year ? (
                  <p className="mt-2 text-xs font-mono text-muted-foreground">{item.year}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <CertificatePreviewButton
                    previewUrl={previewUrl}
                    fileUrl={fileUrl}
                    isPdf={isPdf}
                    name={item.name}
                    issuer={item.issuer}
                    year={item.year}
                    credentialsUrl={credentialsUrl}
                  />
                  {fileUrl || credentialsUrl ? (
                    <a
                      href={fileUrl || credentialsUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {fileUrl ? "View certificate" : "View on LinkedIn"}{" "}
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </FloatingCard>
        );

        return (
          <li key={item.id}>
            <CertificateHover
              previewUrl={previewUrl}
              fileUrl={fileUrl}
              isPdf={isPdf}
              name={item.name}
              issuer={item.issuer}
              year={item.year}
              credentialsUrl={credentialsUrl}
            >
              {card}
            </CertificateHover>
          </li>
        );
      })}
    </ul>
  );
}
