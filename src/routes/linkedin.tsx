import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight, Award, BriefcaseBusiness, GraduationCap,
  Linkedin, MapPin, Sparkles, Users, Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FloatingCard, FloatingSection } from "@/components/Floating";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  fetchCertifications, fetchEducation, fetchExperiences, fetchProjects,
  fetchSettings, fetchSkills, portfolioKeys,
} from "@/lib/portfolio";
import { fetchLinkedInConnections, fetchLinkedInPosts } from "@/lib/linkedin-social";
import { MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";

export const Route = createFileRoute("/linkedin")({
  head: () => ({
    meta: [
      { title: "LinkedIn — Ashwinraj B" },
      { name: "description", content: "Professional profile, recent activity, featured work, experience, education, certifications and skills of Ashwinraj B." },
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
  const education = useQuery({ queryKey: portfolioKeys.education, queryFn: fetchEducation });
  const certifications = useQuery({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications });
  const skills = useQuery({ queryKey: portfolioKeys.skills, queryFn: fetchSkills });
  const projects = useQuery({ queryKey: portfolioKeys.projects, queryFn: fetchProjects });
  const posts = useQuery({ queryKey: ["linkedin-posts"], queryFn: fetchLinkedInPosts, staleTime: 5 * 60 * 1000 });
  const connections = useQuery({ queryKey: ["linkedin-connections"], queryFn: fetchLinkedInConnections, staleTime: 5 * 60 * 1000 });

  const profile = settings.data;
  const about = profile?.about?.trim() || "";
  const latestExperience = (experiences.data ?? []).slice(0, 5);
  const latestEducation = (education.data ?? []).slice(0, 5);
  const latestCertifications = [...(certifications.data ?? [])]
    .sort((a, b) => Number.parseInt(b.year || "0", 10) - Number.parseInt(a.year || "0", 10))
    .slice(0, 5);
  const featuredProjects = (projects.data ?? []).slice(0, 5);
  const featuredSkills = (skills.data ?? []).slice(0, 5);
  const latestPosts = (posts.data ?? []).slice(0, 5);
  const sharedConnections = (connections.data ?? []).slice(0, 5);

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 px-3 backdrop-blur-xl sm:px-6">
        <nav aria-label="Profile navigation" className="mx-auto flex max-w-6xl items-center justify-between gap-2 py-3">
          <Link to="/" className="min-w-0 truncate font-display text-sm font-semibold">
            Ashwinraj B <span className="hidden text-muted-foreground sm:inline">/ LinkedIn profile</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button asChild size="sm" variant="ghost"><Link to="/">Portfolio</Link></Button>
            <Button asChild size="sm" variant="ghost"><Link to="/github">GitHub</Link></Button>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-3 py-5 pb-14 sm:space-y-8 sm:px-6 sm:py-8 lg:py-10">
        <section className="float-panel overflow-hidden rounded-3xl">
          <div
            className="relative h-28 overflow-hidden bg-[var(--panel-solid)] bg-cover bg-center sm:h-40 lg:h-48"
            style={profile?.hero_image_path ? { backgroundImage: `linear-gradient(90deg, rgb(0 0 0 / .45), rgb(0 0 0 / .08)), url("${getPublicUrl(MEDIA_BUCKET, profile.hero_image_path)}")` } : undefined}
          >
            {!profile?.hero_image_path ? <div className="hero-surface absolute inset-0" aria-hidden="true" /> : null}
          </div>
          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
                {profile?.avatar_path ? (
                  <img
                    src={getPublicUrl(MEDIA_BUCKET, profile.avatar_path)}
                    alt={profile.full_name}
                    className="h-28 w-28 rounded-full border-4 border-background object-cover shadow-xl sm:h-36 sm:w-36"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-background bg-secondary text-3xl font-semibold shadow-xl sm:h-36 sm:w-36">
                    {profile?.full_name?.slice(0, 1) || "A"}
                  </div>
                )}
                <div className="min-w-0 pb-1 text-center sm:text-left">
                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{profile?.full_name || "Ashwinraj B"}</h1>
                  <p className="mt-2 max-w-3xl text-base text-muted-foreground sm:text-lg">{profile?.headline || "Professional profile"}</p>
                  {profile?.location ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />{profile.location}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-center gap-2 sm:justify-end">
                {profile?.linkedin_url ? (
                  <Button asChild>
                    <a href={profile.linkedin_url} target="_blank" rel="noreferrer">
                      <Linkedin className="mr-2 h-4 w-4" />Open LinkedIn <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">Add your LinkedIn profile URL in Admin.</p>
                )}
                <Button asChild variant="outline"><Link to="/github">View GitHub</Link></Button>
              </div>
            </div>
            {profile?.tagline ? <p className="mt-5 border-t border-border/70 pt-4 text-sm text-muted-foreground">{profile.tagline}</p> : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <Badge variant="secondary"><Sparkles className="mr-1 h-3 w-3" />Professional profile</Badge>
              {profile?.email ? <a href={`mailto:${profile.email}`} className="rounded-full border border-border px-3 py-1 text-xs text-link hover:bg-secondary">Contact</a> : null}
            </div>
          </div>
        </section>

        <FloatingSection id="linkedin-about" index="01" title="About">
          {about ? (
            <div className="max-w-4xl space-y-3 text-sm leading-7 text-muted-foreground">
              {about.split("\n").filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          ) : <p className="text-sm text-muted-foreground">Add your About summary in Admin → Profile.</p>}
          {profile?.linkedin_url ? (
            <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline">
              View full About profile on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-activity" index="02" title="Activity">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Latest five public posts and updates</p>
            {profile?.linkedin_url ? (
              <a href={profile.linkedin_url + "/recent-activity/all/"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">
                View all activity <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : null}
          </div>
          {posts.isLoading ? <p className="text-sm text-muted-foreground">Loading recent activity…</p> : null}
          {latestPosts.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {latestPosts.map((post) => (
                <FloatingCard key={post.id} className="h-full p-5 sm:p-6">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{post.content || "LinkedIn update"}</p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">{formatDate(post.posted_at)}</span>
                    {post.share_url ? (
                      <a href={post.share_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">
                        Open post <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : !posts.isLoading ? (
            <p className="text-sm text-muted-foreground">No public posts have been imported yet. Import Shares.csv or Posts.csv from Admin → LinkedIn import.</p>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-featured" index="03" title="Featured projects">
          {featuredProjects.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {featuredProjects.map((project) => (
                <FloatingCard key={project.id} className="flex h-full flex-col p-5 sm:p-6">
                  <h3 className="break-words font-semibold">{project.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
                  {project.tech?.length ? <div className="mt-3 flex flex-wrap gap-1.5">{project.tech.slice(0, 5).map((tech) => <Badge key={tech} variant="secondary">{tech}</Badge>)}</div> : null}
                  <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium">
                    {project.repo_url ? <a href={project.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">Source code <ArrowUpRight className="h-3 w-3" /></a> : null}
                    {project.demo_url ? <a href={project.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">Live project <ArrowUpRight className="h-3 w-3" /></a> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No featured projects have been selected in Admin yet.</p>}
        </FloatingSection>

        <FloatingSection id="linkedin-experience" index="04" title="Experience">
          {latestExperience.length ? (
            <div className="space-y-3">
              {latestExperience.map((item) => (
                <FloatingCard key={item.id} className="flex min-w-0 gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary"><BriefcaseBusiness className="h-5 w-5 text-link" /></div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{item.role}</h3>
                    <p className="mt-1 text-sm text-link">{item.company}</p>
                    {item.period ? <p className="mt-1 text-xs text-muted-foreground">{item.period}</p> : null}
                    {item.description ? <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No experience records are available yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/experience/"} target="_blank" rel="noreferrer">View full experience on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-education" index="05" title="Education">
          {latestEducation.length ? (
            <div className="space-y-3">
              {latestEducation.map((item) => (
                <FloatingCard key={item.id} className="flex min-w-0 gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary"><GraduationCap className="h-5 w-5 text-link" /></div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{item.school}</h3>
                    {item.degree ? <p className="mt-1 text-sm text-link">{item.degree}</p> : null}
                    {item.period ? <p className="mt-1 text-xs text-muted-foreground">{item.period}</p> : null}
                    {item.description ? <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No education records are available yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/education/"} target="_blank" rel="noreferrer">View full education on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-certifications" index="06" title="Licenses & certifications">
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
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/certifications/"} target="_blank" rel="noreferrer">View licenses & certifications on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-skills" index="07" title="Skills">
          {featuredSkills.length ? (
            <div className="flex flex-wrap gap-2">
              {featuredSkills.map((skill) => <Badge key={skill.id} variant="secondary" className="px-3 py-1.5 text-sm">{skill.name}</Badge>)}
            </div>
          ) : <p className="text-sm text-muted-foreground">No skills have been added yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/skills/"} target="_blank" rel="noreferrer"><Wrench className="h-4 w-4" />View skills on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-connections" index="08" title="Shared connections">
          {sharedConnections.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sharedConnections.map((person) => (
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
          <Link to="/" className="text-sm text-link hover:underline">← Back to portfolio</Link>
          {profile?.linkedin_url ? <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline">Follow on LinkedIn <ArrowUpRight className="h-4 w-4" /></a> : null}
        </div>
      </main>
    </div>
  );
}
