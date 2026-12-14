import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight, AppWindow, Award, BriefcaseBusiness, ExternalLink, GraduationCap,
  Linkedin, MapPin, Sparkles, Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FloatingCard, FloatingSection } from "@/components/Floating";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  fetchCertifications, fetchEducation, fetchExperiences, fetchProjects,
  fetchSettings, fetchSkills, portfolioKeys,
} from "@/lib/portfolio";
import {
  fetchLinkedInApps, fetchLinkedInInterests, fetchLinkedInPosts,
} from "@/lib/linkedin-social";
import { CERTIFICATES_BUCKET, MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";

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
  const apps = useQuery({ queryKey: ["linkedin-connected-apps"], queryFn: fetchLinkedInApps, staleTime: 5 * 60 * 1000 });
  const interests = useQuery({ queryKey: ["linkedin-interests"], queryFn: fetchLinkedInInterests, staleTime: 5 * 60 * 1000 });
  const [activeInterestCategory, setActiveInterestCategory] = useState("Companies");
  const interestCategories = ["Companies", "Groups", "Newsletters", "Schools"];
  const visibleInterests = (interests.data ?? []).filter(
    (item) => item.category.toLowerCase() === activeInterestCategory.toLowerCase(),
  );

  const profile = settings.data;
  const about = profile?.about?.trim() || "";
  const latestExperience = (experiences.data ?? []).slice(0, 5);
  const latestEducation = (education.data ?? []).slice(0, 5);
  const latestCertifications = [...(certifications.data ?? [])]
    .sort((a, b) => Number.parseInt(b.year || "0", 10) - Number.parseInt(a.year || "0", 10))
    .slice(0, 5);
  const featuredProjects = (projects.data ?? []).slice(0, 5);
  const allSkills = skills.data ?? [];
  const latestPosts = (posts.data ?? []).slice(0, 5);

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
                {profile?.avatar_path || profile?.avatar_external_url ? (
                  <img
                    src={profile.avatar_path ? getPublicUrl(MEDIA_BUCKET, profile.avatar_path) : profile.avatar_external_url}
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
                  {post.media_url ? (
                    <img src={post.media_url} alt="LinkedIn post attachment" loading="lazy" className="mt-4 max-h-80 w-full rounded-xl border border-border/70 object-contain" />
                  ) : null}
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

        <FloatingSection id="linkedin-featured" index="03" title="Projects">
          {featuredProjects.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {featuredProjects.map((project) => (
                <FloatingCard key={project.id} className="flex h-full flex-col p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
                    {project.image_path ? (
                      <img src={getPublicUrl(MEDIA_BUCKET, project.image_path)} alt={project.title} loading="lazy" className="h-40 w-full shrink-0 rounded-xl border border-border/70 object-cover sm:h-32 sm:w-44" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold">{project.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>
                      {project.tech?.length ? <div className="mt-3 flex flex-wrap gap-1.5">{project.tech.map((tech) => <Badge key={tech} variant="secondary">{tech}</Badge>)}</div> : null}
                      <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium">
                        {project.repo_url ? <a href={project.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">Source code <ArrowUpRight className="h-3 w-3" /></a> : null}
                        {project.demo_url ? <a href={project.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">Live project <ArrowUpRight className="h-3 w-3" /></a> : null}
                      </div>
                    </div>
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

        <FloatingSection id="linkedin-connected-apps" index="06" title="Connected apps">
          {apps.isLoading ? <p className="text-sm text-muted-foreground">Loading connected apps…</p> : null}
          {apps.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {apps.data.map((app) => (
                <FloatingCard key={app.id} className="flex min-w-0 items-center gap-3 p-4">
                  {app.logo_url ? (
                    <img src={app.logo_url} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl border border-border/70 object-contain p-1" />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary"><AppWindow className="h-5 w-5 text-link" /></div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">{app.app_name}</h3>
                    {app.description ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{app.description}</p> : null}
                    {app.app_url ? <a href={app.app_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">Open app <ExternalLink className="h-3 w-3" /></a> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : !apps.isLoading ? (
            <p className="text-sm text-muted-foreground">No connected apps have been selected for display yet.</p>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-certifications" index="07" title="Licenses & certifications">
          {latestCertifications.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {latestCertifications.map((item) => (
                <FloatingCard key={item.id} className="p-5">
                  <div className="flex min-w-0 gap-4">
                    {(item.preview_path || (item.file_type?.startsWith("image/") ? item.file_path : "")) ? (
                      <img
                        src={getPublicUrl(CERTIFICATES_BUCKET, item.preview_path || item.file_path)}
                        alt={item.name + " certificate preview"}
                        loading="lazy"
                        className="h-16 w-24 shrink-0 rounded-lg border border-border/70 bg-background object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary"><Award className="h-5 w-5 text-link" /></div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.issuer}</p>
                      <p className="mt-2 text-xs font-mono text-muted-foreground">{item.year}</p>
                      {item.file_path ? (
                        <a href={getPublicUrl(CERTIFICATES_BUCKET, item.file_path)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-link hover:underline">
                          View certificate <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No certifications have been added yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/certifications/"} target="_blank" rel="noreferrer">View licenses & certifications on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-skills" index="08" title={`Skills (${allSkills.length})`}>
          {allSkills.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {allSkills.map((skill) => (
                <div key={skill.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-border/70 px-4 py-3">
                  <Wrench className="h-4 w-4 shrink-0 text-link" />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{skill.name}</p>
                    {skill.category ? <p className="mt-0.5 text-xs text-muted-foreground">{skill.category}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No skills have been added yet.</p>}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/skills/"} target="_blank" rel="noreferrer"><Wrench className="h-4 w-4" />View skills on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <FloatingSection id="linkedin-interests" index="09" title="Interests">
          <div className="mb-5 flex flex-wrap gap-2" aria-label="Interest categories">
            {interestCategories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeInterestCategory === category}
                onClick={() => setActiveInterestCategory(category)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeInterestCategory === category
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-secondary"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          {interests.isLoading ? <p className="text-sm text-muted-foreground">Loading interests…</p> : null}
          {visibleInterests.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleInterests.map((interest) => (
                <FloatingCard key={interest.id} className="flex min-w-0 items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">{interest.name}</h3>
                    {interest.followers ? <p className="mt-1 text-xs text-muted-foreground">{interest.followers}</p> : null}
                    {interest.description ? <p className="mt-2 text-sm text-muted-foreground">{interest.description}</p> : null}
                  </div>
                  <div className="shrink-0">
                    <Badge variant="secondary">{interest.is_following ? "Following" : "Listed"}</Badge>
                    {interest.profile_url ? <a href={interest.profile_url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 text-xs font-medium text-link hover:underline">View <ExternalLink className="h-3 w-3" /></a> : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : !interests.isLoading ? (
            <p className="text-sm text-muted-foreground">No {activeInterestCategory.toLowerCase()} have been selected for display yet.</p>
          ) : null}
          {profile?.linkedin_url ? <a className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline" href={profile.linkedin_url + "/details/interests/"} target="_blank" rel="noreferrer">View interests on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a> : null}
        </FloatingSection>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
          <Link to="/" className="text-sm text-link hover:underline">← Back to portfolio</Link>
          {profile?.linkedin_url ? <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline">Follow on LinkedIn <ArrowUpRight className="h-4 w-4" /></a> : null}
        </div>
      </main>
    </div>
  );
}
