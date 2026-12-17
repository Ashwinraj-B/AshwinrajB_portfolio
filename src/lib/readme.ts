export type RepoRef = { owner: string; repo: string };

/** "https://github.com/Ashwinraj-B/Hand-Gestures" -> { owner, repo } (null for non-GitHub URLs). */
export function parseRepo(url: string | null | undefined): RepoRef | null {
  const m = url
    ?.trim()
    .match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?(?:[#?].*)?$/i);
  const owner = m?.[1];
  const repo = m?.[2];
  return owner && repo ? { owner, repo } : null;
}

const README_NAMES = [
  "README.md",
  "readme.md",
  "Readme.md",
  "README.markdown",
  "README.txt",
  "README",
];
const MAX_README_CHARS = 40_000;

/**
 * Fetches a repository's README straight from GitHub (default branch).
 * Returns null when the repository has no README, and throws when GitHub could not be
 * reached, so a temporary failure is not cached as "no README".
 */
export async function fetchReadme({ owner, repo }: RepoRef): Promise<string | null> {
  const base = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/`;
  let reachable = false;
  for (const name of README_NAMES) {
    try {
      const res = await fetch(base + name, { cache: "no-cache" });
      if (res.ok) return (await res.text()).slice(0, MAX_README_CHARS);
      if (res.status === 404) reachable = true;
    } catch {
      /* network error: try the next name */
    }
  }
  // Unusual file names (README.rst, docs/README.md, ...): ask the GitHub API, which finds it.
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
      headers: { Accept: "application/vnd.github.raw+json" },
      cache: "no-cache",
    });
    if (res.ok) return (await res.text()).slice(0, MAX_README_CHARS);
    if (res.status === 404) return null;
  } catch {
    /* fall through */
  }
  if (reachable) return null;
  throw new Error("GitHub could not be reached");
}
