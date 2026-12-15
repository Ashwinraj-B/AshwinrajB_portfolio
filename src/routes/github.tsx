import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Github, GitFork, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FloatingCard, FloatingSection } from "@/components/Floating";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { fetchSettings, portfolioKeys } from "@/lib/portfolio";
import { fetchGithubProfile, fetchGithubRepos, githubUsername } from "@/lib/github";

function timestamp(value: string | null | undefined): number {
  const parsed = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateLabel(value: string | null | undefined): string {
  const parsed = timestamp(value);
  if (!parsed) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(parsed));
}

export const Route = createFileRoute("/github")({
  head: () => ({
    meta: [
      { title: "GitHub — Ashwinraj B" },
      { name: "description", content: "Latest public GitHub repositories, activity and portfolio updates from Ashwinraj B." },
      { property: "og:title", content: "GitHub — Ashwinraj B" },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: GithubPage,
});

function GithubPage() {
  const settings = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings });
  const profileUrl = settings.data?.github_url ?? "";
  const username = githubUsername(profileUrl);
  const profile = useQuery({
    queryKey: ["github-profile", username],
    queryFn: () => fetchGithubProfile(username),
    enabled: Boolean(username),
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
  const repositories = useQuery({
    queryKey: ["github-repositories", username],
    queryFn: () => fetchGithubRepos(username),
    enabled: Boolean(username),
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
  const latestRepos = [...(repositories.data ?? [])]
    .filter((repo) => !repo.fork && !repo.archived)
    .sort((a, b) => timestamp(b.pushed_at) - timestamp(a.pushed_at))
    .slice(0, 5);

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/75 px-4 backdrop-blur-xl sm:px-6">
        <nav aria-label="Social profile navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-3 py-3">
          <Link to="/" className="min-w-0 truncate font-display text-sm font-semibold">Ashwinraj B <span className="hidden text-muted-foreground sm:inline">/ GitHub</span></Link>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost"><Link to="/">Portfolio</Link></Button>
            <Button asChild size="sm" variant="ghost"><Link to="/linkedin">LinkedIn</Link></Button>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 pb-14 sm:space-y-8 sm:px-6 lg:py-10">
        <section className="float-panel overflow-hidden rounded-3xl">
          <div className="relative grid gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-9 lg:p-12">
            <div className="absolute inset-0 hero-surface opacity-70" aria-hidden="true" />
            <div className="relative z-10 flex justify-center sm:justify-start">
              {profile.data?.avatar_url ? (
                <img src={profile.data.avatar_url} alt={profile.data.name || profile.data.login} className="h-28 w-28 rounded-full border-2 border-primary/70 object-cover sm:h-36 sm:w-36" />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-secondary text-3xl font-semibold sm:h-36 sm:w-36">{username.slice(0, 1).toUpperCase() || "G"}</div>
              )}
            </div>
            <div className="relative z-10 min-w-0 text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-link">Code and open-source profile</p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl lg:text-5xl">{profile.data?.name || username || "GitHub profile"}</h1>
              <p className="mt-3 text-base text-muted-foreground sm:text-lg">{profile.data?.bio || "Public repositories and selected code projects."}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
                {profileUrl ? (
                  <Button asChild><a href={profileUrl} target="_blank" rel="noreferrer"><Github className="mr-2 h-4 w-4" />Open GitHub profile <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></a></Button>
                ) : <p className="text-sm text-muted-foreground">Add your GitHub profile URL in Admin → Profile.</p>}
                <Button asChild variant="outline"><Link to="/linkedin">View LinkedIn <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></Link></Button>
              </div>
            </div>
          </div>
          {profile.data ? (
            <div className="grid grid-cols-3 border-t border-border/70">
              <div className="p-4 text-center"><p className="text-xl font-semibold tabular-nums">{profile.data.public_repos}</p><p className="mt-1 text-xs text-muted-foreground">Public repositories</p></div>
              <div className="border-x border-border/70 p-4 text-center"><p className="text-xl font-semibold tabular-nums">{profile.data.followers}</p><p className="mt-1 text-xs text-muted-foreground">Followers</p></div>
              <div className="p-4 text-center"><p className="text-xl font-semibold tabular-nums">{latestRepos.reduce((sum, repo) => sum + repo.stargazers_count, 0)}</p><p className="mt-1 text-xs text-muted-foreground">Stars on latest 5</p></div>
            </div>
          ) : null}
        </section>

        <FloatingSection id="github-projects" index="01" title="Latest five repositories">
          {repositories.isLoading ? <p className="text-sm text-muted-foreground">Loading public repositories…</p> : null}
          {latestRepos.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {latestRepos.map((repo) => (
                <FloatingCard key={repo.html_url} className="flex h-full flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="break-words font-semibold">{repo.name}</h3>
                    {repo.language ? <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-[11px] text-secondary-foreground">{repo.language}</span> : null}
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{repo.description || "Public repository on GitHub."}</p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" />{repo.stargazers_count}</span>
                      <span className="inline-flex items-center gap-1"><GitFork className="h-3 w-3" />{repo.fork ? "Fork" : "Project"}</span>
                    </div>
                    <a href={repo.html_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">Open repository <ArrowUpRight className="h-3 w-3" /></a>
                  </div>
                  <p className="mt-3 text-[11px] text-muted-foreground">Updated {dateLabel(repo.pushed_at)}</p>
                </FloatingCard>
              ))}
            </div>
          ) : !repositories.isLoading ? <p className="text-sm text-muted-foreground">No public repositories were found, or the GitHub public API is temporarily unavailable.</p> : null}
          {profileUrl ? <a href={profileUrl + "?tab=repositories"} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">All repositories on GitHub <ArrowUpRight className="h-3 w-3" /></a> : null}
        </FloatingSection>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="text-sm text-link hover:underline">← Back to portfolio</Link>
          {profileUrl ? <a href={profileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline">Follow on GitHub <ArrowUpRight className="h-4 w-4" /></a> : null}
        </div>
      </main>
    </div>
  );
}
