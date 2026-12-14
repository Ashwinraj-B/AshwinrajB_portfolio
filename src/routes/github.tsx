import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Code2,
  GitFork,
  Github,
  MapPin,
  Star,
  Users,
} from "lucide-react";

import { FloatingCard, FloatingSection } from "@/components/Floating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { fetchSettings } from "@/lib/portfolio";
import { githubUsername } from "@/lib/github";
import { fetchGitHubDashboard } from "@/lib/social-pages";

export const Route = createFileRoute("/github")({
  head: () => ({
    meta: [
      { title: "GitHub — Ashwinraj B" },
      { name: "description", content: "Live public GitHub profile, repositories, activity, followers and gists." },
      { property: "og:title", content: "GitHub — Ashwinraj B" },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: GitHubPage,
});

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function GitHubPage() {
  const [filter, setFilter] = useState("");
  const settings = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const username = githubUsername(settings.data?.github_url);
  const dashboard = useQuery({
    queryKey: ["github-dashboard", username],
    queryFn: () => fetchGitHubDashboard(username),
    enabled: !!username,
    staleTime: 10 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
    retry: false,
  });

  const data = dashboard.data;
  const repositories = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return data?.repositories ?? [];
    return (data?.repositories ?? []).filter((repo) =>
      [repo.name, repo.description ?? "", repo.language ?? "", ...(repo.topics ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [data?.repositories, filter]);

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-3 z-40 px-4 sm:px-6">
        <nav className="float-panel mx-auto flex max-w-5xl items-center justify-between rounded-full px-5 py-2.5">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> Portfolio
          </a>
          <div className="flex items-center gap-2">
            <a href="/linkedin/" className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline">
              LinkedIn
            </a>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
        {dashboard.isLoading ? (
          <div className="float-panel rounded-3xl p-8 text-sm text-muted-foreground">Loading public GitHub profile…</div>
        ) : null}
        {dashboard.isError ? (
          <div className="float-panel rounded-3xl p-8">
            <h1 className="text-2xl font-semibold">GitHub data could not be loaded</h1>
            <p className="mt-2 text-sm text-muted-foreground">{dashboard.error.message}</p>
            {username ? <a href={`https://github.com/${username}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-link hover:underline">Open GitHub <ArrowUpRight className="h-4 w-4" /></a> : null}
          </div>
        ) : null}

        {data ? (
          <>
            <FloatingSection title="GitHub profile" index="01">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                <img src={data.profile.avatar_url} alt={`${data.profile.login} avatar`} className="h-28 w-28 rounded-full border border-border object-cover" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-3xl font-bold sm:text-4xl">{data.profile.name || data.profile.login}</h1>
                  <a href={data.profile.html_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-link hover:underline">@{data.profile.login} <ArrowUpRight className="h-3 w-3" /></a>
                  {data.profile.bio ? <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{data.profile.bio}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {data.profile.company ? <span>{data.profile.company}</span> : null}
                    {data.profile.location ? <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{data.profile.location}</span> : null}
                    {data.profile.blog ? <a href={data.profile.blog.startsWith("http") ? data.profile.blog : `https://${data.profile.blog}`} target="_blank" rel="noreferrer" className="hover:text-link">{data.profile.blog}</a> : null}
                    {data.profile.twitter_username ? <span>@{data.profile.twitter_username}</span> : null}
                  </div>
                </div>
                <Button asChild variant="secondary"><a href={data.profile.html_url} target="_blank" rel="noreferrer"><Github className="mr-2 h-4 w-4" /> Open GitHub</a></Button>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Repositories", data.profile.public_repos],
                  ["Followers", data.profile.followers],
                  ["Following", data.profile.following],
                  ["Public gists", data.profile.public_gists],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-border bg-card/60 p-4">
                    <p className="text-2xl font-semibold tabular-nums">{value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">GitHub member since {formatDate(data.profile.created_at)} · Public data refreshes every 30 minutes while this page is open.</p>
            </FloatingSection>

            <FloatingSection title="Repositories" index="02">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">{repositories.length} repository/repositories shown</p>
                <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter by name, language or topic…" className="sm:max-w-xs" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {repositories.map((repo) => (
                  <FloatingCard key={repo.id} className="flex h-full flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <a href={repo.html_url} target="_blank" rel="noreferrer" className="break-words text-base font-semibold text-link hover:underline">{repo.name}</a>
                        <p className="mt-1 text-xs text-muted-foreground">{repo.visibility}{repo.fork ? " · Fork" : ""}{repo.archived ? " · Archived" : ""}</p>
                      </div>
                      <Code2 className="h-5 w-5 shrink-0 text-muted-foreground" />
                    </div>
                    <p className="min-h-10 text-sm leading-relaxed text-muted-foreground">{repo.description || "No description provided."}</p>
                    {repo.topics?.length ? <div className="flex flex-wrap gap-1.5">{repo.topics.slice(0, 8).map((topic) => <span key={topic} className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">{topic}</span>)}</div> : null}
                    <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                      {repo.language ? <span>{repo.language}</span> : null}
                      <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" />{repo.stargazers_count}</span>
                      <span className="inline-flex items-center gap-1"><GitFork className="h-3 w-3" />{repo.forks_count}</span>
                      <span>{formatDate(repo.pushed_at)}</span>
                    </div>
                    {repo.homepage ? <a href={repo.homepage} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">Live project <ArrowUpRight className="h-3 w-3" /></a> : null}
                  </FloatingCard>
                ))}
              </div>
              {data.repositoryListIsCapped ? <p className="mt-4 text-xs text-muted-foreground">The public API list is capped at 1,000 repositories. Open GitHub for the complete list.</p> : null}
              <a href={`https://github.com/${data.profile.login}?tab=repositories`} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">All repositories on GitHub <ArrowUpRight className="h-4 w-4" /></a>
            </FloatingSection>

            <FloatingSection title="Followers & following" index="03">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><Users className="h-4 w-4" /> Followers ({data.profile.followers})</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {data.followers.slice(0, 24).map((person) => (
                      <a key={person.login} href={person.html_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-border p-2 hover:bg-secondary/50">
                        <img src={person.avatar_url} alt="" className="h-8 w-8 rounded-full" />
                        <span className="truncate text-sm">{person.login}</span>
                      </a>
                    ))}
                  </div>
                  {data.followersListIsCapped ? <p className="mt-2 text-xs text-muted-foreground">Showing the first {data.followers.length} public followers.</p> : null}
                  <a href={`https://github.com/${data.profile.login}?tab=followers`} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs text-link hover:underline">See all followers <ArrowUpRight className="ml-1 h-3 w-3" /></a>
                </div>
                <div>
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><Users className="h-4 w-4" /> Following ({data.profile.following})</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {data.following.slice(0, 24).map((person) => (
                      <a key={person.login} href={person.html_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-border p-2 hover:bg-secondary/50">
                        <img src={person.avatar_url} alt="" className="h-8 w-8 rounded-full" />
                        <span className="truncate text-sm">{person.login}</span>
                      </a>
                    ))}
                  </div>
                  {data.followingListIsCapped ? <p className="mt-2 text-xs text-muted-foreground">Showing the first {data.following.length} public accounts.</p> : null}
                  <a href={`https://github.com/${data.profile.login}?tab=following`} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs text-link hover:underline">See all following <ArrowUpRight className="ml-1 h-3 w-3" /></a>
                </div>
              </div>
            </FloatingSection>

            <FloatingSection title="Recent public activity" index="04">
              <div className="space-y-3">
                {data.events.slice(0, 20).map((event) => (
                  <FloatingCard key={event.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="text-sm font-medium">{event.type.replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2")}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{event.repo.name}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(event.created_at)}</span>
                  </FloatingCard>
                ))}
              </div>
              {!data.events.length ? <p className="text-sm text-muted-foreground">No recent public activity is available.</p> : null}
            </FloatingSection>

            <FloatingSection title="Public gists" index="05">
              <div className="grid gap-3 sm:grid-cols-2">
                {data.gists.slice(0, 20).map((gist) => (
                  <FloatingCard key={gist.id} className="p-4">
                    <div className="flex items-center gap-2 text-link"><BookOpen className="h-4 w-4" /><span className="text-xs uppercase tracking-wide">Gist</span></div>
                    <p className="mt-2 text-sm font-medium">{gist.description || Object.keys(gist.files).join(", ") || "Code snippet"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Updated {formatDate(gist.updated_at)}</p>
                    <a href={gist.html_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-link hover:underline">Open gist <ArrowUpRight className="h-3 w-3" /></a>
                  </FloatingCard>
                ))}
              </div>
              {!data.gists.length ? <p className="text-sm text-muted-foreground">No public gists are available.</p> : null}
              <a href={`https://gist.github.com/${data.profile.login}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">All public gists <ArrowUpRight className="h-3 w-3" /></a>
            </FloatingSection>
          </>
        ) : null}
      </main>
    </div>
  );
}
