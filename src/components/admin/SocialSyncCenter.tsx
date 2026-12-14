import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, Clock3, Github, Linkedin, LoaderCircle, RefreshCw, Unplug } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useAuth";

type Preferences = {
  auto_sync_enabled: boolean;
  sync_interval: "manual" | "24h";
  publish_mode: "auto" | "review";
  sync_github_enabled: boolean;
  sync_github_profile: boolean;
  sync_github_repositories: boolean;
  sync_linkedin_enabled: boolean;
  sync_linkedin_profile: boolean;
  auto_publish_github_profile: boolean;
  auto_publish_github_repositories: boolean;
  auto_publish_linkedin_profile: boolean;
};
type Integration = {
  provider: "github" | "linkedin";
  enabled: boolean;
  account_name: string | null;
  profile_url: string | null;
  profile_picture_url: string | null;
  connected_at: string | null;
  token_expires_at: string | null;
  last_sync_at: string | null;
  last_sync_status: string | null;
  last_sync_error: string | null;
};
type ImportRow = {
  id: string;
  provider: string;
  record_type: string;
  title: string;
  source_url: string | null;
  status: string;
  last_synced_at: string;
  payload: Record<string, unknown>;
};
type SyncState = {
  preferences: Preferences;
  integrations: Integration[];
  runs: { id: string; provider: string; run_type: string; status: string; started_at: string; imported_count: number; published_count: number; message: string | null }[];
  imports: ImportRow[];
  linkedinConfigured: boolean;
  linkedinVaultReady: boolean;
  redirectUri: string;
};

const defaultPreferences: Preferences = {
  auto_sync_enabled: true,
  sync_interval: "24h",
  publish_mode: "auto",
  sync_github_enabled: true,
  sync_github_profile: true,
  sync_github_repositories: true,
  sync_linkedin_enabled: true,
  sync_linkedin_profile: true,
  auto_publish_github_profile: true,
  auto_publish_github_repositories: true,
  auto_publish_linkedin_profile: true,
};

function dateLabel(value: string | null | undefined): string {
  if (!value) return "Not yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function StatusPill({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "not connected").toLowerCase();
  const good = ["completed", "connected", "ready"].includes(normalized);
  const bad = ["failed", "error"].includes(normalized);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-medium">
      {bad ? <CircleAlert className="h-3 w-3 text-destructive" /> : good ? <CheckCircle2 className="h-3 w-3 text-primary" /> : <Clock3 className="h-3 w-3 text-muted-foreground" />}
      {status || "Not connected"}
    </span>
  );
}

export function SocialSyncCenter() {
  const { session } = useSession();
  const [data, setData] = useState<SyncState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const callbackHandled = useRef(false);

  const request = async (payload?: Record<string, unknown>) => {
    if (!session?.access_token) throw new Error("Your admin session has expired. Sign in again.");
    const response = await fetch("/api/social-sync", payload ? {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(payload),
    } : {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Social sync request failed.");
    return result;
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const next = await request();
      setData({
        preferences: { ...defaultPreferences, ...(next.preferences ?? {}) },
        integrations: next.integrations ?? [],
        runs: next.runs ?? [],
        imports: next.imports ?? [],
        linkedinConfigured: Boolean(next.linkedinConfigured),
        linkedinVaultReady: Boolean(next.linkedinVaultReady),
        redirectUri: String(next.redirectUri ?? ""),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load integration settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.access_token) void refresh();
    // Refresh is intentionally tied to the active admin session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const providerError = params.get("error");
    if (providerError && !callbackHandled.current) {
      callbackHandled.current = true;
      toast.error(params.get("error_description") || "LinkedIn authorization was cancelled.");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    if (!code || !state || !session?.access_token || callbackHandled.current) return;
    callbackHandled.current = true;
    setBusy("linkedin-callback");
    void request({ action: "linkedin_callback", code, state })
      .then((result) => {
        toast.success(`LinkedIn connected: ${result.result?.account || "account linked"}`);
        window.history.replaceState({}, "", window.location.pathname);
        return refresh();
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : "LinkedIn connection failed.");
        window.history.replaceState({}, "", window.location.pathname);
      })
      .finally(() => setBusy(""));
    // OAuth callback is processed only once per page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token]);

  const integration = (provider: "github" | "linkedin") => data?.integrations.find((row) => row.provider === provider);
  const act = async (key: string, payload: Record<string, unknown>, success?: string) => {
    setBusy(key);
    try {
      await request(payload);
      if (success) toast.success(success);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The operation failed.");
    } finally {
      setBusy("");
    }
  };
  const savePreference = async (key: keyof Preferences, value: boolean | "24h" | "manual" | "auto" | "review") => {
    if (!data) return;
    const previous = data.preferences;
    const next = { ...previous, [key]: value };
    setData({ ...data, preferences: next });
    try {
      await request({ action: "save_preferences", preferences: { [key]: value } });
      toast.success("Sync preference saved");
    } catch (error) {
      setData((current) => current ? { ...current, preferences: previous } : current);
      toast.error(error instanceof Error ? error.message : "Could not save preference.");
    }
  };
  const connectLinkedIn = async () => {
    setBusy("linkedin-connect");
    try {
      const result = await request({ action: "linkedin_start" });
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start LinkedIn connection.");
      setBusy("");
    }
  };

  if (loading && !data) {
    return <div className="portfolio-admin-state"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading integrations and sync settings…</div>;
  }
  if (!data) {
    return <div className="portfolio-admin-state" role="alert">Sync settings could not be loaded. <Button size="sm" variant="secondary" onClick={() => void refresh()}>Retry</Button></div>;
  }

  const p = data.preferences;
  const github = integration("github");
  const linkedin = integration("linkedin");
  const toggle = (key: keyof Preferences, label: string, description?: string) => (
    <div key={key} className="flex items-start justify-between gap-4 rounded-xl border border-border/70 p-3">
      <div className="min-w-0">
        <Label htmlFor={key} className="text-sm font-medium">{label}</Label>
        {description ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      <Switch id={key} checked={Boolean(p[key])} onCheckedChange={(checked) => void savePreference(key, checked)} />
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="portfolio-admin-card card-surface space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">Connected accounts</h3>
            <p className="mt-1 text-sm text-muted-foreground">External accounts are data sources. Supabase holds the imported records and Admin controls what becomes public.</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold"><Github className="h-5 w-5" /> GitHub</span>
              <StatusPill status={github?.last_sync_status || (github?.enabled ? "Ready to sync" : "Disabled")} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{github?.account_name ? `Connected public profile @${github.account_name}` : "Public profile sync uses the GitHub URL in your Profile settings."}</p>
            {github?.last_sync_at ? <p className="mt-1 text-xs text-muted-foreground">Last sync: {dateLabel(github.last_sync_at)}</p> : null}
            {github?.last_sync_error ? <p className="mt-2 text-xs text-destructive">{github.last_sync_error}</p> : null}
            <Button className="mt-4 w-full" size="sm" variant="secondary" disabled={busy === "github-sync" || !p.sync_github_enabled}
              onClick={() => void act("github-sync", { action: "sync", provider: "github" }, "GitHub sync finished")}>
              {busy === "github-sync" ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Sync GitHub now
            </Button>
          </div>

          <div className="rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold"><Linkedin className="h-5 w-5" /> LinkedIn</span>
              <StatusPill status={linkedin?.enabled ? (linkedin.last_sync_status || "Connected") : "Not connected"} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {linkedin?.account_name
                ? `Connected as ${linkedin.account_name}`
                : !data.linkedinConfigured
                  ? "Add the LinkedIn Client ID and Client Secret in Vercel to enable OAuth."
                  : !data.linkedinVaultReady
                    ? "OAuth credentials are configured, but the server-side Supabase service-role key is missing for this environment. Add SUPABASE_SERVICE_ROLE_KEY to Vercel Preview before connecting."
                    : "LinkedIn OAuth is configured. Connect your account to authorize the basic profile sync."}
            </p>
            {linkedin?.last_sync_at ? <p className="mt-1 text-xs text-muted-foreground">Last sync: {dateLabel(linkedin.last_sync_at)}</p> : null}
            {linkedin?.last_sync_error ? <p className="mt-2 text-xs text-destructive">{linkedin.last_sync_error}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              {!linkedin?.enabled ? null : (
                <Button size="sm" className="flex-1" variant="secondary" disabled={busy === "linkedin-sync" || !p.sync_linkedin_enabled}
                  onClick={() => void act("linkedin-sync", { action: "sync", provider: "linkedin" }, "LinkedIn sync finished")}>
                  {busy === "linkedin-sync" ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Sync now
                </Button>
              )}
              <Button size="sm" className="flex-1" variant={linkedin?.enabled ? "outline" : "default"}
                disabled={!data.linkedinConfigured || !data.linkedinVaultReady || busy === "linkedin-connect"}
                onClick={() => void connectLinkedIn()}>
                {busy === "linkedin-connect" ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Linkedin className="mr-2 h-4 w-4" />}
                {linkedin?.enabled ? "Reconnect LinkedIn" : "Connect LinkedIn"}
              </Button>
              {linkedin?.enabled ? (
                <Button size="sm" variant="outline" disabled={busy === "linkedin-disconnect"}
                  onClick={() => {
                    if (window.confirm("Disconnect LinkedIn? Imported records will be kept.")) {
                      void act("linkedin-disconnect", { action: "disconnect_linkedin" }, "LinkedIn disconnected");
                    }
                  }}>
                  <Unplug className="mr-1.5 h-4 w-4" /> Disconnect
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-dashed border-border p-3">
          <p className="text-xs font-medium">LinkedIn Authorized Redirect URL</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all text-xs">{data.redirectUri}</code>
            <Button size="sm" variant="outline" onClick={() => {
              void navigator.clipboard?.writeText(data.redirectUri).then(() => toast.success("Redirect URL copied")).catch(() => toast.error("Could not copy. Select the URL to copy it."));
            }}>Copy URL</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Add this exact URL to the LinkedIn app under Auth → Authorized redirect URLs.</p>
        </div>
      </section>

      <section className="portfolio-admin-card card-surface space-y-4">
        <div>
          <h3 className="font-semibold">Synchronization preferences</h3>
          <p className="mt-1 text-sm text-muted-foreground">Choose which source categories are refreshed and how imports are published.</p>
        </div>
        {toggle("auto_sync_enabled", "Enable automatic sync", "Scheduled sync runs once daily in the production deployment.")}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm">
            <span className="font-medium">Sync frequency</span>
            <select className="h-10 w-full rounded-md border border-input bg-background px-3" value={p.sync_interval}
              onChange={(event) => void savePreference("sync_interval", event.target.value as "manual" | "24h")}>
              <option value="24h">Every 24 hours</option><option value="manual">Manual only</option>
            </select>
          </label>
          <label className="space-y-2 text-sm">
            <span className="font-medium">Publishing policy</span>
            <select className="h-10 w-full rounded-md border border-input bg-background px-3" value={p.publish_mode}
              onChange={(event) => void savePreference("publish_mode", event.target.value as "auto" | "review")}>
              <option value="auto">Auto-publish approved categories</option><option value="review">Review imports before publishing</option>
            </select>
          </label>
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">GitHub data</h4>
          {toggle("sync_github_enabled", "Enable GitHub sync", "Reads public GitHub data only; private repositories are not accessed.")}
          {toggle("sync_github_profile", "Import GitHub profile", "Imports public display name, bio and avatar. Existing manually maintained profile fields are preserved.")}
          {toggle("sync_github_repositories", "Import public repositories", "Imports every public repository, including forks and archived repositories, with descriptions, repository/homepage links, primary programming language and topics.")}
          {toggle("auto_publish_github_profile", "Auto-publish GitHub profile", "Only fills empty profile fields; existing manual content is preserved.")}
          {toggle("auto_publish_github_repositories", "Auto-import repositories into Projects", "New repository records are added to Admin but remain hidden from the homepage until you enable Show on homepage.")}
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">LinkedIn data</h4>
          {toggle("sync_linkedin_enabled", "Enable LinkedIn sync", "Syncs the connected member's basic OpenID Connect profile.")}
          {toggle("sync_linkedin_profile", "Import basic LinkedIn profile", "Imports the LinkedIn member ID, name and profile picture, plus email when LinkedIn grants it.")}
          {toggle("auto_publish_linkedin_profile", "Auto-publish basic LinkedIn profile", "Only fills empty name, email and external avatar fields. Experience, education, skills, certifications and posts are not available through this OIDC product.")}
        </div>
        <p className="text-xs text-muted-foreground">When Review mode is selected, imported items wait in the queue below. Ignored items are not automatically published.</p>
      </section>

      <section className="portfolio-admin-card card-surface space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-semibold">Imported data review</h3><p className="mt-1 text-sm text-muted-foreground">Publish or ignore newly detected records.</p></div>
          <span className="rounded-full border border-border px-2.5 py-1 text-xs">{data.imports.length} awaiting review</span>
        </div>
        {data.imports.length ? data.imports.map((row) => (
          <div key={row.id} className="rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{row.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{row.provider.toUpperCase()} · {row.record_type} · updated {dateLabel(row.last_synced_at)}</p>
                {row.source_url ? <a className="mt-1 inline-block break-all text-xs text-link hover:underline" href={row.source_url} target="_blank" rel="noreferrer">Open source</a> : null}
                {row.record_type === "repository" && typeof row.payload.description === "string" && row.payload.description ? <p className="mt-2 text-xs text-muted-foreground">{row.payload.description}</p> : null}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" disabled={busy === `publish-${row.id}`} onClick={() => void act(`publish-${row.id}`, { action: "publish_import", id: row.id }, "Imported record published")}>Publish</Button>
                <Button size="sm" variant="outline" disabled={busy === `ignore-${row.id}`} onClick={() => void act(`ignore-${row.id}`, { action: "ignore_import", id: row.id }, "Import ignored")}>Ignore</Button>
              </div>
            </div>
          </div>
        )) : <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">No new items are waiting for review.</p>}
      </section>

      <section className="portfolio-admin-card card-surface space-y-3">
        <h3 className="font-semibold">Recent sync history</h3>
        {data.runs.length ? data.runs.map((run) => (
          <div key={run.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium capitalize">{run.provider}</span><StatusPill status={run.status} /><span className="text-xs text-muted-foreground">{run.run_type}</span></div>
              <p className="mt-1 text-xs text-muted-foreground">{dateLabel(run.started_at)} · {run.imported_count} imported · {run.published_count} published</p>
              {run.message ? <p className="mt-1 text-xs text-muted-foreground">{run.message}</p> : null}
            </div>
          </div>
        )) : <p className="text-sm text-muted-foreground">No sync runs yet. Start a manual sync to create the first entry.</p>}
      </section>
    </div>
  );
}
