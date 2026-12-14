import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchCertifications,
  fetchEducation,
  fetchExperiences,
  fetchMemorableImages,
  fetchProjects,
  fetchSettings,
  fetchSkills,
  portfolioKeys,
} from "@/lib/portfolio";
import { CERTIFICATES_BUCKET, MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";
import { fetchGithubProfile, fetchGithubRepos, githubUsername, mergeProjects } from "@/lib/github";
import { ProjectReadmeHover, ReadmeButton } from "@/components/ProjectReadmeHover";
import { CertificateHover } from "@/components/CertificateHover";
import { MemoryGallery } from "@/components/MemoryGallery";
import { CtaLink, FloatingCard, FloatingSection } from "@/components/Floating";
import { DracoFrame } from "@/components/draco/Draco";
import { useIsAdmin, useSession } from "@/hooks/useAuth";
import { useDragon } from "@/hooks/useDragon";
import { useTheme } from "@/hooks/useTheme";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ashwinraj B — AI & Data Science Engineer Portfolio" },
      {
        name: "description",
        content:
          "Portfolio of Ashwinraj B: AI & Data Science student, Corizo and IIT Patna intern, building ML systems, Android apps and the #100ProjectsChallenge.",
      },
      { property: "og:title", content: "Ashwinraj B — AI & Data Science Engineer Portfolio" },
      {
        property: "og:description",
        content:
          "AI/ML projects, internships, skills and certifications — a live portfolio built by Ashwinraj B.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

/** Joins a profile URL with a sub-path/query, e.g. profileUrl("https://x.com/me/", "/details/skills/"). */
function profileUrl(base: string | undefined, suffix: string): string {
  return base ? `${base.replace(/\/+$/, "")}${suffix}` : "";
}

function ProfileLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof Github;
  children: React.ReactNode;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 text-sm font-medium text-link hover:underline"
    >
      <Icon className="h-4 w-4" />
      {children}
      <ArrowUpRight className="h-3 w-3" />
    </a>
  );
}

const NAV_LINKS = [
  { href: "#about", label: "About" },
  { href: "#work", label: "Experience" },
  { href: "#education", label: "Education" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#certifications", label: "Certificates" },
  { href: "#memories", label: "Memories" },
];

function Home() {
  const { user } = useSession();
  const isAdmin = useIsAdmin(user?.id);
  const dragon = useDragon();
  const { theme } = useTheme();
  const heroRef = useRef<HTMLElement | null>(null);
  const [navVisible, setNavVisible] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setNavVisible(!entry.isIntersecting);
    }, { threshold: 0.01 });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const settings = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings });
  const experiences = useQuery({ queryKey: portfolioKeys.experiences, queryFn: fetchExperiences });
  const projects = useQuery({ queryKey: portfolioKeys.projects, queryFn: fetchProjects });
  const skills = useQuery({ queryKey: portfolioKeys.skills, queryFn: fetchSkills });
  const education = useQuery({ queryKey: portfolioKeys.education, queryFn: fetchEducation });
  const certs = useQuery({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications });
  const memories = useQuery({ queryKey: portfolioKeys.memories, queryFn: fetchMemorableImages });

  // Live from GitHub in the visitor's browser: new repositories appear without any redeploy.
  const ghUser = githubUsername(settings.data?.github_url);
  const ghRepos = useQuery({
    queryKey: ["github-repos", ghUser],
    queryFn: () => fetchGithubRepos(ghUser),
    enabled: !!ghUser,
    staleTime: 10 * 60 * 1000,
    retry: false, // rate-limited or offline: fall back to the saved projects
  });
  const ghProfile = useQuery({
    queryKey: ["github-profile", ghUser],
    queryFn: () => fetchGithubProfile(ghUser),
    enabled: !!ghUser,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const s = settings.data;
  const heroImage = s?.hero_image_path ? getPublicUrl(MEDIA_BUCKET, s.hero_image_path) : "";
  // Curate up to five rows per section in Admin. While an older database is awaiting
  // the preview migration, an undefined flag falls back to the first five saved rows.
  // Once the migration is applied, only explicitly selected rows (true) are shown.
  const homeExperiences = (experiences.data ?? []).filter((item) => item.show_on_home !== false).slice(0, 5);
  const homeEducation = (education.data ?? []).filter((item) => item.show_on_home !== false).slice(0, 5);
  const homeSkills = (skills.data ?? []).filter((item) => item.show_on_home !== false).slice(0, 5);
  const homeCertifications = (certs.data ?? []).filter((item) => item.show_on_home !== false).slice(0, 5);
  const homeMemories = (memories.data ?? []).filter((item) => item.show_on_home !== false).slice(0, 5);
  const allProjects = mergeProjects(
    (projects.data ?? []).filter((item) => item.show_on_home !== false),
    ghRepos.data,
    ghUser,
  ).filter((item) => item.show_on_home !== false).slice(0, 5);
  const categories = Array.from(new Set(homeSkills.map((k) => k.category)));
  // Prefer the LinkedIn-sourced About text; fall back to the GitHub bio until it is imported.
  const aboutText = s?.about?.trim() || ghProfile.data?.bio?.trim() || "";
  const totalStars = (ghRepos.data ?? []).reduce(
    (n, r) => n + (r.fork ? 0 : r.stargazers_count),
    0,
  );

  // Group certificates by category, keeping the order of first appearance (data is sorted by sort_order).
  const certGroups = (() => {
    const map = new Map<string, NonNullable<typeof certs.data>>();
    for (const c of homeCertifications) {
      const key = c.category?.trim() || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map, ([category, items]) => ({ category, items }));
  })();

  // Inner padding: the Dragon frames already supply their own.
  const pad = dragon ? "p-2 sm:p-3" : "p-5 sm:p-6 lg:p-7";
  const activeNavLinks = NAV_LINKS.filter((item) => {
    if (item.href === "#about") return Boolean(aboutText && s?.show_about_on_home !== false);
    if (item.href === "#work") return homeExperiences.length > 0;
    if (item.href === "#education") return homeEducation.length > 0;
    if (item.href === "#projects") return allProjects.length > 0;
    if (item.href === "#skills") return homeSkills.length > 0;
    if (item.href === "#certifications") return homeCertifications.length > 0;
    if (item.href === "#memories") return homeMemories.length > 0;
    return true;
  });

  /* ------------------------------ hero body ------------------------------ */
  const heroBody = (
    <div
      className={cn(
        "relative overflow-hidden",
        !dragon && "rounded-3xl",
        !dragon && heroImage && theme === "light" && "studio",
      )}
    >
      {heroImage ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black bg-no-repeat [background-position:15%_0%] [background-size:auto_230%] sm:[background-position:96%_0%] sm:[background-size:auto_210%]"
            style={{ backgroundImage: `url("${heroImage}")` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[var(--panel-solid)] via-[var(--panel-solid)]/80 to-transparent sm:via-[var(--panel-solid)]/55"
          />
        </>
      ) : (
        <div aria-hidden="true" className="hero-surface absolute inset-0" />
      )}
      <div
        className={cn(
          "relative z-10",
          dragon ? "px-2 py-6 sm:px-6 sm:py-10" : "px-6 py-14 sm:px-12 sm:py-20",
        )}
      >
        {settings.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-14 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <>
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              {s?.avatar_path ? (
                <img
                  src={getPublicUrl(MEDIA_BUCKET, s.avatar_path)}
                  alt={s.full_name}
                  className="h-28 w-28 shrink-0 rounded-full object-cover ring-2 ring-primary/70 ring-offset-2 ring-offset-transparent sm:h-32 sm:w-32"
                />
              ) : null}
              <div>
                <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5 text-link" />
                  Open to AI / ML & Data Science roles
                </p>
                <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] sm:text-6xl">
                  {s?.full_name}
                </h1>
              </div>
            </div>
            <p className="mt-5 max-w-2xl text-lg text-foreground/90">{s?.headline}</p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{s?.tagline}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {s?.email ? (
                <CtaLink href={`mailto:${s.email}`}>
                  <Mail className="h-4 w-4" /> Get in touch
                </CtaLink>
              ) : null}
              {s?.linkedin_url ? (
                <CtaLink href={s.linkedin_url} variant="secondary" external>
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </CtaLink>
              ) : null}
              {s?.github_url ? (
                <CtaLink href={s.github_url} variant="secondary" external>
                  <Github className="h-4 w-4" /> GitHub
                </CtaLink>
              ) : null}
              {s?.resume_url ? (
                <CtaLink href={s.resume_url} variant="ghost" external>
                  Résumé <ArrowUpRight className="h-4 w-4" />
                </CtaLink>
              ) : null}
            </div>

            {s?.location ? (
              <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" /> {s.location}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-foreground">
      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-10 pt-6 sm:space-y-8 sm:px-6">
        {/* Hero */}
        <section id="top" ref={heroRef} className="scroll-mt-24">
          {dragon ? (
            <DracoFrame variant="red-wing-crest" className="draco-section">
              {heroBody}
            </DracoFrame>
          ) : (
            <div className="float-panel overflow-hidden rounded-3xl">{heroBody}</div>
          )}
        </section>

        {/* Navigation appears only after the hero leaves the viewport. */}
        {navVisible ? (
          <header className="fixed inset-x-0 top-3 z-50 px-3 sm:px-6 animate-nav-drop">
            <nav aria-label="Main navigation" className="float-panel mx-auto flex max-w-7xl items-center gap-2 rounded-full px-3 py-2 sm:px-5">
              <a href="#top" className="hidden shrink-0 font-display text-sm font-semibold tracking-tight sm:block">
                {s?.full_name || "Portfolio"}
              </a>
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-xs sm:text-sm">
                {activeNavLinks.map((l) => (
                  <a key={l.href} className="shrink-0 rounded-full px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground sm:px-3" href={l.href}>
                    {l.label}
                  </a>
                ))}
                <Link to="/linkedin" className="shrink-0 rounded-full px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground sm:px-3">LinkedIn</Link>
                <Link to="/github" className="shrink-0 rounded-full px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground sm:px-3">GitHub</Link>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {isAdmin ? (
                  <Button asChild size="sm" variant="secondary" className="hidden sm:inline-flex">
                    <Link to="/admin">Admin</Link>
                  </Button>
                ) : null}
                <ThemeSwitcher />
              </div>
            </nav>
          </header>
        ) : null}

        {/* About */}
        {settings.isLoading || (aboutText && s?.show_about_on_home !== false) ? (
          <FloatingSection id="about" index="01" title="About">
            {settings.isLoading ? (
              <div>
                <p className="sr-only">Loading About section</p>
                <Skeleton className="mb-3 h-5 w-36" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : null}
            <div
              className={
                s?.about_image_path
                  ? "grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_16rem]"
                  : ""
              }
            >
              <div>
                <div className="max-w-3xl space-y-4 text-base leading-relaxed text-muted-foreground">
                  {aboutText
                    .split("\n")
                    .filter(Boolean)
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
                {ghProfile.data ? (
                  <ul className="mt-6 flex flex-wrap gap-2 text-xs">
                    {[
                      `${ghProfile.data.public_repos} public repositories`,
                      `${ghProfile.data.followers} followers`,
                      ...(totalStars ? [`${totalStars} stars earned`] : []),
                    ].map((t) => (
                      <li
                        key={t}
                        className="rounded-full border border-border bg-secondary/70 px-3 py-1 font-mono text-secondary-foreground"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                  <ProfileLink href={s?.linkedin_url ?? ""} icon={Linkedin}>
                    Connect on LinkedIn
                  </ProfileLink>
                  <ProfileLink href={s?.github_url ?? ""} icon={Github}>
                    Follow on GitHub
                  </ProfileLink>
                </div>
              </div>
              {s?.about_image_path ? (
                <img
                  src={getPublicUrl(MEDIA_BUCKET, s.about_image_path)}
                  alt={`${s.full_name} portrait`}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto aspect-[3/4] w-full max-w-64 rounded-2xl object-cover ring-1 ring-border md:order-last md:max-w-none"
                />
              ) : null}
            </div>
          </FloatingSection>
        ) : null}

        {/* Experience */}
        {experiences.isLoading || homeExperiences.length ? (
          <FloatingSection id="work" index="02" title="Experience">
            <div className="space-y-4">
              {experiences.isLoading ? <Skeleton className="h-28 w-full rounded-2xl" /> : null}
              {homeExperiences.map((exp) => (
                <FloatingCard key={exp.id} className={pad}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{exp.role}</h3>
                    <span className="font-mono text-xs text-muted-foreground">{exp.period}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-link">{exp.company}</p>
                  {exp.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {exp.description}
                    </p>
                  ) : null}
                </FloatingCard>
              ))}
            </div>
            <div className="mt-6">
              <ProfileLink
                href={profileUrl(s?.linkedin_url, "/details/experience/")}
                icon={Linkedin}
              >
                Full experience on LinkedIn
              </ProfileLink>
            </div>
          </FloatingSection>
        ) : null}

        {/* Education */}
        {education.isLoading || homeEducation.length ? (
          <FloatingSection id="education" index="03" title="Education">
            <div className="space-y-4">
              {education.isLoading ? (
                <div>
                  <p className="sr-only">Loading education records</p>
                  <Skeleton className="h-24 w-full rounded-2xl" />
                </div>
              ) : null}
              {homeEducation.map((ed) => (
                <FloatingCard key={ed.id} className={pad}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{ed.school}</h3>
                    {ed.period ? (
                      <span className="font-mono text-xs text-muted-foreground">{ed.period}</span>
                    ) : null}
                  </div>
                  {ed.degree ? (
                    <p className="mt-1 text-sm font-medium text-link">{ed.degree}</p>
                  ) : null}
                  {ed.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {ed.description}
                    </p>
                  ) : null}
                </FloatingCard>
              ))}
            </div>
            <div className="mt-6">
              <ProfileLink
                href={profileUrl(s?.linkedin_url, "/details/education/")}
                icon={Linkedin}
              >
                Education on LinkedIn
              </ProfileLink>
            </div>
          </FloatingSection>
        ) : null}

        {/* Projects — only rows explicitly selected in Admin appear here. */}
        {projects.isLoading || ghRepos.isLoading || allProjects.length ? (
        <FloatingSection id="projects" index="04" title="Projects">
          <div className="grid gap-5 sm:grid-cols-2">
            {allProjects.length === 0 && (projects.isLoading || ghRepos.isLoading) ? (
              <Skeleton className="h-48 w-full rounded-2xl sm:col-span-2" />
            ) : null}
            {allProjects.map((p) => (
              <ProjectReadmeHover key={p.id} repoUrl={p.repo_url} title={p.title}>
                <FloatingCard
                  className={cn(
                    "overflow-hidden transition-shadow hover:glow-ring",
                    p.featured ? "sm:col-span-2" : "",
                  )}
                >
                  {p.image_path ? (
                    <img
                      src={getPublicUrl(MEDIA_BUCKET, p.image_path)}
                      alt={p.title}
                      className="aspect-video w-full object-cover"
                    />
                  ) : null}
                  <div className={pad}>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold">{p.title}</h3>
                      {p.featured ? <Badge variant="secondary">Featured</Badge> : null}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {p.summary}
                    </p>
                    {p.tech?.length ? (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {p.tech.map((t) => (
                          <li
                            key={t}
                            className="rounded-md border border-border bg-secondary/80 px-2 py-0.5 font-mono text-xs text-secondary-foreground"
                          >
                            {t}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {p.fromGithub ? (
                      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {p.language ? <span>{p.language}</span> : null}
                        {p.stars ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3" /> {p.stars}
                          </span>
                        ) : null}
                        {p.pushedAt ? (
                          <span>
                            Updated{" "}
                            {new Date(p.pushedAt).toLocaleDateString("en-GB", {
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        ) : null}
                      </p>
                    ) : null}
                    <div className="mt-4 flex gap-3 text-sm font-medium">
                      {p.repo_url ? (
                        <a
                          className="inline-flex items-center gap-1 text-link hover:underline"
                          href={p.repo_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Code <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                      {p.repo_url ? <ReadmeButton repoUrl={p.repo_url} title={p.title} /> : null}
                      {p.demo_url ? (
                        <a
                          className="inline-flex items-center gap-1 text-accent hover:underline"
                          href={p.demo_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live demo <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </FloatingCard>
              </ProjectReadmeHover>
            ))}
          </div>
          <div className="mt-6">
            <ProfileLink href={profileUrl(s?.github_url, "?tab=repositories")} icon={Github}>
              All repositories on GitHub
            </ProfileLink>
            {ghRepos.isSuccess ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Repositories are loaded live from GitHub. Rest the pointer on a project for a second
                to preview its README.
              </p>
            ) : null}
          </div>
        </FloatingSection>
        ) : null}

        {/* Skills */}
        {skills.isLoading || homeSkills.length ? (
          <FloatingSection id="skills" index="05" title="Skills">
            <div className="grid gap-5 sm:grid-cols-2">
              {skills.isLoading ? <Skeleton className="h-32 w-full rounded-2xl" /> : null}
              {categories.map((cat) => (
                <FloatingCard key={cat} as="div" className={pad}>
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    {cat}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {homeSkills
                      .filter((k) => k.category === cat)
                      .map((k) => (
                        <li
                          key={k.id}
                          className="rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
                        >
                          {k.name}
                        </li>
                      ))}
                  </ul>
                </FloatingCard>
              ))}
            </div>
          </FloatingSection>
        ) : null}

        {/* Certifications — documents live in Supabase Storage (certificates bucket) */}
        {certs.isLoading || homeCertifications.length ? (
          <FloatingSection id="certifications" index="06" title="Certifications">
            <div className="space-y-10">
              {certs.isLoading ? (
                <div>
                  <p className="sr-only">Loading certifications</p>
                  <Skeleton className="h-20 w-full rounded-2xl" />
                </div>
              ) : null}
              {certGroups.map((group) => (
                <div key={group.category}>
                  <h3 className="mb-3 flex items-baseline gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.category}
                    <span className="font-mono text-xs font-normal normal-case">
                      {group.items.length}
                    </span>
                  </h3>
                  <ul className="card-surface divide-y divide-border overflow-hidden rounded-2xl">
                    {group.items.map((c) => {
                      const fileUrl = c.file_path
                        ? getPublicUrl(CERTIFICATES_BUCKET, c.file_path)
                        : "";
                      const isPdf = c.file_type === "application/pdf";
                      const previewUrl = c.preview_path
                        ? getPublicUrl(CERTIFICATES_BUCKET, c.preview_path)
                        : "";
                      const thumb = previewUrl || (!isPdf ? fileUrl : "");
                      return (
                        <CertificateHover
                          key={c.id}
                          previewUrl={previewUrl}
                          fileUrl={fileUrl}
                          isPdf={isPdf}
                          name={c.name}
                          issuer={c.issuer}
                          year={c.year}
                        >
                          <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-secondary/50 sm:px-6">
                            <div className="flex items-center gap-3">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="h-10 w-10 shrink-0 rounded-md border border-border object-cover object-top"
                                />
                              ) : fileUrl ? (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                                  <FileText className="h-5 w-5" />
                                </span>
                              ) : null}
                              <div>
                                <p className="font-medium">
                                  {fileUrl ? (
                                    <a
                                      href={fileUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="hover:text-link"
                                    >
                                      {c.name}
                                    </a>
                                  ) : (
                                    c.name
                                  )}
                                </p>
                                <p className="text-sm text-muted-foreground">{c.issuer}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              {fileUrl ? (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-link hover:underline"
                                >
                                  View certificate <ArrowUpRight className="h-3 w-3" />
                                </a>
                              ) : null}
                              <span className="font-mono text-xs text-muted-foreground">
                                {c.year}
                              </span>
                            </div>
                          </li>
                        </CertificateHover>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <ProfileLink
                href={profileUrl(s?.linkedin_url, "/details/certifications/")}
                icon={Linkedin}
              >
                Licenses &amp; certifications on LinkedIn
              </ProfileLink>
              <p className="mt-1 text-xs text-muted-foreground">
                Rest the pointer on a certificate for a second to preview it.
              </p>
            </div>
          </FloatingSection>
        ) : null}

        {/* Memories — memorable photos from Supabase Storage (portfolio-media bucket) */}
        {memories.isLoading || homeMemories.length ? (
          <FloatingSection id="memories" index="07" title="Memories">
            {memories.isLoading ? (
              <div>
                <p className="sr-only">Loading memories</p>
                <Skeleton className="h-40 w-full rounded-2xl" />
              </div>
            ) : null}
            {homeMemories.length ? <MemoryGallery images={homeMemories} /> : null}
          </FloatingSection>
        ) : null}
      </main>

      <footer className="px-4 pb-8 sm:px-6">
        <div className="float-panel mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-3xl px-6 py-5 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {s?.full_name}
          </p>
          <p className="text-xs">Built with TanStack Start, Supabase &amp; Draco UI</p>
        </div>
      </footer>
    </div>
  );
}
