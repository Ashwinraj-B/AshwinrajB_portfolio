import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

type Db = any;
const env = (key: string) => process.env[key] ?? "";
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

async function authDb(request: Request): Promise<{ db: Db; userId: string } | Response> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !env("SUPABASE_URL") || !env("SUPABASE_PUBLISHABLE_KEY")) return json({ error: "Sign in as the portfolio administrator." }, 401);

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) as unknown as Db;
  const { data: auth, error: authError } = await db.auth.getUser(token);
  if (authError || !auth?.user?.id) return json({ error: "Your session is invalid. Sign in again." }, 401);
  const { data: role, error: roleError } = await db.from("user_roles").select("role")
    .eq("user_id", auth.user.id).eq("role", "admin").maybeSingle();
  if (roleError || !role) return json({ error: "Administrator access is required." }, 403);
  return { db, userId: auth.user.id };
}

function serviceDb(): Db {
  if (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")) throw new Error("Scheduled sync requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) as unknown as Db;
}

async function prefs(db: Db): Promise<any> {
  const { data, error } = await db.from("social_sync_preferences").select("*").eq("id", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? {};
}
async function settings(db: Db): Promise<any> {
  const { data, error } = await db.from("site_settings").select("*").eq("id", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? {};
}
async function saveImport(db: Db, item: any): Promise<{ id: string; status: string }> {
  const hash = createHash("sha256").update(JSON.stringify(item.payload)).digest("hex");
  const { data: old, error: findError } = await db.from("social_imports").select("id,status")
    .eq("provider", item.provider).eq("record_type", item.record_type).eq("external_id", item.external_id).maybeSingle();
  if (findError) throw new Error(findError.message);
  if (old) {
    const { error } = await db.from("social_imports").update({
      title: item.title, source_url: item.source_url ?? null, payload: item.payload,
      content_hash: hash, last_synced_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }).eq("id", old.id);
    if (error) throw new Error(error.message);
    return { id: old.id, status: old.status };
  }
  const { data, error } = await db.from("social_imports").insert({
    ...item, source_url: item.source_url ?? null, content_hash: hash, status: "new",
  }).select("id,status").single();
  if (error) throw new Error(error.message);
  return data;
}
async function markImport(db: Db, id: string, status: "published" | "ignored"): Promise<void> {
  const { error } = await db.from("social_imports").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
}
async function startRun(db: Db, provider: string, type: string): Promise<string> {
  const { data, error } = await db.from("social_sync_runs").insert({ provider, run_type: type, status: "running" })
    .select("id").single();
  if (error) throw new Error(error.message);
  return data.id;
}
async function finishRun(db: Db, id: string, status: string, imported: number, published: number, message: string): Promise<void> {
  await db.from("social_sync_runs").update({
    status, finished_at: new Date().toISOString(), imported_count: imported, published_count: published, message: message.slice(0, 500),
  }).eq("id", id);
}
async function updateIntegration(db: Db, provider: string, patch: Record<string, unknown>): Promise<void> {
  const { error } = await db.from("social_integrations").upsert({ provider, ...patch, updated_at: new Date().toISOString() }, { onConflict: "provider" });
  if (error) throw new Error(error.message);
}
function githubUsername(url: string): string {
  return url.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]+)/i)?.[1] ?? "Ashwinraj-B";
}
async function publishGithubProfile(db: Db, profile: any): Promise<void> {
  const current = await settings(db);
  const patch: Record<string, unknown> = {};
  if (!String(current.full_name ?? "").trim() && profile.name) patch.full_name = profile.name;
  if (!String(current.tagline ?? "").trim() && profile.bio) patch.tagline = profile.bio;
  if (!String(current.github_url ?? "").trim() && profile.html_url) patch.github_url = profile.html_url;
  if (!String(current.avatar_path ?? "").trim() && !String(current.avatar_external_url ?? "").trim() && profile.avatar_url) patch.avatar_external_url = profile.avatar_url;
  if (Object.keys(patch).length) {
    const { error } = await db.from("site_settings").update(patch).eq("id", true);
    if (error) throw new Error(error.message);
  }
}
async function publishLinkedInProfile(db: Db, profile: any): Promise<void> {
  const current = await settings(db);
  const patch: Record<string, unknown> = {};
  if (!String(current.full_name ?? "").trim() && profile.name) patch.full_name = profile.name;
  if (!String(current.email ?? "").trim() && profile.email) patch.email = profile.email;
  if (!String(current.avatar_path ?? "").trim() && !String(current.avatar_external_url ?? "").trim() && profile.picture) patch.avatar_external_url = profile.picture;
  if (Object.keys(patch).length) {
    const { error } = await db.from("site_settings").update(patch).eq("id", true);
    if (error) throw new Error(error.message);
  }
}
async function publishGithubRepo(db: Db, repo: any): Promise<void> {
  const externalId = String(repo.id);
  const repoUrl = String(repo.html_url ?? "");
  const { data: sourceRow, error: sourceError } = await db.from("projects").select("*")
    .eq("source_provider", "github").eq("source_external_id", externalId).maybeSingle();
  if (sourceError) throw new Error(sourceError.message);
  let current = sourceRow;
  if (!current) {
    const match = await db.from("projects").select("*").eq("repo_url", repoUrl).maybeSingle();
    if (match.error) throw new Error(match.error.message);
    current = match.data;
  }
  const source = { source_provider: "github", source_external_id: externalId, source_synced_at: new Date().toISOString() };
  if (current && !current.source_provider) {
    // Match existing curated project but never replace its manually written content.
    const { error } = await db.from("projects").update({ ...source, sync_locked: true }).eq("id", current.id);
    if (error) throw new Error(error.message);
    return;
  }
  if (current) {
    const patch: Record<string, unknown> = { ...source };
    if (!current.sync_locked) Object.assign(patch, {
      title: repo.name, summary: repo.description?.trim() || "Open-source project on GitHub.",
      tech: Array.from(new Set([repo.language, ...(repo.topics ?? [])].filter(Boolean))).slice(0, 10),
      repo_url: repoUrl, demo_url: repo.homepage ?? "",
    });
    const { error } = await db.from("projects").update(patch).eq("id", current.id);
    if (error) throw new Error(error.message);
    return;
  }
  const { data: ordered, error: orderError } = await db.from("projects").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  if (orderError) throw new Error(orderError.message);
  const { error } = await db.from("projects").insert({
    title: repo.name, summary: repo.description?.trim() || "Open-source project on GitHub.",
    tech: Array.from(new Set([repo.language, ...(repo.topics ?? [])].filter(Boolean))).slice(0, 10),
    repo_url: repoUrl, demo_url: repo.homepage ?? "", featured: false,
    sort_order: Math.max(999, Number(ordered?.[0]?.sort_order ?? 0) + 1),
    show_on_home: false, source_provider: "github", source_external_id: externalId,
    source_synced_at: new Date().toISOString(), sync_locked: false,
  });
  if (error) throw new Error(error.message);
}

function githubApiError(response: Response, resource: string): Error {
  const remaining = response.headers.get("x-ratelimit-remaining");
  const resetAt = Number(response.headers.get("x-ratelimit-reset") ?? 0);
  if (response.status === 429 || (response.status === 403 && remaining === "0")) {
    const reset = resetAt ? new Date(resetAt * 1000).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "later";
    return new Error(`GitHub's public API rate limit was reached while reading ${resource}. Try again after ${reset}.`);
  }
  return new Error(`GitHub ${resource} API returned ${response.status}.`);
}

async function fetchGithubPublicRepositories(username: string, headers: Record<string, string>): Promise<{ repos: any[]; truncated: boolean }> {
  const repos: any[] = [];
  const maxPages = 20; // Up to 2,000 public repositories per sync.
  for (let page = 1; page <= maxPages; page++) {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&page=${page}`,
      { headers },
    );
    if (!response.ok) throw githubApiError(response, "repositories");
    const batch = await response.json() as any[];
    repos.push(...batch);
    const hasNext = /<[^>]+>;\\s*rel="?next"?/.test(response.headers.get("link") ?? "");
    if (!hasNext && batch.length < 100) return { repos, truncated: false };
    if (!hasNext && batch.length === 100) continue;
  }
  return { repos, truncated: true };
}

export async function runGithubSync(db: Db, runType = "manual"): Promise<any> {
  const pref = await prefs(db);
  if (!pref.sync_github_enabled) return { skipped: true, message: "GitHub sync is disabled." };
  const runId = await startRun(db, "github", runType);
  let imported = 0, published = 0;
  try {
    const profileSettings = await settings(db);
    const username = githubUsername(String(profileSettings.github_url ?? ""));
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "AshwinrajB-Portfolio-Sync",
    };
    const profileResponse = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
    if (!profileResponse.ok) throw githubApiError(profileResponse, "profile");
    const profile = await profileResponse.json() as any;

    if (pref.sync_github_profile) {
      const saved = await saveImport(db, {
        provider: "github", record_type: "profile", external_id: String(profile.id),
        title: profile.name || profile.login, source_url: profile.html_url, payload: profile,
      });
      imported++;
      if (pref.publish_mode === "auto" && pref.auto_publish_github_profile && saved.status !== "ignored") {
        await publishGithubProfile(db, profile);
        await markImport(db, saved.id, "published");
        published++;
      }
    }

    let repositoryCount = 0;
    let truncated = false;
    if (pref.sync_github_repositories) {
      const result = await fetchGithubPublicRepositories(username, headers);
      truncated = result.truncated;
      // Only original, active repositories are treated as portfolio projects. Forks,
      // archived repositories and the profile-README repository remain outside Projects.
      const repos = result.repos.filter((repo) =>
        !repo.fork && !repo.archived && String(repo.name).toLowerCase() !== username.toLowerCase(),
      );
      repositoryCount = repos.length;
      for (const repo of repos) {
        const saved = await saveImport(db, {
          provider: "github", record_type: "repository", external_id: String(repo.id),
          title: repo.name, source_url: repo.html_url, payload: repo,
        });
        imported++;
        if (pref.publish_mode === "auto" && pref.auto_publish_github_repositories && saved.status !== "ignored") {
          await publishGithubRepo(db, repo);
          await markImport(db, saved.id, "published");
          published++;
        }
      }
    }

    const status = truncated ? "partial" : "completed";
    const message = truncated
      ? `Synced GitHub @${profile.login} and ${repositoryCount} eligible public repositories. The 2,000-repository safety limit was reached; run sync again after reviewing the account's repository count.`
      : `Synced GitHub @${profile.login}, including ${repositoryCount} eligible public repositories with descriptions, links, primary language and topics.`;
    await updateIntegration(db, "github", {
      enabled: true, account_name: profile.login, profile_url: profile.html_url,
      last_sync_at: new Date().toISOString(), last_sync_status: status, last_sync_error: null,
    });
    await finishRun(db, runId, status, imported, published, message);
    return { provider: "github", imported, published, repositories: repositoryCount, account: profile.login, partial: truncated, message };
  } catch (error) {
    const message = error instanceof Error ? error.message : "GitHub sync failed.";
    await updateIntegration(db, "github", { enabled: true, last_sync_at: new Date().toISOString(), last_sync_status: "failed", last_sync_error: message });
    await finishRun(db, runId, "failed", imported, published, message);
    throw error;
  }
}

function signState(userId: string, origin: string, redirectUri: string): string {
  const secret = env("SOCIAL_SYNC_STATE_SECRET");
  if (!secret) throw new Error("SOCIAL_SYNC_STATE_SECRET is not configured.");
  const data = Buffer.from(JSON.stringify({ userId, origin, redirectUri, iat: Date.now(), nonce: randomBytes(16).toString("hex") })).toString("base64url");
  return `${data}.${createHmac("sha256", secret).update(data).digest("base64url")}`;
}
function verifyState(state: string, userId: string, origin: string): string {
  const secret = env("SOCIAL_SYNC_STATE_SECRET");
  if (!secret) throw new Error("SOCIAL_SYNC_STATE_SECRET is not configured.");
  const [payload, signature, extra] = state.split(".");
  if (!payload || !signature || extra) throw new Error("Invalid LinkedIn OAuth state.");
  const expected = createHmac("sha256", secret).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("LinkedIn OAuth state verification failed.");
  const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  if (data.userId !== userId || data.origin !== origin) throw new Error("LinkedIn OAuth state belongs to another session or site.");
  if (typeof data.nonce !== "string" || data.nonce.length < 16) throw new Error("LinkedIn OAuth state is missing its nonce.");
  if (Date.now() - Number(data.iat) > 600_000 || Number(data.iat) > Date.now() + 30_000) throw new Error("LinkedIn authorization expired. Start again.");
  const target = new URL(data.redirectUri);
  if (target.origin !== origin || target.pathname !== "/admin") throw new Error("LinkedIn redirect URI is invalid.");
  return target.toString();
}
function linkedInStart(userId: string, request: Request): { authorizationUrl: string; redirectUri: string } {
  if (!env("LINKEDIN_CLIENT_ID") || !env("LINKEDIN_CLIENT_SECRET")) throw new Error("Add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in Vercel first.");
  const origin = new URL(request.url).origin;
  const redirectUri = new URL("/admin", origin).toString();
  const query = new URLSearchParams({
    response_type: "code", client_id: env("LINKEDIN_CLIENT_ID"), redirect_uri: redirectUri,
    state: signState(userId, origin, redirectUri), scope: "openid profile email",
  });
  return { authorizationUrl: `https://www.linkedin.com/oauth/v2/authorization?${query.toString()}`, redirectUri };
}
async function getLinkedInUserInfo(accessToken: string): Promise<any> {
  if (!accessToken) throw new Error("LinkedIn did not provide an access token. Reconnect your account.");
  const response = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`LinkedIn userinfo API returned ${response.status}. Reconnect if the token expired.`);
  const profile = await response.json() as any;
  if (!profile?.sub) throw new Error("LinkedIn did not return a member identifier. Check the OIDC product and permissions.");
  return profile;
}

async function persistLinkedInCredentials(db: Db, tokenPayload: any, profile: any, profileUrl: string): Promise<void> {
  const expiresIn = Number(tokenPayload.expires_in);
  const expiresAt = Number.isFinite(expiresIn) && expiresIn > 0
    ? new Date(Date.now() + expiresIn * 1000).toISOString()
    : null;
  const grantedScopes = typeof tokenPayload.scope === "string"
    ? tokenPayload.scope.split(/[\\s,]+/).filter(Boolean)
    : ["openid", "profile", "email"];
  const { error } = await db.rpc("social_sync_store_token", {
    p_provider: "linkedin",
    p_token_payload: JSON.stringify(tokenPayload),
    p_account_id: String(profile.sub),
    p_account_name: String(profile.name ?? profile.email ?? "LinkedIn member"),
    p_profile_url: profileUrl || "",
    p_profile_picture_url: String(profile.picture ?? ""),
    p_scopes: grantedScopes,
    p_expires_at: expiresAt,
  });
  if (error) throw new Error(error.message);
}

async function refreshLinkedInToken(tokenPayload: any): Promise<any> {
  const refreshToken = String(tokenPayload.refresh_token ?? "");
  if (!refreshToken) {
    throw new Error("LinkedIn access token expired. This app was not issued a refresh token; reconnect LinkedIn from Admin → Integrations & Sync.");
  }
  if (!env("LINKEDIN_CLIENT_ID") || !env("LINKEDIN_CLIENT_SECRET")) {
    throw new Error("LinkedIn OAuth credentials are not configured on the server.");
  }
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: env("LINKEDIN_CLIENT_ID"),
    client_secret: env("LINKEDIN_CLIENT_SECRET"),
  });
  const response = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: body.toString(),
  });
  let refreshed: any;
  try { refreshed = await response.json(); } catch { refreshed = {}; }
  if (!response.ok || !refreshed.access_token) {
    const reason = String(refreshed.error_description ?? refreshed.error ?? "refresh was rejected");
    throw new Error(`LinkedIn token refresh failed (${response.status}: ${reason}). Reconnect your account.`);
  }
  // Preserve the original refresh token when the provider rotates only the access token.
  return { ...tokenPayload, ...refreshed, refresh_token: refreshed.refresh_token || refreshToken };
}
async function storeLinkedInProfile(db: Db, profile: any, pref: any, profileUrl: string): Promise<{ id: string; published: boolean }> {
  const saved = await saveImport(db, {
    provider: "linkedin", record_type: "profile", external_id: String(profile.sub),
    title: profile.name || profile.email || "LinkedIn member", source_url: profileUrl || null,
    payload: {
      sub: profile.sub, name: profile.name ?? "", given_name: profile.given_name ?? "",
      family_name: profile.family_name ?? "", picture: profile.picture ?? "",
      email: profile.email ?? "", email_verified: Boolean(profile.email_verified), locale: profile.locale ?? null,
    },
  });
  const publish = pref.publish_mode === "auto" && pref.auto_publish_linkedin_profile && saved.status !== "ignored";
  if (publish) {
    const current = await settings(db);
    const patch: Record<string, unknown> = {};
    if (!String(current.full_name ?? "").trim() && profile.name) patch.full_name = profile.name;
    if (!String(current.email ?? "").trim() && profile.email) patch.email = profile.email;
    if (!String(current.avatar_path ?? "").trim() && !String(current.avatar_external_url ?? "").trim() && profile.picture) patch.avatar_external_url = profile.picture;
    if (Object.keys(patch).length) {
      const { error } = await db.from("site_settings").update(patch).eq("id", true);
      if (error) throw new Error(error.message);
    }
    await markImport(db, saved.id, "published");
  }
  return { id: saved.id, published: publish };
}

export async function runLinkedInSync(db: Db, runType = "manual"): Promise<any> {
  const pref = await prefs(db);
  if (!pref.sync_linkedin_enabled) return { skipped: true, message: "LinkedIn sync is disabled." };
  const runId = await startRun(db, "linkedin", runType);
  try {
    const { data, error } = await db.rpc("social_sync_get_token", { p_provider: "linkedin" });
    if (error) throw new Error(error.message);
    const tokenRow = Array.isArray(data) ? data[0] : data;
    if (!tokenRow?.token_payload) throw new Error("Connect LinkedIn from Admin → Integrations & Sync first.");
    if (tokenRow.token_expires_at && new Date(tokenRow.token_expires_at).getTime() <= Date.now()) throw new Error("LinkedIn token expired. Reconnect your account.");
    let tokenPayload: any;
    try { tokenPayload = JSON.parse(tokenRow.token_payload); }
    catch { throw new Error("The stored LinkedIn credential is invalid. Disconnect and reconnect LinkedIn."); }
    const expired = tokenRow.token_expires_at && new Date(tokenRow.token_expires_at).getTime() <= Date.now();
    const refreshed = Boolean(expired);
    if (expired) tokenPayload = await refreshLinkedInToken(tokenPayload);
    const profile = await getLinkedInUserInfo(String(tokenPayload.access_token ?? ""));
    const site = await settings(db);
    if (refreshed) await persistLinkedInCredentials(db, tokenPayload, profile, String(site.linkedin_url ?? ""));
    const saved = pref.sync_linkedin_profile ? await storeLinkedInProfile(db, profile, pref, String(site.linkedin_url ?? "")) : null;
    const imported = saved ? 1 : 0, published = saved?.published ? 1 : 0;
    await updateIntegration(db, "linkedin", {
      enabled: true, account_id: String(profile.sub ?? ""), account_name: String(profile.name ?? profile.email ?? "LinkedIn member"),
      profile_picture_url: String(profile.picture ?? ""), scopes: ["openid", "profile", "email"],
      last_sync_at: new Date().toISOString(), last_sync_status: "completed", last_sync_error: null,
    });
    const message = refreshed
      ? "Synced LinkedIn OIDC identity and refreshed the access token. OIDC provides basic identity fields only; detailed profile sections remain in the ZIP/CSV importer."
      : "Synced LinkedIn OIDC identity. OIDC provides basic identity fields only; detailed profile sections remain in the ZIP/CSV importer.";
    await finishRun(db, runId, "completed", imported, published, message);
    return { provider: "linkedin", imported, published, account: profile.name ?? profile.email, refreshed };
  } catch (error) {
    const message = error instanceof Error ? error.message : "LinkedIn sync failed.";
    await updateIntegration(db, "linkedin", { enabled: true, last_sync_at: new Date().toISOString(), last_sync_status: "failed", last_sync_error: message });
    await finishRun(db, runId, "failed", 0, 0, message);
    throw error;
  }
}
async function completeLinkedInOAuth(db: Db, userId: string, request: Request, code: string, state: string): Promise<any> {
  const origin = new URL(request.url).origin;
  const redirectUri = verifyState(state, userId, origin);
  const body = new URLSearchParams({
    grant_type: "authorization_code", code, client_id: env("LINKEDIN_CLIENT_ID"),
    client_secret: env("LINKEDIN_CLIENT_SECRET"), redirect_uri: redirectUri,
  });
  const response = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: body.toString(),
  });
  let tokenPayload: any;
  try { tokenPayload = await response.json(); } catch { tokenPayload = {}; }
  if (!response.ok || !tokenPayload.access_token) {
    throw new Error(String(tokenPayload.error_description ?? tokenPayload.error ?? "LinkedIn token exchange failed. Check the app product and redirect URL."));
  }
  const profile = await getLinkedInUserInfo(String(tokenPayload.access_token));
  const site = await settings(db);
  await persistLinkedInCredentials(db, tokenPayload, profile, String(site.linkedin_url ?? ""));
  const pref = await prefs(db);
  const saved = pref.sync_linkedin_profile ? await storeLinkedInProfile(db, profile, pref, String(site.linkedin_url ?? "")) : null;
  return { connected: true, account: profile.name ?? profile.email, picture: profile.picture ?? "", imported: Boolean(saved), published: Boolean(saved?.published) };
}
async function publishImport(db: Db, id: string): Promise<void> {
  const { data: item, error } = await db.from("social_imports").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!item) throw new Error("Import was not found.");
  if (item.status === "ignored") throw new Error("This record is ignored. Sync it again to re-import.");
  if (item.provider === "github" && item.record_type === "repository") await publishGithubRepo(db, item.payload);
  else if (item.provider === "github" && item.record_type === "profile") await publishGithubProfile(db, item.payload);
  else if (item.provider === "linkedin" && item.record_type === "profile") {
    const current = await settings(db), p = item.payload, patch: Record<string, unknown> = {};
    if (!String(current.full_name ?? "").trim() && p.name) patch.full_name = p.name;
    if (!String(current.email ?? "").trim() && p.email) patch.email = p.email;
    if (!String(current.avatar_path ?? "").trim() && !String(current.avatar_external_url ?? "").trim() && p.picture) patch.avatar_external_url = p.picture;
    if (Object.keys(patch).length) {
      const { error: updateError } = await db.from("site_settings").update(patch).eq("id", true);
      if (updateError) throw new Error(updateError.message);
    }
  } else throw new Error("Unsupported import record.");
  await markImport(db, id, "published");
}

export async function handleSocialSyncApi(request: Request): Promise<Response> {
  const auth = await authDb(request);
  if (auth instanceof Response) return auth;
  const { db, userId } = auth;
  if (request.method === "GET") {
    try {
      const [preferences, integrations, runs, imports] = await Promise.all([
        prefs(db),
        db.from("social_integrations").select("provider,enabled,account_id,account_name,profile_url,profile_picture_url,scopes,connected_at,token_expires_at,last_sync_at,last_sync_status,last_sync_error"),
        db.from("social_sync_runs").select("*").order("started_at", { ascending: false }).limit(10),
        db.from("social_imports").select("id,provider,record_type,external_id,title,source_url,payload,status,last_synced_at")
          .eq("status", "new").order("last_synced_at", { ascending: false }).limit(30),
      ]);
      for (const result of [integrations, runs, imports]) if (result.error) throw new Error(result.error.message);
      return json({ preferences, integrations: integrations.data ?? [], runs: runs.data ?? [], imports: imports.data ?? [],
        linkedinConfigured: Boolean(env("LINKEDIN_CLIENT_ID") && env("LINKEDIN_CLIENT_SECRET")),
        redirectUri: new URL("/admin", new URL(request.url).origin).toString() });
    } catch (error) { return json({ error: error instanceof Error ? error.message : "Unable to load sync data." }, 500); }
  }
  let body: any;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON request." }, 400); }
  try {
    if (body.action === "save_preferences") {
      const allowed = ["auto_sync_enabled", "sync_interval", "publish_mode", "sync_github_enabled", "sync_github_profile",
        "sync_github_repositories", "sync_linkedin_enabled", "sync_linkedin_profile", "auto_publish_github_profile",
        "auto_publish_github_repositories", "auto_publish_linkedin_profile"];
      const patch: Record<string, unknown> = { updated_by: userId, updated_at: new Date().toISOString() };
      for (const key of allowed) if (key in (body.preferences ?? {})) patch[key] = body.preferences[key];
      if (patch.sync_interval && !["manual", "24h"].includes(String(patch.sync_interval))) return json({ error: "Invalid sync interval." }, 400);
      if (patch.publish_mode && !["auto", "review"].includes(String(patch.publish_mode))) return json({ error: "Invalid publishing mode." }, 400);
      for (const [key, value] of Object.entries(patch)) {
        if (!["updated_by", "updated_at", "sync_interval", "publish_mode"].includes(key) && typeof value !== "boolean") return json({ error: "Invalid preference value." }, 400);
      }
      const { error } = await db.from("social_sync_preferences").update(patch).eq("id", true);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }
    if (body.action === "sync") {
      if (body.provider === "github") return json({ ok: true, result: await runGithubSync(db) });
      if (body.provider === "linkedin") return json({ ok: true, result: await runLinkedInSync(db) });
      return json({ error: "Choose GitHub or LinkedIn." }, 400);
    }
    if (body.action === "linkedin_start") return json({ ok: true, ...linkedInStart(userId, request) });
    if (body.action === "linkedin_callback") return json({ ok: true, result: await completeLinkedInOAuth(db, userId, request, String(body.code ?? ""), String(body.state ?? "")) });
    if (body.action === "publish_import") { await publishImport(db, String(body.id ?? "")); return json({ ok: true }); }
    if (body.action === "ignore_import") { await markImport(db, String(body.id ?? ""), "ignored"); return json({ ok: true }); }
    if (body.action === "disconnect_linkedin") {
      const { error } = await db.rpc("social_sync_disconnect", { p_provider: "linkedin" });
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }
    return json({ error: "Unknown sync action." }, 400);
  } catch (error) { return json({ error: error instanceof Error ? error.message : "Sync operation failed." }, 500); }
}

export async function handleSocialSyncCron(request: Request): Promise<Response> {
  const secret = env("CRON_SECRET");
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "Unauthorized." }, 401);
  try {
    const db = serviceDb(), pref = await prefs(db);
    if (!pref.auto_sync_enabled || pref.sync_interval === "manual") return json({ ok: true, skipped: true });
    const results: any[] = [];
    const due = async (provider: string) => {
      const { data, error } = await db.from("social_sync_runs").select("started_at")
        .eq("provider", provider).eq("status", "completed")
        .order("started_at", { ascending: false }).limit(1);
      if (error) throw new Error(error.message);
      const last = data?.[0]?.started_at ? new Date(data[0].started_at).getTime() : 0;
      return !last || Date.now() - last >= 22 * 60 * 60 * 1000;
    };
    if (pref.sync_github_enabled && await due("github")) {
      try { results.push(await runGithubSync(db, "scheduled")); }
      catch (e) { results.push({ provider: "github", error: e instanceof Error ? e.message : "failed" }); }
    }
    if (pref.sync_linkedin_enabled) {
      const { data: li } = await db.from("social_integrations").select("enabled").eq("provider", "linkedin").maybeSingle();
      if (li?.enabled && await due("linkedin")) {
        try { results.push(await runLinkedInSync(db, "scheduled")); }
        catch (e) { results.push({ provider: "linkedin", error: e instanceof Error ? e.message : "failed" }); }
      }
    }
    return json({ ok: true, results });
  } catch (error) { return json({ error: error instanceof Error ? error.message : "Scheduled sync failed." }, 500); }
}
