import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Linkedin, Upload } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  fetchCertifications,
  fetchEducation,
  fetchExperiences,
  fetchSettings,
  fetchSkills,
  portfolioKeys,
} from "@/lib/portfolio";
import { PLAN_FILES, planImport, type ImportPlan } from "@/lib/linkedin-import";

type Section = "profile" | "experiences" | "education" | "certifications" | "skills";

/** Reads the chosen CSV files (or the LinkedIn ZIP) into { "positions.csv": "...text..." }. */
async function readFiles(list: FileList): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const f of Array.from(list)) {
    if (f.name.toLowerCase().endsWith(".zip")) {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(f);
      for (const entry of Object.values(zip.files)) {
        const base = entry.name.split("/").pop()?.toLowerCase() ?? "";
        if (!entry.dir && PLAN_FILES.includes(base)) out[base] = await entry.async("string");
      }
    } else {
      const base = f.name.toLowerCase();
      if (PLAN_FILES.includes(base)) out[base] = await f.text();
    }
  }
  return out;
}

export function LinkedInImport() {
  const qc = useQueryClient();
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [busy, setBusy] = useState(false);
  // Profile text is opt-in: it replaces your About/headline wholesale.
  const [on, setOn] = useState<Record<Section, boolean>>({
    profile: true,
    experiences: true,
    education: true,
    certifications: true,
    skills: true,
  });

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const texts = await readFiles(files);
      if (!Object.keys(texts).length) {
        toast.error(
          "No LinkedIn files found. Choose the ZIP, or Positions.csv, Education.csv, etc.",
        );
        setPlan(null);
        return;
      }
      const [settings, experiences, education, certifications, skills] = await Promise.all([
        fetchSettings(),
        fetchExperiences(),
        fetchEducation(),
        fetchCertifications(),
        fetchSkills(),
      ]);
      setPlan(planImport(texts, { settings, experiences, education, certifications, skills }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read the file");
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!plan) return;
    setBusy(true);
    try {
      const fail = (e: { message: string } | null) => {
        if (e) throw new Error(e.message);
      };
      if (on.profile && plan.profile) {
        const { error } = await supabase.from("site_settings").update(plan.profile).eq("id", true);
        fail(error);
      }
      if (on.experiences) {
        for (const r of plan.experiences) {
          const { id, ...row } = r;
          const { error } = id
            ? await supabase.from("experiences").update(row).eq("id", id)
            : await supabase.from("experiences").insert(row);
          fail(error);
        }
      }
      if (on.education) {
        for (const r of plan.education) {
          const { id, ...row } = r;
          const { error } = id
            ? await supabase.from("education").update(row).eq("id", id)
            : await supabase.from("education").insert(row);
          fail(error);
        }
      }
      if (on.certifications) {
        for (const r of plan.certifications) {
          const { id, ...row } = r;
          const { error } = id
            ? await supabase.from("certifications").update({ year: row.year }).eq("id", id)
            : await supabase.from("certifications").insert(row);
          fail(error);
        }
      }
      if (on.skills && plan.skills.length) {
        const { error } = await supabase.from("skills").insert(plan.skills);
        fail(error);
      }
      const db = supabase as unknown as { from: (table: string) => { update: (row: Record<string, string>) => { eq: (column: string, value: boolean) => Promise<{ error: { message: string } | null }> } } };
      const { error: syncError } = await db.from("site_settings").update({ linkedin_imported_at: new Date().toISOString() }).eq("id", true);
      fail(syncError);
      await qc.invalidateQueries();
      toast.success("Portfolio updated from LinkedIn");
      setPlan(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  const rows: { key: Section; label: string; add: number; upd: number; names: string[] }[] = plan
    ? [
        {
          key: "profile",
          label: "Profile details (name, headline, About & location from LinkedIn)",
          add: 0,
          upd: plan.profile ? Object.keys(plan.profile).length : 0,
          names: plan.profile ? Object.keys(plan.profile) : [],
        },
        {
          key: "experiences",
          label: "Experience",
          add: plan.experiences.filter((r) => !r.id).length,
          upd: plan.experiences.filter((r) => r.id).length,
          names: plan.experiences.map((r) => `${r.role} @ ${r.company}`),
        },
        {
          key: "education",
          label: "Education",
          add: plan.education.filter((r) => !r.id).length,
          upd: plan.education.filter((r) => r.id).length,
          names: plan.education.map((r) => r.school),
        },
        {
          key: "certifications",
          label: "Certifications",
          add: plan.certifications.filter((r) => !r.id).length,
          upd: plan.certifications.filter((r) => r.id).length,
          names: plan.certifications.map((r) => r.name),
        },
        {
          key: "skills",
          label: "Skills",
          add: plan.skills.length,
          upd: 0,
          names: plan.skills.map((r) => r.name),
        },
      ]
    : [];
  const anything = rows.some((r) => on[r.key] && r.add + r.upd > 0);

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-2 rounded-xl border border-border p-5 text-sm text-muted-foreground">
        <p className="flex items-center gap-2 font-medium text-foreground">
          <Linkedin className="h-4 w-4" /> Update the portfolio from LinkedIn
        </p>
        <p>
          LinkedIn's OpenID Connect API can provide basic identity details once you connect it in
          Integrations &amp; Sync. Detailed experience, education, skills and certification records
          still come from LinkedIn's own data export. Whenever those sections change:
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            On LinkedIn open Settings &amp; Privacy → Data privacy →{" "}
            <em>Get a copy of your data</em>, choose Profile, Positions, Education, Skills and
            Certifications, and request the archive.
          </li>
          <li>Download the ZIP from LinkedIn&apos;s email (a few minutes later).</li>
          <li>Choose that ZIP (or the CSV files) below, review the preview, then import.</li>
        </ol>
        <p className="text-xs">
          Files are read in your browser only. Just the fields shown in the preview are used; your
          address, birth date and other private columns are never read. Nothing is deleted.
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border p-5 hover:bg-secondary/40">
        <Upload className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm">
          {busy ? "Reading…" : "Choose the LinkedIn ZIP or CSV files"}
        </span>
        <input
          type="file"
          multiple
          accept=".zip,.csv"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            void onPick(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {plan ? (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Recognised: {plan.found.join(", ")} · {plan.unchanged} item(s) already up to date
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {rows.map((r) => (
              <li key={r.key} className="flex items-start gap-3 p-4">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4"
                  checked={on[r.key]}
                  disabled={r.add + r.upd === 0}
                  onChange={(e) => setOn((o) => ({ ...o, [r.key]: e.target.checked }))}
                />
                <div className="text-sm">
                  <p className="font-medium">
                    {r.label}{" "}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      {r.add} new · {r.upd} updated
                    </span>
                  </p>
                  {r.names.length ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {r.names.slice(0, 8).join(" · ")}
                      {r.names.length > 8 ? ` · +${r.names.length - 8} more` : ""}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">Nothing to change</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Button onClick={() => void apply()} disabled={busy || !anything}>
            <Download className="h-4 w-4" /> Import selected
          </Button>
        </div>
      ) : null}
    </div>
  );
}
