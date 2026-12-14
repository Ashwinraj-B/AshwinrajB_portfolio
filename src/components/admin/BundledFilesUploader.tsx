import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudUpload } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CERTIFICATES_BUCKET, MEDIA_BUCKET } from "@/lib/storage";

const isStatic = (p: string) => p.startsWith("/");
const baseName = (p: string) => p.split("/").pop() ?? "file";
const MIME: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

type Job = {
  table: "certifications" | "site_settings";
  id: string | boolean;
  column: "file_path" | "preview_path" | "avatar_path" | "about_image_path" | "hero_image_path";
  from: string; // static path on the website, e.g. /certificates/internships/x.pdf
  bucket: string;
  to: string; // object path inside the bucket
};

async function loadJobs(): Promise<Job[]> {
  const jobs: Job[] = [];
  const certs = await supabase.from("certifications").select("id,file_path,preview_path");
  if (certs.error) throw certs.error;
  for (const c of certs.data ?? []) {
    if (isStatic(c.file_path))
      jobs.push({
        table: "certifications",
        id: c.id,
        column: "file_path",
        from: c.file_path,
        bucket: CERTIFICATES_BUCKET,
        to: `${c.id}/${baseName(c.file_path)}`,
      });
    if (isStatic(c.preview_path))
      jobs.push({
        table: "certifications",
        id: c.id,
        column: "preview_path",
        from: c.preview_path,
        bucket: CERTIFICATES_BUCKET,
        to: `${c.id}/preview-${baseName(c.preview_path)}`,
      });
  }
  const st = await supabase
    .from("site_settings")
    .select("id,avatar_path,about_image_path,hero_image_path")
    .maybeSingle();
  if (st.error) throw st.error;
  if (st.data) {
    for (const col of ["avatar_path", "about_image_path", "hero_image_path"] as const) {
      const v = st.data[col];
      if (isStatic(v))
        jobs.push({
          table: "site_settings",
          id: st.data.id,
          column: col,
          from: v,
          bucket: MEDIA_BUCKET,
          to: `profile/${baseName(v)}`,
        });
    }
  }
  return jobs;
}

/** Copies the files that ship with the website into Supabase Storage and repoints the database at them. */
export function BundledFilesUploader() {
  const qc = useQueryClient();
  const [pending, setPending] = useState<number | null>(null);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    loadJobs()
      .then((j) => setPending(j.length))
      .catch(() => setPending(null));
  }, []);

  async function run() {
    setBusy(true);
    setErrors([]);
    setDone(0);
    try {
      const jobs = await loadJobs();
      setPending(jobs.length);
      const failed: string[] = [];
      let ok = 0;
      for (const job of jobs) {
        try {
          const res = await fetch(job.from);
          if (!res.ok) throw new Error(`could not read the file (${res.status})`);
          const blob = await res.blob();
          const ext = job.to.split(".").pop()?.toLowerCase() ?? "";
          const up = await supabase.storage
            .from(job.bucket)
            .upload(job.to, blob, { upsert: true, contentType: MIME[ext] ?? blob.type });
          if (up.error) throw up.error;
          const patch: Record<string, string | number> = { [job.column]: job.to };
          if (job.column === "file_path") patch["file_size"] = blob.size;
          const q = supabase.from(job.table).update(patch as never);
          const { error } = await (job.table === "site_settings"
            ? q.eq("id", true)
            : q.eq("id", String(job.id)));
          if (error) throw error;
          ok++;
          setDone(ok);
        } catch (e) {
          failed.push(`${job.from}: ${e instanceof Error ? e.message : "failed"}`);
        }
      }
      setErrors(failed);
      await qc.invalidateQueries();
      const left = (await loadJobs()).length;
      setPending(left);
      if (failed.length) toast.error(`${ok} uploaded, ${failed.length} failed`);
      else toast.success(`Uploaded ${ok} file(s) to Supabase Storage`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-4 text-sm">
      <div>
        <p className="font-medium">Supabase Storage</p>
        <p className="text-muted-foreground">
          {pending === null
            ? "Checking files…"
            : pending === 0
              ? "All certificates and profile photos are stored in Supabase Storage."
              : `${pending} file(s) are still served from the website. Upload them to Supabase Storage in one click.`}
        </p>
        {busy ? (
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            Uploaded {done} of {pending}…
          </p>
        ) : null}
        {errors.length ? (
          <ul className="mt-2 list-disc pl-5 text-xs text-destructive">
            {errors.slice(0, 5).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <Button onClick={() => void run()} disabled={busy || pending === 0 || pending === null}>
        <CloudUpload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload to Supabase"}
      </Button>
    </div>
  );
}
