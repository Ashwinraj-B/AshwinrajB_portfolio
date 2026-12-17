import type { Project } from "@/lib/portfolio";

/** A public repository as returned by GitHub's REST API (only the fields we use). */
export type GithubRepo = {
  name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
};

/** Invalid or missing GitHub timestamps sort last instead of crashing a page. */
export function githubTimestamp(value: string | null | undefined): number {
  const parsed = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

/** A project card: a curated database row, a live GitHub repository, or both. */
export type ProjectView = Project & {
  stars?: number;
  language?: string | undefined;
  fromGithub?: boolean;
};

/** The public GitHub profile this portfolio mirrors by default. */
export const DEFAULT_GITHUB_USER = "Ashwinraj-B";
export const DEFAULT_GITHUB_URL = `https://github.com/${DEFAULT_GITHUB_USER}`;

/** The saved profile URL when it is a valid GitHub link, otherwise the default profile. */
export function resolveGithubUrl(profileUrl: string | undefined | null): string {
  return githubUsername(profileUrl) ? (profileUrl as string).trim() : DEFAULT_GITHUB_URL;
}

/** "https://github.com/Ashwinraj-B/" -> "Ashwinraj-B" (empty string if not a GitHub profile URL). */
export function githubUsername(profileUrl: string | undefined | null): string {
  if (!profileUrl) return "";
  const m = profileUrl.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]+)/i);
  return m?.[1] ?? "";
}

/** A failed GitHub API call. `rateLimited` is true when the hourly anonymous quota is used up. */
export class GithubApiError extends Error {
  readonly status: number;
  readonly rateLimited: boolean;
  constructor(status: number, rateLimited: boolean) {
    super(rateLimited ? "GitHub rate limit reached" : `GitHub API responded ${status}`);
    this.name = "GithubApiError";
    this.status = status;
    this.rateLimited = rateLimited;
  }
}

/**
 * GET a GitHub API URL from the browser. `no-cache` makes the browser revalidate with the
 * ETag on every call, and GitHub answers an unchanged resource with a cheap 304 that does not
 * count against the anonymous quota, so syncing often stays free.
 */
async function githubApi<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-cache",
  });
  if (!res.ok) {
    const exhausted = res.headers.get("x-ratelimit-remaining") === "0";
    throw new GithubApiError(res.status, res.status === 429 || (res.status === 403 && exhausted));
  }
  return (await res.json()) as T;
}

/** Fetches the user's public repositories straight from GitHub (works from the browser; CORS is open). */
export function fetchGithubRepos(username: string): Promise<GithubRepo[]> {
  return githubApi<GithubRepo[]>(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
  );
}

/** A GitHub profile as returned by the REST API (only the fields we use). */
export type GithubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  company: string | null;
  blog: string | null;
  location: string | null;
  email: string | null;
  twitter_username: string | null;
  hireable: boolean | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string | null;
};

/** A profile's website field as a safe https/http link ("" when empty or not a web address). */
export function externalUrl(value: string | null | undefined): string {
  const raw = value?.trim();
  if (!raw) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

/** Fetches the public profile (bio, follower and repository counts) straight from GitHub. */
export function fetchGithubProfile(username: string): Promise<GithubProfile> {
  return githubApi<GithubProfile>(`https://api.github.com/users/${encodeURIComponent(username)}`);
}

const normUrl = (u: string) => u.trim().toLowerCase().replace(/\/+$/, "");

/** "NHANES-numpy-body-metrics" -> "NHANES numpy body metrics". */
export function prettifyRepoName(name: string): string {
  const spaced = name.replace(/[-_]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Builds the project list with GitHub as the source of truth.
 *
 * - Every public, non-fork, non-archived repository is shown, newest activity first.
 * - Description, homepage, language and topics always come from GitHub, so editing a repo
 *   on GitHub updates the portfolio. A saved database project for the same repo only adds
 *   its curated title, image and featured flag.
 * - Saved projects with no repo (private work) are kept and listed after the GitHub ones.
 * - If GitHub cannot be reached, the saved projects are shown unchanged.
 * - Forks, archived repos and the profile-README repo are skipped.
 */
export function mergeProjects(
  db: Project[],
  repos: GithubRepo[] | undefined,
  username: string,
): ProjectView[] {
  if (!repos?.length) return db;
  const dbByUrl = new Map(db.filter((p) => p.repo_url).map((p) => [normUrl(p.repo_url), p]));
  const matched = new Set<string>();
  const maxOrder = db.reduce((m, p) => Math.max(m, p.sort_order), 0);

  const live = repos
    .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== username.toLowerCase())
    .sort((a, b) => githubTimestamp(b.pushed_at) - githubTimestamp(a.pushed_at))
    .map((r, i): ProjectView => {
      const key = normUrl(r.html_url);
      const saved = dbByUrl.get(key);
      if (saved) matched.add(saved.id);
      const tech = Array.from(
        new Set([r.language, ...(r.topics ?? [])].filter(Boolean) as string[]),
      ).slice(0, 6);
      return {
        id: saved?.id ?? `github:${r.name}`,
        title: saved?.title || prettifyRepoName(r.name),
        summary: r.description?.trim() || saved?.summary || "Open-source project on GitHub.",
        tech: tech.length ? tech : (saved?.tech ?? []),
        repo_url: r.html_url,
        demo_url: "",
        featured: saved?.featured ?? false,
        sort_order: saved?.sort_order ?? maxOrder + 1 + i,
        image_path: saved?.image_path ?? "",
        stars: r.stargazers_count,
        language: r.language ?? undefined,
        fromGithub: true,
      };
    });

  // Saved projects that are not backed by a public repo (e.g. private or offline work).
  const privateWork = db.filter((p) => !matched.has(p.id) && !(p.repo_url && dbRepoLive(p, repos)));
  return [...live, ...privateWork];
}

/** True when a saved project's repo is a live repository that was filtered out (fork/archived). */
function dbRepoLive(p: Project, repos: GithubRepo[]): boolean {
  const key = normUrl(p.repo_url);
  return repos.some((r) => normUrl(r.html_url) === key);
}
