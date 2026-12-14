import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Linkedin, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toRecords } from "@/lib/linkedin-import";

type CsvRow = Record<string, string>;

const NETWORK_FILES = new Set(["connections.csv", "shares.csv", "posts.csv"]);

async function readNetworkFiles(files: FileList): Promise<Record<string, string>> {
  const found: Record<string, string> = {};
  for (const file of Array.from(files)) {
    if (file.name.toLowerCase().endsWith(".zip")) {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file);
      for (const entry of Object.values(zip.files)) {
        const name = entry.name.split("/").pop()?.toLowerCase() ?? "";
        if (!entry.dir && NETWORK_FILES.has(name)) found[name] = await entry.async("string");
      }
    } else {
      const name = file.name.toLowerCase();
      if (NETWORK_FILES.has(name)) found[name] = await file.text();
    }
  }
  return found;
}

function linkedinProfileUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    return /(^|\.)linkedin\.com$/i.test(url.hostname) ? url.toString() : "";
  } catch {
    return "";
  }
}

function parseDate(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function publicVisibility(value: string): boolean {
  const v = value.trim().toLowerCase();
  return (v.includes("public") || v.includes("anyone")) && !v.includes("connections");
}

function pick(row: CsvRow, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key.toLowerCase()];
    if (value?.trim()) return value.trim();
  }
  return "";
}

export function LinkedInNetworkImport() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [uploadSummary, setUploadSummary] = useState<string>("");

  const posts = useQuery({
    queryKey: ["linkedin-network-admin-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("linkedin_posts")
        .select("*")
        .order("posted_at", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const connections = useQuery({
    queryKey: ["linkedin-network-admin-connections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("linkedin_connections")
        .select("*")
        .order("last_name", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function importExport(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setUploadSummary("");
    try {
      const parsed = await readNetworkFiles(files);
      if (!Object.keys(parsed).length) {
        throw new Error("No Connections.csv, Shares.csv or Posts.csv was found in the selected files.");
      }

      const connectionRows = parsed["connections.csv"] ? toRecords(parsed["connections.csv"]) : [];
      const postRows = parsed["shares.csv"]
        ? toRecords(parsed["shares.csv"])
        : parsed["posts.csv"]
          ? toRecords(parsed["posts.csv"])
          : [];

      const [existingPostsResult, existingConnectionsResult] = await Promise.all([
        supabase.from("linkedin_posts").select("post_url,show_on_portfolio"),
        supabase.from("linkedin_connections").select("profile_url,show_on_portfolio"),
      ]);
      if (existingPostsResult.error) throw existingPostsResult.error;
      if (existingConnectionsResult.error) throw existingConnectionsResult.error;

      const existingPosts = new Map(
        (existingPostsResult.data ?? []).map((item) => [item.post_url, item.show_on_portfolio]),
      );
      const existingConnections = new Map(
        (existingConnectionsResult.data ?? []).map((item) => [item.profile_url, item.show_on_portfolio]),
      );

      const normalizedPosts = new Map<string, {
        post_url: string;
        commentary: string;
        posted_at: string | null;
        visibility: string;
        show_on_portfolio: boolean;
        updated_at: string;
      }>();
      for (const row of postRows) {
        const url = linkedinProfileUrl(pick(row, "sharelink", "share link", "url", "post url", "permalink"));
        if (!url) continue;
        const visibility = pick(row, "visibility");
        normalizedPosts.set(url, {
          post_url: url,
          commentary: pick(row, "sharecommentary", "share commentary", "commentary", "text", "description"),
          posted_at: parseDate(pick(row, "date", "share date", "posted date", "created date")),
          visibility,
          // Preserve the admin's visibility choice on re-import; new rows show only LinkedIn-public posts.
          show_on_portfolio: existingPosts.get(url) ?? publicVisibility(visibility),
          updated_at: new Date().toISOString(),
        });
      }

      const normalizedConnections = new Map<string, {
        profile_url: string;
        first_name: string;
        last_name: string;
        company: string;
        position: string;
        connected_on: string | null;
        show_on_portfolio: boolean;
        updated_at: string;
      }>();
      for (const row of connectionRows) {
        const url = linkedinProfileUrl(pick(row, "url", "profile url", "linkedin url"));
        if (!url) continue;
        normalizedConnections.set(url, {
          profile_url: url,
          first_name: pick(row, "first name"),
          last_name: pick(row, "last name"),
          company: pick(row, "company"),
          position: pick(row, "position"),
          connected_on: parseDate(pick(row, "connected on", "connected date"))?.slice(0, 10) ?? null,
          // Connection details are private until the owner explicitly approves each listing.
          show_on_portfolio: existingConnections.get(url) ?? false,
          updated_at: new Date().toISOString(),
        });
      }

      const postsToSave = [...normalizedPosts.values()];
      const connectionsToSave = [...normalizedConnections.values()];
      if (postsToSave.length) {
        const { error } = await supabase.from("linkedin_posts").upsert(postsToSave, { onConflict: "post_url" });
        if (error) throw error;
      }
      if (connectionsToSave.length) {
        const { error } = await supabase
          .from("linkedin_connections")
          .upsert(connectionsToSave, { onConflict: "profile_url" });
        if (error) throw error;
      }

      setUploadSummary(
        `Imported ${postsToSave.length} post(s) and ${connectionsToSave.length} connection(s). Public posts were enabled only when the LinkedIn export marked them Public/Anyone. Connections remain hidden until you approve them below.`,
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["linkedin-network-admin-posts"] }),
        qc.invalidateQueries({ queryKey: ["linkedin-network-admin-connections"] }),
        qc.invalidateQueries({ queryKey: ["linkedin-posts-public"] }),
        qc.invalidateQueries({ queryKey: ["linkedin-connections-public"] }),
      ]);
      toast.success("LinkedIn posts and connections imported");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "LinkedIn import failed");
    } finally {
      setBusy(false);
    }
  }

  async function setVisibility(
    table: "linkedin_posts" | "linkedin_connections",
    id: string,
    show: boolean,
  ) {
    const { error } = await supabase
      .from(table)
      .update({ show_on_portfolio: show, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["linkedin-network-admin-posts"] });
    await qc.invalidateQueries({ queryKey: ["linkedin-network-admin-connections"] });
    await qc.invalidateQueries({ queryKey: ["linkedin-posts-public"] });
    await qc.invalidateQueries({ queryKey: ["linkedin-connections-public"] });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border p-5 text-sm text-muted-foreground">
        <p className="mb-2 flex items-center gap-2 font-medium text-foreground">
          <Linkedin className="h-4 w-4" /> Import LinkedIn posts and first-degree connections
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>On LinkedIn, open Settings &amp; Privacy → Data privacy → Download your data.</li>
          <li>Request an archive that includes Shares and Connections.</li>
          <li>Choose the ZIP below. The files are parsed in your browser and only the listed fields are saved.</li>
        </ol>
        <p className="mt-3 text-xs">
          Email addresses, phone numbers, messages and other private columns are not read or stored. Imported connections are hidden by default. Only publish a person's name and public profile URL when you have permission to feature them.
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border p-5 hover:bg-secondary/40">
        <Upload className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm">{busy ? "Importing…" : "Choose LinkedIn ZIP, Shares.csv or Connections.csv"}</span>
        <input
          className="hidden"
          type="file"
          accept=".zip,.csv"
          multiple
          disabled={busy}
          onChange={(event) => {
            void importExport(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      {uploadSummary ? <p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">{uploadSummary}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">Post visibility</h3>
            <p className="text-xs text-muted-foreground">Only approved posts appear on /linkedin/.</p>
          </div>
          {posts.isError ? <p className="text-sm text-destructive">Apply the included SQL migration first, then reload this tab.</p> : null}
          <div className="max-h-[28rem] space-y-2 overflow-auto pr-1">
            {(posts.data ?? []).map((post) => (
              <div key={post.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm">{post.commentary || "LinkedIn post"}</p>
                  <a className="mt-1 inline-flex items-center gap-1 text-xs text-link hover:underline" href={post.post_url} target="_blank" rel="noreferrer">Open post <ArrowUpRight className="h-3 w-3" /></a>
                </div>
                <Switch checked={post.show_on_portfolio} onCheckedChange={(value) => void setVisibility("linkedin_posts", post.id, value)} aria-label={`Show post ${post.id} on portfolio`} />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">Connection visibility</h3>
            <p className="text-xs text-muted-foreground">Connections remain private until you switch them on individually.</p>
          </div>
          {connections.isError ? <p className="text-sm text-destructive">Apply the included SQL migration first, then reload this tab.</p> : null}
          <div className="max-h-[28rem] space-y-2 overflow-auto pr-1">
            {(connections.data ?? []).map((person) => (
              <div key={person.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{[person.first_name, person.last_name].filter(Boolean).join(" ") || "LinkedIn connection"}</p>
                  <p className="text-xs text-muted-foreground">{[person.position, person.company].filter(Boolean).join(" · ")}</p>
                  <a className="mt-1 inline-flex items-center gap-1 text-xs text-link hover:underline" href={person.profile_url} target="_blank" rel="noreferrer">Public profile <ArrowUpRight className="h-3 w-3" /></a>
                </div>
                <Switch checked={person.show_on_portfolio} onCheckedChange={(value) => void setVisibility("linkedin_connections", person.id, value)} aria-label={`Show ${person.first_name} ${person.last_name} on portfolio`} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
