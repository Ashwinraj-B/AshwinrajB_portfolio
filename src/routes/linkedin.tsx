import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Github,
  GraduationCap,
  House,
  Linkedin,
  MapPin,
  Sparkles,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FloatingCard, FloatingSection } from "@/components/Floating";
import { LicenseCertificationList } from "@/components/LicenseCertificationList";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  fetchCertifications,
  fetchEducation,
  fetchExperiences,
  fetchProjects,
  fetchSettings,
  fetchSkills,
  portfolioKeys,
} from "@/lib/portfolio";
import { fetchLinkedInPosts } from "@/lib/linkedin-social";
import { MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";
import { getLinkedInProfileUrl } from "@/lib/linkedin-profile";
import { PersonSchema } from "@/components/PersonSchema";

export const Route = createFileRoute("/linkedin")({
  head: () => ({
    meta: [
      { title: "Ashwinraj B | LinkedIn Profile & Portfolio Companion" },
      {
        name: "description",
        content:
          "The portfolio companion to Ashwinraj B’s official LinkedIn profile, bringing together professional experience, education, projects, certifications and public updates.",
      },
      { property: "og:title", content: "Ashwinraj B | LinkedIn Profile & Portfolio Companion" },
      {
        property: "og:description",
        content:
          "Explore Ashwinraj B’s professional experience, education, projects, certifications and public updates.",
      },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: "https://ashwinraj-b.vercel.app/linkedin" },
      { property: "og:image", content: "https://ashwinraj-b.vercel.app/images/hero-bg.jpg" },
      { property: "og:image:alt", content: "Ashwinraj B professional portfolio" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Ashwinraj B | LinkedIn Profile & Portfolio Companion" },
      {
        name: "twitter:description",
        content:
          "Professional experience, education, projects, certifications and public updates from Ashwinraj B.",
      },
      { name: "twitter:image", content: "https://ashwinraj-b.vercel.app/images/hero-bg.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://ashwinraj-b.vercel.app/linkedin" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.settings,
        queryFn: fetchSettings,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.experiences,
        queryFn: fetchExperiences,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.education,
        queryFn: fetchEducation,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.certifications,
        queryFn: fetchCertifications,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.skills,
        queryFn: fetchSkills,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: portfolioKeys.projects,
        queryFn: fetchProjects,
        staleTime: 60_000,
      }),
      context.queryClient.ensureQueryData({
        queryKey: ["linkedin-posts"],
        queryFn: fetchLinkedInPosts,
        staleTime: 5 * 60 * 1000,
      }),
    ]),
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
  const settings = useQuery({
    queryKey: portfolioKeys.settings,
    queryFn: fetchSettings,
    staleTime: 60_000,
  });
  const experiences = useQuery({
    queryKey: portfolioKeys.experiences,
    queryFn: fetchExperiences,
    staleTime: 60_000,
  });
  const education = useQuery({
    queryKey: portfolioKeys.education,
    queryFn: fetchEducation,
    staleTime: 60_000,
  });
  const certifications = useQuery({
    queryKey: portfolioKeys.certifications,
    queryFn: fetchCertifications,
    staleTime: 60_000,
  });
  const skills = useQuery({
    queryKey: portfolioKeys.skills,
    queryFn: fetchSkills,
    staleTime: 60_000,
  });
  const projects = useQuery({
    queryKey: portfolioKeys.projects,
    queryFn: fetchProjects,
    staleTime: 60_000,
  });
  const posts = useQuery({
    queryKey: ["linkedin-posts"],
    queryFn: fetchLinkedInPosts,
    staleTime: 5 * 60 * 1000,
  });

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
  const linkedinUrl = getLinkedInProfileUrl(profile?.linkedin_url);

  return (
    <div className="min-h-screen text-foreground">
      <PersonSchema
        name={profile?.full_name}
        headline={profile?.headline}
        linkedinUrl={linkedinUrl}
        githubUrl={profile?.github_url}
      />
      <a href="#main-content" className="portfolio-skip-link">
        Skip to LinkedIn content
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 px-3 backdrop-blur-xl sm:px-6">
        <nav
          aria-label="Profile navigation"
          className="mx-auto flex max-w-6xl items-center justify-between gap-2 py-3"
        >
          <Link to="/" className="min-w-0 truncate font-display text-sm font-semibold">
            Ashwinraj B{" "}
            <span className="hidden text-muted-foreground sm:inline">/ LinkedIn profile</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button asChild size="sm" variant="ghost">
              <Link to="/" aria-label="Portfolio home" title="Portfolio home" className="gap-1.5">
                <House className="h-4 w-4" aria-hidden="true" />
                <span className="hidden min-[420px]:inline">Portfolio</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link
                to="/github"
                aria-label="GitHub profile"
                title="GitHub profile"
                className="gap-1.5"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span className="hidden min-[420px]:inline">GitHub</span>
              </Link>
            </Button>
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl space-y-6 px-3 py-5 pb-14 outline-none sm:space-y-8 sm:px-6 sm:py-8 lg:py-10"
      >
        <section className="float-panel overflow-hidden rounded-3xl">
          <div
            className="relative h-28 overflow-hidden bg-[var(--panel-solid)] bg-cover bg-center sm:h-40 lg:h-48"
            style={
              profile?.hero_image_path
                ? {
                    backgroundImage: `linear-gradient(90deg, rgb(0 0 0 / .45), rgb(0 0 0 / .08)), url("${getPublicUrl(MEDIA_BUCKET, profile.hero_image_path)}")`,
                  }
                : undefined
            }
          >
            {!profile?.hero_image_path ? (
              <div className="hero-surface absolute inset-0" aria-hidden="true" />
            ) : null}
          </div>
          <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 xl:flex-row xl:items-end xl:justify-between">
              <div className="flex w-full min-w-0 flex-col items-center gap-4 sm:flex-row sm:items-end sm:flex-1">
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
                <div className="min-w-0 flex-1 pb-1 text-center sm:text-left">
                  <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    {profile?.full_name || "Ashwinraj B"}
                  </h1>
                  <p className="mt-2 max-w-3xl text-base text-muted-foreground sm:text-lg">
                    {profile?.headline || "Professional profile"}
                  </p>
                  {profile?.location ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {profile.location}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex w-full flex-wrap justify-center gap-2 sm:justify-start xl:w-auto xl:shrink-0 xl:justify-end">
                {linkedinUrl ? (
                  <Button asChild>
                    <a href={linkedinUrl} target="_blank" rel="me noopener noreferrer">
                      <Linkedin className="mr-2 h-4 w-4" />
                      Open LinkedIn <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Add your LinkedIn profile URL in Admin.
                  </p>
                )}
                <Button asChild variant="outline">
                  <Link to="/github">View GitHub</Link>
                </Button>
              </div>
            </div>
            {profile?.tagline ? (
              <p className="mt-5 border-t border-border/70 pt-4 text-sm text-muted-foreground">
                {profile.tagline}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <Badge variant="secondary">
                <Sparkles className="mr-1 h-3 w-3" />
                Portfolio companion
              </Badge>
              {profile?.email ? (
                <a
                  href={`mailto:${profile.email}`}
                  className="rounded-full border border-border px-3 py-1 text-xs text-link hover:bg-secondary"
                >
                  Contact
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <FloatingSection id="linkedin-about" index="01" title="About">
          {about ? (
            <div className="max-w-4xl space-y-3 text-sm leading-7 text-muted-foreground">
              {about
                .split("\n")
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Add your About summary in Admin → Profile.
            </p>
          )}
          {linkedinUrl ? (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="me noopener noreferrer"
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
            >
              View full About profile on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-activity" index="02" title="Activity">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Latest five public posts and updates</p>
            {linkedinUrl ? (
              <a
                href={getLinkedInProfileUrl(profile?.linkedin_url, "recent-activity/all")}
                target="_blank"
                rel="me noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline"
              >
                View all activity <ArrowUpRight className="h-3 w-3" />
              </a>
            ) : null}
          </div>
          {posts.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading recent activity…</p>
          ) : null}
          {latestPosts.length ? (
            <div className="flex flex-col gap-4">
              {latestPosts.map((post) => (
                <FloatingCard key={post.id} className="w-full p-5 sm:p-6">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                    {post.content || "LinkedIn update"}
                  </p>
                  {post.media_url ? (
                    <img
                      src={post.media_url}
                      alt="LinkedIn post attachment"
                      loading="lazy"
                      className="mt-4 max-h-80 w-full rounded-xl border border-border/70 object-contain"
                    />
                  ) : null}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(post.posted_at)}
                    </span>
                    {post.share_url ? (
                      <a
                        href={post.share_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline"
                      >
                        Open post <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : !posts.isLoading ? (
            <p className="text-sm text-muted-foreground">
              No public posts have been imported yet. Import Shares.csv or Posts.csv from Admin →
              LinkedIn import.
            </p>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-featured" index="03" title="Projects">
          {featuredProjects.length ? (
            <div className="flex flex-col gap-4">
              {featuredProjects.map((project) => (
                <FloatingCard key={project.id} className="w-full overflow-hidden p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                    {project.image_path ? (
                      <img
                        src={getPublicUrl(MEDIA_BUCKET, project.image_path)}
                        alt={project.title}
                        loading="lazy"
                        className="h-40 w-full shrink-0 rounded-xl border border-border/70 object-cover sm:h-32 sm:w-44"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold">{project.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {project.summary}
                      </p>
                      {project.tech?.length ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.tech.map((tech) => (
                            <Badge key={tech} variant="secondary">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                      <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium">
                        {project.repo_url ? (
                          <a
                            href={project.repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-link hover:underline"
                          >
                            Source code <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : null}
                        {project.demo_url ? (
                          <a
                            href={project.demo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-link hover:underline"
                          >
                            Live project <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No featured projects have been selected in Admin yet.
            </p>
          )}
        </FloatingSection>

        <FloatingSection id="linkedin-experience" index="04" title="Experience">
          {latestExperience.length ? (
            <div className="space-y-3">
              {latestExperience.map((item) => (
                <FloatingCard key={item.id} className="flex min-w-0 gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <BriefcaseBusiness className="h-5 w-5 text-link" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{item.role}</h3>
                    <p className="mt-1 text-sm text-link">{item.company}</p>
                    {item.period ? (
                      <p className="mt-1 text-xs text-muted-foreground">{item.period}</p>
                    ) : null}
                    {item.description ? (
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No experience records are available yet.
            </p>
          )}
          {linkedinUrl ? (
            <a
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
              href={getLinkedInProfileUrl(profile?.linkedin_url, "details/experience")}
              target="_blank"
              rel="me noopener noreferrer"
            >
              View full experience on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-education" index="05" title="Education">
          {latestEducation.length ? (
            <div className="space-y-3">
              {latestEducation.map((item) => (
                <FloatingCard key={item.id} className="flex min-w-0 gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <GraduationCap className="h-5 w-5 text-link" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{item.school}</h3>
                    {item.degree ? <p className="mt-1 text-sm text-link">{item.degree}</p> : null}
                    {item.period ? (
                      <p className="mt-1 text-xs text-muted-foreground">{item.period}</p>
                    ) : null}
                    {item.description ? (
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </FloatingCard>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No education records are available yet.</p>
          )}
          {linkedinUrl ? (
            <a
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
              href={getLinkedInProfileUrl(profile?.linkedin_url, "details/education")}
              target="_blank"
              rel="me noopener noreferrer"
            >
              View full education on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-certifications" index="06" title="Licenses & certifications">
          {latestCertifications.length ? (
            <LicenseCertificationList items={latestCertifications} />
          ) : (
            <p className="text-sm text-muted-foreground">No certifications have been added yet.</p>
          )}
          {linkedinUrl ? (
            <a
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
              href={getLinkedInProfileUrl(profile?.linkedin_url, "details/certifications")}
              target="_blank"
              rel="me noopener noreferrer"
            >
              View licenses & certifications on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <FloatingSection id="linkedin-skills" index="07" title={`Skills (${allSkills.length})`}>
          {allSkills.length ? (
            <div className="flex flex-wrap gap-2">
              {allSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border border-border/70 bg-secondary/30 px-3 py-2"
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0 text-link" />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{skill.name}</p>
                    {skill.category ? (
                      <p className="ml-1 text-[11px] text-muted-foreground">{skill.category}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No skills have been added yet.</p>
          )}
          {linkedinUrl ? (
            <a
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-link hover:underline"
              href={getLinkedInProfileUrl(profile?.linkedin_url, "details/skills")}
              target="_blank"
              rel="me noopener noreferrer"
            >
              <Wrench className="h-4 w-4" />
              View skills on LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </FloatingSection>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
          <Link to="/" className="text-sm text-link hover:underline">
            ← Back to portfolio
          </Link>
          {linkedinUrl ? (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="me noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline"
            >
              Follow on LinkedIn <ArrowUpRight className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      </main>
    </div>
  );
}
