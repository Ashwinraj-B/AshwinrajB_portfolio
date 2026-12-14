import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2 } from "lucide-react";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UploadField } from "@/components/admin/UploadField";
import { LinkedInImport } from "@/components/admin/LinkedInImport";
import { LinkedInSocialImport } from "@/components/admin/LinkedInSocialImport";
import { SocialSyncCenter } from "@/components/admin/SocialSyncCenter";
import {
  fetchAdminLinkedInApps, fetchAdminLinkedInInterests, fetchAdminLinkedInPosts,
} from "@/lib/linkedin-social";
import { BundledFilesUploader } from "@/components/admin/BundledFilesUploader";
import { useIsAdmin, useSession } from "@/hooks/useAuth";
import { CERTIFICATES_BUCKET, MEDIA_BUCKET } from "@/lib/storage";
import {
  fetchCertifications,
  fetchEducation,
  fetchExperiences,
  fetchMemorableImages,
  fetchProjects,
  fetchSettings,
  fetchSkills,
  portfolioKeys,
} from "@/lib/portfolio";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Ashwinraj B Portfolio" },
      { name: "description", content: "Edit the live portfolio content." },
      { property: "og:title", content: "Admin — Ashwinraj B Portfolio" },
      { property: "og:description", content: "Private editing dashboard for the portfolio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

type Row = Record<string, unknown> & { id: string };

function useTable(table: string, key: readonly string[], fetcher: () => Promise<Row[]>) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: key, queryFn: fetcher as () => Promise<Row[]> });
  const invalidate = () => qc.invalidateQueries({ queryKey: key });

  const save = useMutation({
    mutationFn: async (row: Row) => {
      const { id, ...rest } = row;
      const { error } = await supabase
        .from(table as never)
        .update(rest as never)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const create = useMutation({
    mutationFn: async (row: Record<string, unknown>) => {
      const { error } = await supabase.from(table as never).insert(row as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Added");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(table as never)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { query, save, create, remove };
}

type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "switch" | "list" | "file";
  /** type: "file" only — storage bucket to upload into. */
  fileBucket?: string;
  /** type: "file" only — "document" allows PDF+image, "image" allows image only. */
  fileKind?: "image" | "document";
  /** type: "file" only — row key that receives the uploaded MIME type. */
  typeKey?: string;
  /** type: "file" only — row key that receives the uploaded byte size. */
  sizeKey?: string;
};

function RowEditor({
  row,
  fields,
  onSave,
  onDelete,
}: {
  row: Row;
  fields: FieldDef[];
  onSave: (row: Row) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<Row>(row);
  useEffect(() => setDraft(row), [row]);

  return (
    <div className="portfolio-admin-card card-surface space-y-5">
      <div className="portfolio-admin-fields flex flex-col gap-5">
        {fields.map((f) => (
          <div
            key={f.key}
            className="space-y-2"
          >
            <Label htmlFor={`${row.id}-${f.key}`}>{f.label}</Label>
            {f.type === "textarea" ? (
              <Textarea
                id={`${row.id}-${f.key}`}
                rows={4}
                value={String(draft[f.key] ?? "")}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              />
            ) : f.type === "switch" ? (
              <div className="pt-1">
                <Switch
                  id={`${row.id}-${f.key}`}
                  checked={Boolean(draft[f.key])}
                  onCheckedChange={(v) => setDraft({ ...draft, [f.key]: v })}
                />
              </div>
            ) : f.type === "list" ? (
              <Input
                id={`${row.id}-${f.key}`}
                value={(draft[f.key] as string[] | undefined)?.join(", ") ?? ""}
                placeholder="Comma separated"
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    [f.key]: e.target.value
                      .split(",")
                      .map((v) => v.trim())
                      .filter(Boolean),
                  })
                }
              />
            ) : f.type === "file" ? (
              <UploadField
                bucket={f.fileBucket ?? ""}
                folder={row.id}
                kind={f.fileKind ?? "image"}
                value={String(draft[f.key] ?? "")}
                onChange={(path, meta) =>
                  setDraft({
                    ...draft,
                    [f.key]: path,
                    ...(f.typeKey ? { [f.typeKey]: meta?.type ?? "" } : {}),
                    ...(f.sizeKey ? { [f.sizeKey]: meta?.size ?? 0 } : {}),
                  })
                }
              />
            ) : (
              <Input
                id={`${row.id}-${f.key}`}
                type={f.type === "number" ? "number" : "text"}
                value={String(draft[f.key] ?? "")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value,
                  })
                }
              />
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => onDelete(row.id)}>
          <Trash2 className="h-4 w-4" /> Delete
        </Button>
        <Button size="sm" onClick={() => onSave(draft)}>
          <Save className="h-4 w-4" /> Save
        </Button>
      </div>
    </div>
  );
}

function CollectionEditor({
  table,
  queryKey,
  fetcher,
  fields,
  blank,
}: {
  table: string;
  queryKey: readonly string[];
  fetcher: () => Promise<unknown>;
  fields: FieldDef[];
  blank: Record<string, unknown>;
}) {
  const { query, save, create, remove } = useTable(
    table,
    queryKey,
    fetcher as () => Promise<Row[]>,
  );

  return (
    <div className="portfolio-admin-collection space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Manage records</p>
          <p className="mt-1 text-xs text-muted-foreground">Changes are reflected on the public portfolio after saving.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => create.mutate(blank)} disabled={create.isPending}>
          <Plus className="h-4 w-4" /> {create.isPending ? "Adding…" : "Add new"}
        </Button>
      </div>
      {query.isLoading ? <p className="rounded-2xl border border-border/70 p-5 text-sm text-muted-foreground">Loading records…</p> : null}
      {query.isError ? (
        <div className="portfolio-admin-state" role="alert">
          <p>{query.error instanceof Error ? query.error.message : "Records could not be loaded."}</p>
          <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>Retry</Button>
        </div>
      ) : null}
      {!query.isLoading && !query.isError && !query.data?.length ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">No records yet. Add the first one to publish it on your portfolio.</p>
      ) : null}
      {query.data?.map((row) => (
        <RowEditor
          key={row.id}
          row={row}
          fields={fields}
          onSave={(r) => save.mutate(r)}
          onDelete={(id) => remove.mutate(id)}
        />
      ))}
    </div>
  );
}

function SettingsEditor() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings });
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const current = draft ?? (data as unknown as Record<string, unknown> | null);
  const save = useMutation({
    mutationFn: async (row: Record<string, unknown>) => {
      const patch = {
        tagline: String(row.tagline ?? ""), email: String(row.email ?? ""),
        linkedin_url: String(row.linkedin_url ?? ""), github_url: String(row.github_url ?? ""),
        resume_url: String(row.resume_url ?? ""), avatar_path: String(row.avatar_path ?? ""),
        avatar_external_url: String(row.avatar_external_url ?? ""),
        about_image_path: String(row.about_image_path ?? ""), hero_image_path: String(row.hero_image_path ?? ""),
      };
      const { error } = await supabase.from("site_settings").update(patch).eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Contact and portfolio settings saved"); qc.invalidateQueries({ queryKey: portfolioKeys.settings }); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!current) return <p className="text-sm text-muted-foreground">Loading profile settings…</p>;
  const fields: { key: "tagline" | "email" | "linkedin_url" | "github_url" | "resume_url"; label: string; type?: "textarea" }[] = [
    { key: "tagline", label: "Portfolio tagline", type: "textarea" },
    { key: "email", label: "Contact email" },
    { key: "linkedin_url", label: "LinkedIn profile URL" },
    { key: "github_url", label: "GitHub profile URL" },
    { key: "resume_url", label: "Résumé URL" },
  ];
  const synced = typeof current.linkedin_imported_at === "string" ? new Date(current.linkedin_imported_at) : null;
  return (
    <div className="space-y-5">
      <section className="portfolio-admin-card card-surface space-y-4" aria-labelledby="linkedin-source-profile">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 id="linkedin-source-profile" className="font-semibold">Profile details from LinkedIn</h3><p className="mt-1 text-sm text-muted-foreground">Name, headline, location and About are read-only here. Update them on LinkedIn, then import your latest LinkedIn data export.</p></div>
          <span className="rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium">Read-only</span>
        </div>
        <div className="portfolio-admin-fields flex flex-col gap-4">
          <div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Full name</p><p className="mt-1 break-words font-medium">{String(current.full_name || "Not imported yet")}</p></div>
          <div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Location</p><p className="mt-1 break-words font-medium">{String(current.location || "Not provided")}</p></div>
          <div className=""><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Headline</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{String(current.headline || "Not imported yet")}</p></div>
          <div className=""><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">About</p><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{String(current.about || "Not imported yet")}</p></div>
        </div>
        <div className="border-t border-border/70 pt-3 text-xs text-muted-foreground">Last LinkedIn import: {synced && !Number.isNaN(synced.getTime()) ? synced.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never"}</div>
      </section>
      <section className="portfolio-admin-card card-surface space-y-4">
        <div><h3 className="font-semibold">Contact and portfolio settings</h3><p className="mt-1 text-sm text-muted-foreground">Manage only contact links, tagline, résumé and profile imagery here.</p></div>
        <div className="portfolio-admin-fields flex flex-col gap-4">
          {fields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key}>{field.label}</Label>
              {field.type === "textarea" ? <Textarea id={field.key} rows={3} value={String(current[field.key] ?? "")} onChange={(event) => setDraft({ ...current, [field.key]: event.target.value })} />
                : <Input id={field.key} value={String(current[field.key] ?? "")} onChange={(event) => setDraft({ ...current, [field.key]: event.target.value })} />}
            </div>
          ))}
        </div>
        <div className="portfolio-admin-upload-stream flex flex-col gap-5">
          {([["avatar_path","Profile photo"],["about_image_path","About portrait"],["hero_image_path","Hero background photo"]] as const).map(([key,label]) => (
            <div key={key} className="space-y-2"><Label>{label}</Label><UploadField bucket={MEDIA_BUCKET} folder="profile" value={String(current[key] ?? "")} onChange={(path) => setDraft({ ...current,[key]:path, ...(key === "avatar_path" ? { avatar_external_url: "" } : {}) })} kind="image" /></div>
          ))}
        </div>
        <div className="flex justify-end"><Button onClick={() => save.mutate(current)} disabled={save.isPending}><Save className="h-4 w-4" /> {save.isPending ? "Saving…" : "Save settings"}</Button></div>
      </section>
    </div>
  );
}

function PasswordChange() {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== confirm) {
      toast.error("The two passwords don't match");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password changed");
    setPw("");
    setConfirm("");
  }

  return (
    <form onSubmit={submit} className="portfolio-admin-card card-surface mt-6 space-y-4">
      <h3 className="text-sm font-semibold">Change password</h3>
      <div className="portfolio-admin-fields flex flex-col gap-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="secondary" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </Button>
      </div>
    </form>
  );
}

function Admin() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useSession();
  const isAdmin = useIsAdmin(user?.id);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="portfolio-admin-shell min-h-screen bg-background">
      <header className="portfolio-admin-header sticky top-0 z-40 border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-semibold">Content admin</h1>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeSwitcher />
            <Button asChild variant="ghost" size="sm">
              <Link to="/">View site</Link>
            </Button>
            <Button variant="secondary" size="sm" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="portfolio-admin-main mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-8 lg:py-10">
        {isAdmin === null ? (
          <p className="text-sm text-muted-foreground">Checking access…</p>
        ) : !isAdmin ? (
          <div className="portfolio-admin-card card-surface p-8 text-center">
            <h2 className="text-xl font-semibold">View-only access</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your account can browse the portfolio but cannot edit it. Only the owner account has
              editing rights.
            </p>
            <Button asChild className="mt-6">
              <Link to="/">Back to portfolio</Link>
            </Button>
          </div>
        ) : (
          <Tabs defaultValue={typeof window !== "undefined" && (new URLSearchParams(window.location.search).has("code") || new URLSearchParams(window.location.search).has("error")) ? "integrations" : "profile"}>
            <section className="portfolio-admin-intro">
              <span className="portfolio-admin-eyebrow">Portfolio control studio</span>
              <h2>Content management</h2>
              <p>Maintain your public profile, projects, certificates and social-profile imports from one workspace.</p>
            </section>
            <TabsList className="admin-tabs-list portfolio-admin-tabs mb-6 flex w-full flex-nowrap justify-start gap-1 overflow-x-auto">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="experience">Experience</TabsTrigger>
              <TabsTrigger value="education">Education</TabsTrigger>
              <TabsTrigger value="projects">Projects</TabsTrigger>
              <TabsTrigger value="skills">Skills</TabsTrigger>
              <TabsTrigger value="certs">Certifications</TabsTrigger>
              <TabsTrigger value="memories">Memories</TabsTrigger>
              <TabsTrigger value="linkedin">LinkedIn sync</TabsTrigger>
              <TabsTrigger value="integrations">Integrations &amp; Sync</TabsTrigger>
            </TabsList>
            <p className="portfolio-admin-guidance">Skills and certifications display every saved record. Experience, education, projects and memories use the lowest Order values for their five-item homepage highlights.</p>

            <TabsContent value="profile">
              <SettingsEditor />
              <PasswordChange />
            </TabsContent>

            <TabsContent value="experience">
              <CollectionEditor
                table="experiences"
                queryKey={portfolioKeys.experiences}
                fetcher={fetchExperiences}
                blank={{
                  role: "New role",
                  company: "Company",
                  period: "",
                  description: "",
                  sort_order: 99,
                }}
                fields={[
                  { key: "role", label: "Role" },
                  { key: "company", label: "Company" },
                  { key: "period", label: "Period" },
                  { key: "sort_order", label: "Order", type: "number" },
                  { key: "description", label: "Description", type: "textarea" },
                ]}
              />
            </TabsContent>

            <TabsContent value="education">
              <CollectionEditor
                table="education"
                queryKey={portfolioKeys.education}
                fetcher={fetchEducation}
                blank={{
                  school: "School",
                  degree: "",
                  period: "",
                  description: "",
                  sort_order: 99,
                }}
                fields={[
                  { key: "school", label: "School / institution" },
                  { key: "degree", label: "Degree / programme" },
                  { key: "period", label: "Period" },
                  { key: "sort_order", label: "Order", type: "number" },
                  { key: "description", label: "Notes", type: "textarea" },
                ]}
              />
            </TabsContent>

            <TabsContent value="memories">
              <CollectionEditor
                table="memorable_images"
                queryKey={portfolioKeys.memories}
                fetcher={fetchMemorableImages}
                blank={{ title: "New memory", caption: "", taken_on: "", sort_order: 99 }}
                fields={[
                  { key: "title", label: "Title" },
                  { key: "taken_on", label: "When (e.g. Aug 2026)" },
                  { key: "sort_order", label: "Order", type: "number" },
                  { key: "caption", label: "Caption", type: "textarea" },
                  {
                    key: "image_path",
                    label: "Photo",
                    type: "file",
                    fileBucket: MEDIA_BUCKET,
                    fileKind: "image",
                  },
                ]}
              />
            </TabsContent>

            <TabsContent value="linkedin">
              <LinkedInImport />
              <LinkedInSocialImport />

              <section className="mt-8 space-y-4 rounded-2xl border border-border p-5">
                <div>
                  <h3 className="font-semibold">Public activity posts</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Edit post text and links or switch individual imported posts on and off.
                    Only posts marked Public / Anyone and enabled below are visible to visitors.
                  </p>
                </div>
                <CollectionEditor
                  table="linkedin_posts"
                  queryKey={["linkedin-posts-admin"]}
                  fetcher={fetchAdminLinkedInPosts}
                  blank={{
                    content: "",
                    share_url: "",
                    media_url: "",
                    posted_at: "",
                    visibility: "Public",
                    show_on_page: false,
                  }}
                  fields={[
                    { key: "content", label: "Post text", type: "textarea" },
                    { key: "share_url", label: "LinkedIn post URL" },
                    { key: "media_url", label: "Public image / media URL" },
                    { key: "posted_at", label: "Posted at (date/time)" },
                    { key: "visibility", label: "Visibility (Public / Anyone / Private)" },
                    { key: "show_on_page", label: "Show on LinkedIn page", type: "switch" },
                  ]}
                />
              </section>

              <section className="mt-8 space-y-4 rounded-2xl border border-border p-5">
                <div>
                  <h3 className="font-semibold">Connected apps</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Curate the apps and tools displayed in the LinkedIn profile section. Only entries
                    switched on below are public.
                  </p>
                </div>
                <CollectionEditor
                  table="linkedin_connected_apps"
                  queryKey={["linkedin-connected-apps-admin"]}
                  fetcher={fetchAdminLinkedInApps}
                  blank={{
                    app_name: "App name",
                    description: "",
                    app_url: "",
                    logo_url: "",
                    sort_order: 99,
                    show_on_page: false,
                  }}
                  fields={[
                    { key: "app_name", label: "App name" },
                    { key: "app_url", label: "App URL" },
                    { key: "logo_url", label: "Logo image URL" },
                    { key: "sort_order", label: "Order", type: "number" },
                    { key: "show_on_page", label: "Show on LinkedIn page", type: "switch" },
                    { key: "description", label: "Description", type: "textarea" },
                  ]}
                />
              </section>

              <section className="mt-8 space-y-4 rounded-2xl border border-border p-5">
                <div>
                  <h3 className="font-semibold">Interests</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Add followed companies, groups, newsletters and schools. Use one of those four
                    category names so the public profile filters them correctly.
                  </p>
                </div>
                <CollectionEditor
                  table="linkedin_interests"
                  queryKey={["linkedin-interests-admin"]}
                  fetcher={fetchAdminLinkedInInterests}
                  blank={{
                    category: "Companies",
                    name: "Interest name",
                    description: "",
                    followers: "",
                    profile_url: "",
                    is_following: true,
                    sort_order: 99,
                    show_on_page: false,
                  }}
                  fields={[
                    { key: "category", label: "Category (Companies / Groups / Newsletters / Schools)" },
                    { key: "name", label: "Name" },
                    { key: "followers", label: "Followers / audience" },
                    { key: "profile_url", label: "Public profile URL" },
                    { key: "is_following", label: "Following", type: "switch" },
                    { key: "sort_order", label: "Order", type: "number" },
                    { key: "show_on_page", label: "Show on LinkedIn page", type: "switch" },
                    { key: "description", label: "Description", type: "textarea" },
                  ]}
                />
              </section>
            </TabsContent>

            <TabsContent value="integrations">
              <SocialSyncCenter />
            </TabsContent>

            <TabsContent value="projects">
              <CollectionEditor
                table="projects"
                queryKey={portfolioKeys.projects}
                fetcher={fetchProjects}
                blank={{ title: "New project", summary: "", tech: [], sort_order: 99, show_on_home: false, sync_locked: false }}
                fields={[
                  { key: "title", label: "Title" },
                  { key: "sort_order", label: "Order", type: "number" },
                  { key: "summary", label: "Summary", type: "textarea" },
                  { key: "tech", label: "Tech (comma separated)", type: "list" },
                  { key: "repo_url", label: "Repo URL" },
                  { key: "demo_url", label: "Demo URL" },
                  {
                    key: "image_path",
                    label: "Project cover image",
                    type: "file",
                    fileBucket: MEDIA_BUCKET,
                    fileKind: "image",
                  },
                  { key: "featured", label: "Featured", type: "switch" },
                  { key: "show_on_home", label: "Show on homepage", type: "switch" },
                  { key: "sync_locked", label: "Lock GitHub sync", type: "switch" },
                ]}
              />
            </TabsContent>

            <TabsContent value="skills">
              <CollectionEditor
                table="skills"
                queryKey={portfolioKeys.skills}
                fetcher={fetchSkills}
                blank={{ name: "New skill", category: "General", sort_order: 99 }}
                fields={[
                  { key: "name", label: "Skill" },
                  { key: "category", label: "Category" },
                  { key: "sort_order", label: "Order", type: "number" },
                ]}
              />
            </TabsContent>

            <TabsContent value="certs">
              <section className="portfolio-admin-course-note" aria-label="IIT Patna AI and Data Science course status">
                <span className="portfolio-admin-eyebrow">Public course feature</span>
                <h3>AI &amp; Data Science — IIT Patna</h3>
                <p>While the course is in progress, leave its certificate file empty. The public Certifications section will show the illustrated Ongoing card automatically. Add the issued PDF or image here when it becomes available.</p>
              </section>
              <BundledFilesUploader />
              <CollectionEditor
                table="certifications"
                queryKey={portfolioKeys.certifications}
                fetcher={fetchCertifications}
                blank={{
                  name: "New certification",
                  issuer: "",
                  year: "",
                  category: "",
                  sort_order: 99,
                }}
                fields={[
                  { key: "name", label: "Name" },
                  { key: "issuer", label: "Issuer" },
                  { key: "year", label: "Year" },
                  { key: "category", label: "Category (groups certificates, e.g. Internships)" },
                  { key: "sort_order", label: "Order", type: "number" },
                  {
                    key: "preview_path",
                    label: "Certificate preview image (optional)",
                    type: "file",
                    fileBucket: CERTIFICATES_BUCKET,
                    fileKind: "image",
                  },
                  {
                    key: "file_path",
                    label: "Certificate (PDF or image)",
                    type: "file",
                    fileBucket: CERTIFICATES_BUCKET,
                    fileKind: "document",
                    typeKey: "file_type",
                    sizeKey: "file_size",
                  },
                ]}
              />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
