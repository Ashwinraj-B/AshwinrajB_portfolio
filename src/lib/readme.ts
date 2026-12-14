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

/** Fetches a repository's README straight from GitHub (default branch). Null when it has none. */
export async function fetchReadme({ owner, repo }: RepoRef): Promise<string | null> {
  for (const name of ["README.md", "readme.md", "Readme.md", "README"]) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${name}`);
      if (res.ok) return (await res.text()).slice(0, 40_000);
    } catch {
      /* network error: try the next name */
    }
  }
  return null;
}
