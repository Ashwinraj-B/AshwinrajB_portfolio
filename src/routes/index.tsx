import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
  fetchProjects,
  fetchSettings,
  fetchSkills,
  portfolioKeys,
} from "@/lib/portfolio";
import { CERTIFICATES_BUCKET, MEDIA_BUCKET, getPublicUrl } from "@/lib/storage";
import { fetchGithubRepos, githubUsername, mergeProjects } from "@/lib/github";
import { ProjectReadmeHover, ReadmeButton } from "@/components/ProjectReadmeHover";
import { CertificateHover } from "@/components/CertificateHover";
import { useIsAdmin, useSession } from "@/hooks/useAuth";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { DragonBackground } from "@/components/DragonBackground";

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
      className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
    >
      <Icon className="h-4 w-4" />
      {children}
      <ArrowUpRight className="h-3 w-3" />
    </a>
  );
}

function SectionHeading({ index, title }: { index: string; title: string }) {
  return (
    <div className="mb-10 flex items-baseline gap-4">
      <span className="font-mono text-sm text-primary">{index}</span>
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      <span className="rule-line hidden h-px flex-1 sm:block" />
    </div>
  );
}

function Home() {
  const { user } = useSession();
  const isAdmin = useIsAdmin(user?.id);

  const settings = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings });
  const experiences = useQuery({ queryKey: portfolioKeys.experiences, queryFn: fetchExperiences });
  const projects = useQuery({ queryKey: portfolioKeys.projects, queryFn: fetchProjects });
  const skills = useQuery({ queryKey: portfolioKeys.skills, queryFn: fetchSkills });
  const education = useQuery({ queryKey: portfolioKeys.education, queryFn: fetchEducation });
  // Live from GitHub in the visitor's browser: new repositories appear without any redeploy.
  const ghUser = githubUsername(settings.data?.github_url);
  const ghRepos = useQuery({
    queryKey: ["github-repos", ghUser],
    queryFn: () => fetchGithubRepos(ghUser),
    enabled: !!ghUser,
    staleTime: 10 * 60 * 1000,
    retry: false, // rate-limited or offline: fall back to the saved projects
  });
  const heroImage = settings.data?.hero_image_path
    ? getPublicUrl(MEDIA_BUCKET, settings.data.hero_image_path)
    : "";
  const allProjects = mergeProjects(projects.data ?? [], ghRepos.data, ghUser);
  const certs = useQuery({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications });

  const s = settings.data;
  const categories = Array.from(new Set((skills.data ?? []).map((k) => k.category)));

  // Group certificates by category, keeping the order of first appearance (data is sorted by sort_order).
  const certGroups = (() => {
    const map = new Map<string, NonNullable<typeof certs.data>>();
    for (const c of certs.data ?? []) {
      const key = c.category?.trim() || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map, ([category, items]) => ({ category, items }));
  })();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="font-display text-sm font-semibold tracking-tight">
            {s?.full_name || "Portfolio"}
          </span>
          <div className="flex items-center gap-1 text-sm">
            <a
              className="hidden px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground sm:block"
              href="#work"
            >
              Work
            </a>
            <a
              className="hidden px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground sm:block"
              href="#projects"
            >
              Projects
            </a>
            <a
              className="hidden px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground sm:block"
              href="#skills"
            >
              Skills
            </a>
            {isAdmin ? (
              <Button asChild size="sm" variant="secondary">
                <Link to="/admin">Admin</Link>
              </Button>
            ) : null}
            <ThemeSwitcher />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        {/* Hero */}
        <section
          data-theme={heroImage ? "dark" : undefined}
          className="hero-surface relative -mx-6 overflow-hidden px-6 py-20 text-foreground sm:py-28"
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
                className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/10 sm:via-black/55"
              />
            </>
          ) : (
            <DragonBackground />
          )}
          <div className="relative z-10">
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
                      className="h-28 w-28 shrink-0 rounded-full object-cover ring-2 ring-border sm:h-32 sm:w-32"
                    />
                  ) : null}
                  <div>
                    <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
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
                    <Button asChild>
                      <a href={`mailto:${s.email}`}>
                        <Mail className="h-4 w-4" /> Get in touch
                      </a>
                    </Button>
                  ) : null}
                  {s?.linkedin_url ? (
                    <Button asChild variant="secondary">
                      <a href={s.linkedin_url} target="_blank" rel="noreferrer">
                        <Linkedin className="h-4 w-4" /> LinkedIn
                      </a>
                    </Button>
                  ) : null}
                  {s?.github_url ? (
                    <Button asChild variant="secondary">
                      <a href={s.github_url} target="_blank" rel="noreferrer">
                        <Github className="h-4 w-4" /> GitHub
                      </a>
                    </Button>
                  ) : null}
                  {s?.resume_url ? (
                    <Button asChild variant="ghost">
                      <a href={s.resume_url} target="_blank" rel="noreferrer">
                        Résumé <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </Button>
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
        </section>

        {/* About */}
        {s?.about ? (
          <section className="py-16" id="about">
            <SectionHeading index="01" title="About" />
            <div
              className={
                s.about_image_path
                  ? "grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_16rem]"
                  : ""
              }
            >
              <div>
                <div className="max-w-3xl space-y-4 text-base leading-relaxed text-muted-foreground">
                  {s.about
                    .split("\n")
                    .filter(Boolean)
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                  <ProfileLink href={s.linkedin_url} icon={Linkedin}>
                    Connect on LinkedIn
                  </ProfileLink>
                  <ProfileLink href={s.github_url} icon={Github}>
                    Follow on GitHub
                  </ProfileLink>
                </div>
              </div>
              {s.about_image_path ? (
                <img
                  src={getPublicUrl(MEDIA_BUCKET, s.about_image_path)}
                  alt={`${s.full_name} portrait`}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto aspect-[3/4] w-full max-w-64 rounded-2xl object-cover ring-1 ring-border md:order-last md:max-w-none"
                />
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Experience */}
        <section className="py-16" id="work">
          <SectionHeading index="02" title="Experience" />
          <div className="space-y-4">
            {experiences.data?.map((exp) => (
              <article key={exp.id} className="card-surface rounded-xl p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold">{exp.role}</h3>
                  <span className="font-mono text-xs text-muted-foreground">{exp.period}</span>
                </div>
                <p className="mt-1 text-sm text-primary">{exp.company}</p>
                {exp.description ? (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {exp.description}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
          <div className="mt-6">
            <ProfileLink href={profileUrl(s?.linkedin_url, "/details/experience/")} icon={Linkedin}>
              Full experience on LinkedIn
            </ProfileLink>
          </div>
        </section>

        {/* Education */}
        {education.data?.length ? (
          <section className="py-16" id="education">
            <SectionHeading index="03" title="Education" />
            <div className="space-y-4">
              {education.data.map((ed) => (
                <article key={ed.id} className="card-surface rounded-xl p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{ed.school}</h3>
                    {ed.period ? (
                      <span className="font-mono text-xs text-muted-foreground">{ed.period}</span>
                    ) : null}
                  </div>
                  {ed.degree ? <p className="mt-1 text-sm text-primary">{ed.degree}</p> : null}
                  {ed.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {ed.description}
                    </p>
                  ) : null}
                </article>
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
          </section>
        ) : null}

        {/* Projects */}
        <section className="py-16" id="projects">
          <SectionHeading index="04" title="Projects" />
          <div className="grid gap-4 sm:grid-cols-2">
            {allProjects.map((p) => (
              <ProjectReadmeHover key={p.id} repoUrl={p.repo_url} title={p.title}>
                <article
                  className={`card-surface overflow-hidden rounded-xl transition-shadow hover:glow-ring ${
                    p.featured ? "sm:col-span-2" : ""
                  }`}
                >
                  {p.image_path ? (
                    <img
                      src={getPublicUrl(MEDIA_BUCKET, p.image_path)}
                      alt={p.title}
                      className="aspect-video w-full object-cover"
                    />
                  ) : null}
                  <div className="p-6">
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
                            className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs text-muted-foreground"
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
                    <div className="mt-4 flex gap-3 text-sm">
                      {p.repo_url ? (
                        <a
                          className="inline-flex items-center gap-1 text-primary hover:underline"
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
                </article>
              </ProjectReadmeHover>
            ))}
          </div>
          <div className="mt-6">
            <ProfileLink href={profileUrl(s?.github_url, "?tab=repositories")} icon={Github}>
              All repositories on GitHub
            </ProfileLink>
            {ghRepos.isSuccess ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Repositories are loaded live from GitHub.
              </p>
            ) : null}
          </div>
        </section>

        {/* Skills */}
        <section className="py-16" id="skills">
          <SectionHeading index="05" title="Skills" />
          <div className="grid gap-6 sm:grid-cols-2">
            {categories.map((cat) => (
              <div key={cat} className="card-surface rounded-xl p-6">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {cat}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {(skills.data ?? [])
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
              </div>
            ))}
          </div>
        </section>

        {/* Certifications */}
        {certs.data?.length ? (
          <section className="py-16" id="certifications">
            <SectionHeading index="06" title="Certifications" />
            <div className="space-y-10">
              {certGroups.map((group) => (
                <div key={group.category}>
                  <h3 className="mb-3 flex items-baseline gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.category}
                    <span className="font-mono text-xs font-normal normal-case">
                      {group.items.length}
                    </span>
                  </h3>
                  <ul className="divide-y divide-border rounded-xl border border-border">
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
                          <li className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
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
                                      className="hover:text-primary"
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
                                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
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
            </div>
          </section>
        ) : null}
      </main>

      <footer className="mt-10 border-t border-border/60">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-8 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {s?.full_name}
          </p>
        </div>
      </footer>
    </div>
  );
}
