import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Linkedin, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toRecords } from "@/lib/linkedin-import";
import { fetchAdminLinkedInConnections, type LinkedInConnection } from "@/lib/linkedin-social";

type ExportFiles = { shares?: string; connections?: string };

async function readLinkedInExport(files: FileList): Promise<ExportFiles> {
  const out: ExportFiles = {};
  for (const file of Array.from(files)) {
    if (file.name.toLowerCase().endsWith(".zip")) {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file);
      for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        const name = entry.name.split("/").pop()?.toLowerCase() ?? "";
        if (name === "shares.csv" || name === "posts.csv") out.shares = await entry.async("string");
        if (name === "connections.csv") out.connections = await entry.async("string");
      }
    } else {
      const name = file.name.toLowerCase();
      if (name === "shares.csv" || name === "posts.csv") out.shares = await file.text();
      if (name === "connections.csv") out.connections = await file.text();
    }
  }
  return out;
}

function value(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const found = row[key.toLowerCase()];
    if (found?.trim()) return found.trim();
  }
  return "";
}

function toIsoDate(valueText: string): string | null {
  if (!valueText) return null;
  const parsed = new Date(valueText);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

async function importRows(files: ExportFiles) {
  const posts = (files.shares ? toRecords(files.shares) : []).flatMap((row) => {
    const url = value(row, "sharelink", "share link", "url");
    const content = value(
      row,
      "sharecommentary",
      "share commentary",
      "commentary",
      "text",
      "content",
    );
    const visibility = value(row, "visibility") || "Private";
    const publiclyVisible = /^(public|anyone)$/i.test(visibility);
    const postedAt = toIsoDate(value(row, "sharedate", "share date", "date", "posted at"));
    const mediaCandidate = value(row, "media url", "media_url", "image url", "image_url");
    const mediaUrl =
      mediaCandidate.startsWith("https://") || mediaCandidate.startsWith("http://")
        ? mediaCandidate
        : "";
    if (!url && !content) return [];
    return [
      {
        content,
        share_url: url || null,
        media_url: mediaUrl || null,
        posted_at: postedAt,
        visibility,
        show_on_page: publiclyVisible,
      },
    ];
  });

  const connections = (files.connections ? toRecords(files.connections) : []).flatMap((row) => {
    const firstName = value(row, "first name", "firstname");
    const lastName = value(row, "last name", "lastname");
    const profileUrl = value(row, "url", "profile url", "public profile url");
    const company = value(row, "company");
    const position = value(row, "position", "job title");
    const connectedOn = toIsoDate(value(row, "connected on", "connectedon", "date connected"));
    if (!firstName && !lastName && !profileUrl) return [];
    return [
      {
        first_name: firstName,
        last_name: lastName,
        profile_url: profileUrl || null,
        company,
        position,
        connected_on: connectedOn,
        show_on_page: false,
      },
    ];
  });
  return { posts, connections };
}

export function LinkedInSocialImport() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<{ posts: number; connections: number } | null>(null);
  const connections = useQuery({
    queryKey: ["linkedin-connections-admin"],
    queryFn: fetchAdminLinkedInConnections,
  });

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const exportFiles = await readLinkedInExport(files);
      if (!exportFiles.shares && !exportFiles.connections) {
        toast.error("Choose your LinkedIn ZIP or Shares.csv and Connections.csv files.");
        return;
      }
      const rows = await importRows(exportFiles);
      const db = supabase as unknown as {
        from: (table: string) => {
          upsert: (
            rows: unknown[],
            options: { onConflict: string },
          ) => Promise<{ error: { message: string } | null }>;
          insert: (rows: unknown[]) => Promise<{ error: { message: string } | null }>;
        };
      };
      if (rows.posts.length) {
        const { error } = await db
          .from("linkedin_posts")
          .upsert(rows.posts, { onConflict: "share_url" });
        if (error) throw new Error(error.message);
      }
      if (rows.connections.length) {
        const { error } = await db
          .from("linkedin_connections")
          .upsert(rows.connections, { onConflict: "profile_url" });
        if (error) throw new Error(error.message);
      }
      setSummary({ posts: rows.posts.length, connections: rows.connections.length });
      await qc.invalidateQueries();
      toast.success("LinkedIn posts and connections imported");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "LinkedIn import failed");
    } finally {
      setBusy(false);
    }
  }

  async function setPublished(row: LinkedInConnection, published: boolean) {
    const db = supabase as unknown as {
      from: (table: string) => {
        update: (value: unknown) => {
          eq: (key: string, id: string) => Promise<{ error: { message: string } | null }>;
        };
      };
    };
    const { error } = await db
      .from("linkedin_connections")
      .update({ show_on_page: published })
      .eq("id", row.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["linkedin-connections-admin"] });
    await qc.invalidateQueries({ queryKey: ["linkedin-connections"] });
    toast.success(
      published ? "Connection is visible on LinkedIn page" : "Connection hidden from LinkedIn page",
    );
  }

  return (
    <div className="mt-8 space-y-6 rounded-2xl border border-border p-5">
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <Linkedin className="h-4 w-4" /> LinkedIn posts and network
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Import the Shares.csv / Posts.csv and Connections.csv files from your LinkedIn data
          export. Public posts are eligible for display. Connections are private on this portfolio
          until you turn on their individual visibility switch below.
        </p>
      </div>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border p-4 hover:bg-secondary/40">
        <Upload className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm">{busy ? "Importing…" : "Choose LinkedIn ZIP or CSV files"}</span>
        <input
          type="file"
          multiple
          accept=".zip,.csv"
          disabled={busy}
          className="hidden"
          onChange={(event) => {
            void onPick(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      {summary ? (
        <p className="text-xs text-muted-foreground">
          Imported or refreshed {summary.posts} posts and {summary.connections} connections.
        </p>
      ) : null}
      <div className="space-y-3">
        <div>
          <h4 className="font-medium">Publish connections</h4>
          <p className="text-xs text-muted-foreground">
            Only names, company, role and public profile link are shown. Contact details are not
            imported.
          </p>
        </div>
        {connections.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading imported connections…</p>
        ) : null}
        {connections.data?.length ? (
          connections.data.map((row: LinkedInConnection) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/40 p-3"
            >
              <div className="min-w-0">
                <p className="font-medium">
                  {[row.first_name, row.last_name].filter(Boolean).join(" ") ||
                    "LinkedIn connection"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {[row.position, row.company].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Label htmlFor={"connection-" + row.id} className="text-xs">
                  Show on LinkedIn page
                </Label>
                <Switch
                  id={"connection-" + row.id}
                  checked={row.show_on_page}
                  onCheckedChange={(value) => void setPublished(row, value)}
                />
              </div>
            </div>
          ))
        ) : !connections.isLoading ? (
          <p className="text-sm text-muted-foreground">No imported connections yet.</p>
        ) : null}
      </div>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Imported data is read in your browser. Emails, phone numbers, messages and other private
        fields are ignored.
      </p>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => void qc.invalidateQueries()}
      >
        Refresh imported data
      </Button>
    </div>
  );
}
