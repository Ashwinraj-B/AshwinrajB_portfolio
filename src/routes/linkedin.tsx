import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Award, BriefcaseBusiness, Linkedin, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FloatingCard, FloatingSection } from "@/components/Floating";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { fetchSettings, fetchCertifications, fetchExperiences, portfolioKeys } from "@/lib/portfolio";
import { fetchLinkedInConnections, fetchLinkedInPosts } from "@/lib/linkedin-social";
import { MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";

export const Route = createFileRoute("/linkedin")({
  head: () => ({
    meta: [
      { title: "LinkedIn — Ashwinraj B" },
      { name: "description", content: "A curated snapshot of Ashwinraj B's LinkedIn profile, recent public posts, experience, certifications and shared connections." },
      { property: "og:title", content: "LinkedIn — Ashwinraj B" },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: LinkedInPage,
});

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function LinkedInPage() {
  const settings = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings });
  const experiences = useQuery({ queryKey: portfolioKeys.experiences, queryFn: fetchExperiences });
  const certifications = useQuery({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications });
  const posts = useQuery({ queryKey: ["linkedin-posts"], queryFn: fetchLinkedInPosts, staleTime: 5 * 60 * 1000 });
  const connections = useQuery({ queryKey: ["linkedin-connections"], queryFn: fetchLinkedInConnections, staleTime: 5 * 60 * 1000 });

  const profile = settings.data;
  const latestExperience = (experiences.data ?? []).slice(0, 5);
  const latestCertifications = [...(certifications.data ?? [])]
    .sort((a, b) => Number.parseInt(b.year || "0", 10) - Number.parseInt(a.year || "0", 10))
    .slice(0, 5);

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/75 px-4 backdrop-blur-xl sm:px-6">
        <nav aria-label="Social profile navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-3 py-3">
          <Link to="/" className="min-w-0 truncate font-display text-sm font-semibold">Ashwinraj B <span className="hidden text-muted-foreground sm:inline">/ LinkedIn</span></Link>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost"><Link to="/">Portfolio</Link></Button>
            <Button asChild size="sm" variant="ghost"><Link to="/github">GitHub</Link></Button>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 pb-14 sm:space-y-8 sm:px-6 lg:py-10">
        <section className="float-panel overflow-hidden rounded-3xl">
          <div className="relative grid gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-9 lg:p-12">
            <div className="absolute inset-0 hero-surface opacity-70" aria-hidden="true" />
            <div className="relative z-10 flex justify-center sm:justify-start">
              {profile?.avatar_path ? (
                <img src={getPublicUrl(MEDIA_BUCKET, profile.avatar_path)} alt={profile.full_name} className="h-28 w-28 rounded-full border-2 border-primary/70 object-cover sm:h-36 sm:w-36" />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-secondary text-3xl font-semibold sm:h-36 sm:w-36">{profile?.full_name?.slice(0, 1) || "A"}</div>
              )}
            </div>
            <div className="relative z-10 min-w-0 text-center sm:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-link">Professional profile</p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl lg:text-5xl">{profile?.full_name || "Ashwinraj B"}</h1>
              <p className="mt-3 text-base text-muted-foreground sm:text-lg">{profile?.headline || "Professional profile and recent updates"}</p>
              {profile?.location ? <p className="mt-2 text-sm text-muted-foreground">{profile.location}</p> : null}
              <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
                {profile?.linkedin_url ? (
                  <Button asChild><a href={profile.linkedin_url} target="_blank" rel="noreferrer"><Linkedin className="mr-2 h-4 w-4" />Open LinkedIn profile <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></a></Button>
                ) : <p className="text-sm text-muted-foreground">Add your LinkedIn profile URL in Admin → Profile.</p>}
                <Button asChild variant="outline"><Link to="/github">View GitHub <ArrowUpRight className="ml-2 h-3.5 w-3.5" /></Link></Button>
              </div>
            </div>
          </div>
        </section>

        <FloatingSection id="linkedin-posts" index="01" title="Latest public posts">
          {posts.isLoading ? <p className="text-sm text-muted-foreground">Loading recent posts…</p> : null}
          {posts.data?.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {posts.data.slice(0, 5).map((post) => (
                <FloatingCard key={post.id} className="h-full p-5 sm:p-6">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{post.content || "LinkedIn update"}</p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">{formatDate(post.posted_at)}</span>
                    {post.share_url ? <a href={post.share_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">View on LinkedIn <ArrowUpRight className="h-3 w-3" /></a> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : !posts.isLoading ? (
            <p className="text-sm text-muted-foreground">No public posts have been imported yet. Import Shares.csv or Posts.csv from Admin → LinkedIn import to show the latest five public updates.</p>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-experience" index="02" title="Recent experience">
          {latestExperience.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {latestExperience.map((item) => (
                <FloatingCard key={item.id} className="p-5">
                  <h3 className="font-semibold">{item.role}</h3>
                  <p className="mt-1 text-sm text-link">{item.company}</p>
                  {item.period ? <p className="mt-2 text-xs text-muted-foreground">{item.period}</p> : null}
                  {item.description ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No experience records are available yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/experience/"} target="_blank" rel="noreferrer"><BriefcaseBusiness className="h-4 w-4" />Full experience on LinkedIn <ArrowUpRight className="h-3 w-3" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-certifications" index="03" title="Latest certifications">
          {latestCertifications.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {latestCertifications.map((item) => (
                <FloatingCard key={item.id} className="p-5">
                  <Award className="h-5 w-5 text-link" />
                  <h3 className="mt-3 font-semibold">{item.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{item.issuer}</p>
                  <p className="mt-3 text-xs font-mono text-muted-foreground">{item.year}</p>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No certifications have been added yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/certifications/"} target="_blank" rel="noreferrer"><Award className="h-4 w-4" />Licenses and certifications on LinkedIn <ArrowUpRight className="h-3 w-3" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-connections" index="04" title="Shared connections">
          {connections.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {connections.data.slice(0, 5).map((person) => (
                <FloatingCard key={person.id} className="flex min-w-0 items-start gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary"><Users className="h-4 w-4 text-link" /></div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{[person.first_name, person.last_name].filter(Boolean).join(" ")}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{[person.position, person.company].filter(Boolean).join(" · ")}</p>
                    {person.profile_url ? <a href={person.profile_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-link hover:underline">LinkedIn profile <ArrowUpRight className="h-3 w-3" /></a> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No connections have been published. Choose individual connections to display from Admin → LinkedIn import.</p>}
        </FloatingSection>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="text-sm text-link hover:underline">← Back to portfolio</Link>
          {profile?.linkedin_url ? <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline">Follow on LinkedIn <ArrowUpRight className="h-4 w-4" /></a> : null}
        </div>
      </main>
    </div>
  );
}
