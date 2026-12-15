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
  pushedAt?: string | undefined;
  fromGithub?: boolean;
};

/** "https://github.com/Ashwinraj-B/" -> "Ashwinraj-B" (empty string if not a GitHub profile URL). */
export function githubUsername(profileUrl: string | undefined | null): string {
  if (!profileUrl) return "";
  const m = profileUrl.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]+)/i);
  return m?.[1] ?? "";
}

/** Fetches the user's public repositories straight from GitHub (works from the browser; CORS is open). */
export async function fetchGithubRepos(username: string): Promise<GithubRepo[]> {
  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
  return (await res.json()) as GithubRepo[];
}

/** A GitHub profile as returned by the REST API (only the fields we use). */
export type GithubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
};

/** Fetches the public profile (bio, follower and repository counts) straight from GitHub. */
export async function fetchGithubProfile(username: string): Promise<GithubProfile> {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
  return (await res.json()) as GithubProfile;
}

const normUrl = (u: string) => u.trim().toLowerCase().replace(/\/+$/, "");

/** "NHANES-numpy-body-metrics" -> "NHANES numpy body metrics". */
export function prettifyRepoName(name: string): string {
  const spaced = name.replace(/[-_]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Combines curated database projects with live GitHub repositories.
 *
 * - A repo that already has a database project (matched by repo URL) keeps the curated
 *   title, summary and tech, and gains live stars / language / last-updated.
 * - A repo with no database project is shown automatically, built from GitHub's data.
 * - Database projects with no repo (private work) are kept as they are.
 * - Forks and the profile-README repo are skipped.
 */
export function mergeProjects(
  db: Project[],
  repos: GithubRepo[] | undefined,
  username: string,
): ProjectView[] {
  if (!repos?.length) return db;
  const byUrl = new Map(repos.map((r) => [normUrl(r.html_url), r]));
  const used = new Set<string>();

  const merged: ProjectView[] = db.map((p) => {
    const key = p.repo_url ? normUrl(p.repo_url) : "";
    const repo = key ? byUrl.get(key) : undefined;
    if (!repo) return p;
    used.add(key);
    return {
      ...p,
      demo_url: p.demo_url || (repo.homepage ?? ""),
      stars: repo.stargazers_count,
      language: repo.language ?? undefined,
      pushedAt: repo.pushed_at ?? undefined,
      fromGithub: true,
    };
  });

  const maxOrder = db.reduce((m, p) => Math.max(m, p.sort_order), 0);
  const fresh = repos
    .filter(
      (r) =>
        !r.fork &&
        r.name.toLowerCase() !== username.toLowerCase() &&
        !used.has(normUrl(r.html_url)),
    )
    .sort((a, b) => githubTimestamp(b.pushed_at) - githubTimestamp(a.pushed_at));

  fresh.forEach((r, i) => {
    const tech = Array.from(new Set([r.language, ...(r.topics ?? [])].filter(Boolean) as string[]));
    merged.push({
      id: `github:${r.name}`,
      title: prettifyRepoName(r.name),
      summary: r.description?.trim() || "Open-source project on GitHub.",
      tech: tech.slice(0, 6),
      repo_url: r.html_url,
      demo_url: r.homepage ?? "",
      featured: false,
      sort_order: maxOrder + 1 + i,
      image_path: "",
      stars: r.stargazers_count,
      language: r.language ?? undefined,
      pushedAt: r.pushed_at ?? undefined,
      fromGithub: true,
    });
  });

  return merged;
}

export type GithubEvent = {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload?: {
    action?: string;
    ref?: string;
    ref_type?: string;
    commits?: { message: string; sha: string }[];
    pull_request?: { title?: string; html_url?: string };
    issue?: { title?: string; html_url?: string };
  };
};

/** Fetches recent public profile activity for the dedicated GitHub page. */
export async function fetchGithubEvents(username: string): Promise<GithubEvent[]> {
  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=20`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
  return (await res.json()) as GithubEvent[];
}
