import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type LinkedInPost = Tables<"linkedin_posts">;
export type LinkedInConnection = Tables<"linkedin_connections">;

export async function fetchLinkedInPosts(): Promise<LinkedInPost[]> {
  const { data, error } = await supabase
    .from("linkedin_posts")
    .select("*")
    .eq("show_on_portfolio", true)
    .order("posted_at", { ascending: false, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchLinkedInConnections(): Promise<LinkedInConnection[]> {
  const { data, error } = await supabase
    .from("linkedin_connections")
    .select("*")
    .eq("show_on_portfolio", true)
    .order("last_name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export type GitHubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  company: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
};

export type GitHubRepository = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  topics: string[];
  fork: boolean;
  archived: boolean;
  visibility: string;
  default_branch: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
};

export type GitHubPerson = {
  login: string;
  avatar_url: string;
  html_url: string;
  type: string;
};

export type GitHubEvent = {
  id: string;
  type: string;
  public: boolean;
  created_at: string;
  repo: { name: string; url: string };
};

export type GitHubGist = {
  id: string;
  html_url: string;
  description: string | null;
  updated_at: string;
  public: boolean;
  files: Record<string, { filename?: string; language?: string | null }>;
};

export type GitHubDashboard = {
  profile: GitHubProfile;
  repositories: GitHubRepository[];
  followers: GitHubPerson[];
  following: GitHubPerson[];
  events: GitHubEvent[];
  gists: GitHubGist[];
  repositoryListIsCapped: boolean;
  followersListIsCapped: boolean;
  followingListIsCapped: boolean;
};

const GITHUB_API = "https://api.github.com";
const PAGE_SIZE = 100;
const MAX_PAGES_PER_LIST = 10;

async function githubGet<T>(path: string): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (response.status === 403 || response.status === 429) {
    throw new Error(
      "GitHub's public API rate limit was reached. Please try again later or open the GitHub profile directly.",
    );
  }
  if (!response.ok) {
    throw new Error(`GitHub API returned ${response.status} for ${path}.`);
  }
  return (await response.json()) as T;
}

async function fetchAllPages<T>(path: string, total: number): Promise<T[]> {
  if (total <= 0) return [];
  const requestedPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageCount = Math.min(requestedPages, MAX_PAGES_PER_LIST);
  const pages = await Promise.all(
    Array.from({ length: pageCount }, (_, index) =>
      githubGet<T[]>(`${path}${path.includes("?") ? "&" : "?"}per_page=${PAGE_SIZE}&page=${index + 1}`),
    ),
  );
  return pages.flat();
}

/**
 * Reads public GitHub data only. The API has an unauthenticated rate limit;
 * data is therefore cached by React Query on the page and refreshed periodically.
 */
export async function fetchGitHubDashboard(username: string): Promise<GitHubDashboard> {
  if (!username) throw new Error("A GitHub username is required.");

  const profile = await githubGet<GitHubProfile>(`/users/${encodeURIComponent(username)}`);

  const [repositories, followers, following, events, gists] = await Promise.all([
    fetchAllPages<GitHubRepository>(
      `/users/${encodeURIComponent(username)}/repos?sort=updated&type=owner`,
      profile.public_repos,
    ),
    fetchAllPages<GitHubPerson>(
      `/users/${encodeURIComponent(username)}/followers`,
      profile.followers,
    ),
    fetchAllPages<GitHubPerson>(
      `/users/${encodeURIComponent(username)}/following`,
      profile.following,
    ),
    githubGet<GitHubEvent[]>(
      `/users/${encodeURIComponent(username)}/events/public?per_page=100`,
    ),
    githubGet<GitHubGist[]>(
      `/users/${encodeURIComponent(username)}/gists?per_page=100`,
    ),
  ]);

  return {
    profile,
    repositories,
    followers,
    following,
    events,
    gists,
    repositoryListIsCapped: profile.public_repos > repositories.length,
    followersListIsCapped: profile.followers > followers.length,
    followingListIsCapped: profile.following > following.length,
  };
}
