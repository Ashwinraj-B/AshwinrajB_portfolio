import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  Linkedin,
  Users,
} from "lucide-react";

import { FloatingCard, FloatingSection } from "@/components/Floating";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { fetchCertifications, fetchEducation, fetchExperiences, fetchSettings, fetchSkills } from "@/lib/portfolio";
import { fetchLinkedInConnections, fetchLinkedInPosts } from "@/lib/social-pages";
import { CERTIFICATES_BUCKET, getPublicUrl } from "@/lib/storage";

export const Route = createFileRoute("/linkedin")({
  head: () => ({
    meta: [
      { title: "LinkedIn — Ashwinraj B" },
      {
        name: "description",
        content: "Professional profile, experience, education, skills, public posts and selected connections.",
      },
      { property: "og:title", content: "LinkedIn — Ashwinraj B" },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: LinkedInPage,
});

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function LinkedInPage() {
  const settings = useQuery({ queryKey: ["site_settings"], queryFn: fetchSettings });
  const experiences = useQuery({ queryKey: ["experiences"], queryFn: fetchExperiences });
  const education = useQuery({ queryKey: ["education"], queryFn: fetchEducation });
  const skills = useQuery({ queryKey: ["skills"], queryFn: fetchSkills });
  const certifications = useQuery({ queryKey: ["certifications"], queryFn: fetchCertifications });
  const posts = useQuery({
    queryKey: ["linkedin-posts-public"],
    queryFn: fetchLinkedInPosts,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: false,
  });
  const connections = useQuery({
    queryKey: ["linkedin-connections-public"],
    queryFn: fetchLinkedInConnections,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: false,
  });

  const profile = settings.data;
  const profileUrl = profile?.linkedin_url || "https://www.linkedin.com/in/ashwinraj-b-off/";

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-3 z-40 px-4 sm:px-6">
        <nav className="float-panel mx-auto flex max-w-5xl items-center justify-between rounded-full px-5 py-2.5">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> Portfolio
          </a>
          <div className="flex items-center gap-2">
            <a href="/github/" className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline">
              GitHub
            </a>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-6">
        <FloatingSection title="LinkedIn profile" index="01">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {profile?.avatar_path ? (
              <img
                src={getPublicUrl("portfolio-media", profile.avatar_path)}
                alt={profile.full_name || "Profile portrait"}
                className="h-28 w-28 rounded-full border border-border object-cover"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-bold sm:text-4xl">{profile?.full_name || "Ashwinraj B"}</h1>
              <p className="mt-2 text-lg text-muted-foreground">{profile?.headline}</p>
              <p className="mt-2 text-sm text-muted-foreground">{profile?.tagline}</p>
              {profile?.location ? <p className="mt-3 text-sm text-muted-foreground">{profile.location}</p> : null}
            </div>
            <Button asChild variant="secondary">
              <a href={profileUrl} target="_blank" rel="noreferrer">
                <Linkedin className="mr-2 h-4 w-4" /> Open LinkedIn <ArrowUpRight className="ml-2 h-3 w-3" />
              </a>
            </Button>
          </div>
          {profile?.about ? (
            <div className="mt-8 max-w-4xl space-y-3 text-sm leading-relaxed text-muted-foreground">
              {profile.about.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : null}
        </FloatingSection>

        <FloatingSection title="Experience" index="02">
          {experiences.isLoading ? <p className="text-sm text-muted-foreground">Loading experience…</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {(experiences.data ?? []).map((item) => (
              <FloatingCard key={item.id} className="space-y-2 p-5">
                <div className="flex items-center gap-2 text-link"><BriefcaseBusiness className="h-4 w-4" /><span className="text-xs uppercase tracking-wide">Experience</span></div>
                <h3 className="font-semibold">{item.role}</h3>
                <p className="text-sm text-link">{item.company}</p>
                <p className="text-xs text-muted-foreground">{item.period}</p>
                {item.description ? <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
              </FloatingCard>
            ))}
          </div>
          {!experiences.isLoading && !experiences.data?.length ? <p className="text-sm text-muted-foreground">No experience entries have been added yet.</p> : null}
        </FloatingSection>

        <FloatingSection title="Education" index="03">
          <div className="grid gap-4 sm:grid-cols-2">
            {(education.data ?? []).map((item) => (
              <FloatingCard key={item.id} className="space-y-2 p-5">
                <div className="flex items-center gap-2 text-link"><GraduationCap className="h-4 w-4" /><span className="text-xs uppercase tracking-wide">Education</span></div>
                <h3 className="font-semibold">{item.school}</h3>
                {item.degree ? <p className="text-sm text-link">{item.degree}</p> : null}
                {item.period ? <p className="text-xs text-muted-foreground">{item.period}</p> : null}
                {item.description ? <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
              </FloatingCard>
            ))}
          </div>
          {!education.data?.length ? <p className="text-sm text-muted-foreground">No education entries have been added yet.</p> : null}
        </FloatingSection>

        <FloatingSection title="Skills" index="04">
          <div className="flex flex-wrap gap-2">
            {(skills.data ?? []).map((item) => (
              <span key={item.id} className="rounded-full border border-border bg-secondary/70 px-3 py-1.5 text-sm">
                {item.name}
              </span>
            ))}
          </div>
          {!skills.data?.length ? <p className="text-sm text-muted-foreground">No skills have been added yet.</p> : null}
        </FloatingSection>

        <FloatingSection title="Licenses & certifications" index="05">
          <div className="grid gap-3 sm:grid-cols-2">
            {(certifications.data ?? []).map((item) => {
              const url = item.file_path ? getPublicUrl(CERTIFICATES_BUCKET, item.file_path) : "";
              return (
                <FloatingCard key={item.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="font-medium">{item.name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{item.issuer} {item.year ? `· ${item.year}` : ""}</p>
                  </div>
                  {url ? <a className="shrink-0 text-xs font-medium text-link hover:underline" href={url} target="_blank" rel="noreferrer">View <ArrowUpRight className="inline h-3 w-3" /></a> : null}
                </FloatingCard>
              );
            })}
          </div>
          {!certifications.data?.length ? <p className="text-sm text-muted-foreground">No certifications have been added yet.</p> : null}
        </FloatingSection>

        <FloatingSection title="Public posts" index="06">
          {posts.isError ? (
            <p className="text-sm text-muted-foreground">The LinkedIn posts table is not available yet. Apply the included Supabase migration, then import your LinkedIn Shares.csv or ZIP from Admin.</p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {(posts.data ?? []).map((post) => (
              <FloatingCard key={post.id} className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{formatDate(post.posted_at)}</span>
                  <span className="rounded-full border border-border px-2 py-0.5">Public</span>
                </div>
                {post.commentary ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{post.commentary}</p> : null}
                <a href={post.post_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
                  View LinkedIn post <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </FloatingCard>
            ))}
          </div>
          {!posts.isLoading && !posts.isError && !posts.data?.length ? (
            <p className="text-sm text-muted-foreground">No public posts have been imported yet. Import Shares.csv in Admin to keep this section current.</p>
          ) : null}
        </FloatingSection>

        <FloatingSection title="Selected connections" index="07">
          <p className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" /> {connections.data?.length ?? 0} connection(s) have been approved for public display.
          </p>
          {connections.isError ? <p className="text-sm text-muted-foreground">Connection data will appear after the LinkedIn data migration and import are complete.</p> : null}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(connections.data ?? []).map((person) => (
              <FloatingCard key={person.id} className="p-4">
                <h3 className="font-semibold">{[person.first_name, person.last_name].filter(Boolean).join(" ") || "LinkedIn connection"}</h3>
                {person.position ? <p className="mt-1 text-sm text-muted-foreground">{person.position}</p> : null}
                {person.company ? <p className="text-sm text-muted-foreground">{person.company}</p> : null}
                {person.profile_url ? <a className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-link hover:underline" href={person.profile_url} target="_blank" rel="noreferrer">Public profile <ArrowUpRight className="h-3 w-3" /></a> : null}
              </FloatingCard>
            ))}
          </div>
          {!connections.isLoading && !connections.isError && !connections.data?.length ? (
            <p className="text-sm text-muted-foreground">Connections are private by default. After importing your LinkedIn Connections.csv, selectively publish names and public profile links from Admin. Email addresses are never imported or displayed.</p>
          ) : null}
        </FloatingSection>

        <div className="rounded-2xl border border-border bg-card/60 p-5 text-sm leading-relaxed text-muted-foreground">
          LinkedIn does not provide a generally available API for a personal account's complete posts and first-degree connection list. This page uses the profile data already in Supabase plus the LinkedIn data export you choose to import. Public posts can be displayed automatically after import; connection details stay hidden until you explicitly approve them. The page refreshes its Supabase data periodically and does not scrape LinkedIn or expose private messages.
        </div>
      </main>
    </div>
  );
}
