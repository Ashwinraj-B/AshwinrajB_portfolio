import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Sparkles,
  Star,
  X,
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
  type Certification,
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
      { property: "og:url", content: "https://ashwinraj-b.vercel.app/" },
      { property: "og:image", content: "https://ashwinraj-b.vercel.app/images/hero-bg.jpg" },
      { property: "og:image:alt", content: "Ashwinraj B portfolio" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Ashwinraj B — AI & Data Science Engineer Portfolio" },
      { name: "twitter:description", content: "AI/ML projects, internships, skills and certifications — a live portfolio built by Ashwinraj B." },
      { name: "twitter:image", content: "https://ashwinraj-b.vercel.app/images/hero-bg.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://ashwinraj-b.vercel.app/" }],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.settings, queryFn: fetchSettings, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.experiences, queryFn: fetchExperiences, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.projects, queryFn: fetchProjects, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.skills, queryFn: fetchSkills, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.education, queryFn: fetchEducation, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications, staleTime: 60_000 }),
    context.queryClient.ensureQueryData({ queryKey: portfolioKeys.memories, queryFn: fetchMemorableImages, staleTime: 60_000 }),
  ]),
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

type CourseFeatureProps = {
  course?: Certification;
};

/** Decorative vector artwork used when a credential is being earned or has no file. */
function CredentialArtwork() {
  return (
    <span className="credential-artwork" aria-hidden="true">
      <svg viewBox="0 0 112 88" fill="none">
        <path d="M13 67C26 54 34 59 44 42C54 24 70 19 98 24" stroke="var(--credential-art)" strokeWidth="1.5" strokeDasharray="3 4" />
        <path d="M18 23C34 11 57 11 75 22C92 32 99 49 91 66" stroke="var(--credential-art-soft)" strokeWidth="1.25" />
        <path d="M34 31L57 17L81 31L81 57L57 71L34 57V31Z" fill="var(--credential-art-fill)" stroke="var(--credential-art)" strokeWidth="1.4" />
        <path d="M46 42H68M46 49H63" stroke="var(--credential-art)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="57" cy="17" r="4" fill="var(--credential-art)" />
        <circle cx="81" cy="57" r="3.5" fill="var(--credential-art-soft)" />
        <circle cx="34" cy="57" r="3.5" fill="var(--credential-art-soft)" />
        <path d="M14 14L17 19L22 22L17 25L14 30L11 25L6 22L11 19L14 14Z" fill="var(--credential-art)" opacity=".75" />
        <circle cx="98" cy="73" r="5" fill="var(--credential-art)" opacity=".4" />
      </svg>
    </span>
  );
}

/** The IIT Patna course remains visible until its issued certificate is uploaded. */
function IITPatnaCourseFeature({ course }: CourseFeatureProps) {
  const name = course?.name || "AI & Data Science Certification";
  const issuer = course?.issuer || "IIT Patna / Vishlesan I-Hub Foundation";
  return (
    <article className="iit-course-feature">
      <div className="iit-course-art" aria-hidden="true">
        <svg viewBox="0 0 300 230" fill="none">
          <circle cx="148" cy="112" r="72" stroke="var(--course-art-line)" strokeWidth="1.2" strokeDasharray="4 7" />
          <ellipse cx="148" cy="112" rx="111" ry="43" transform="rotate(-27 148 112)" stroke="var(--course-art-line)" strokeWidth="1.5" />
          <ellipse cx="148" cy="112" rx="111" ry="43" transform="rotate(47 148 112)" stroke="var(--course-art-line)" strokeWidth="1.2" />
          <path d="M91 146L148 63L205 146H91Z" fill="var(--course-art-fill)" stroke="var(--course-art-accent)" strokeWidth="1.6" />
          <path d="M118 129L148 85L178 129H118Z" fill="var(--course-art-accent)" fillOpacity=".22" stroke="var(--course-art-accent)" />
          <circle cx="148" cy="111" r="15" fill="var(--panel-solid)" stroke="var(--course-art-accent)" strokeWidth="1.5" />
          <path d="M141 111H155M148 104V118" stroke="var(--course-art-accent)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="46" cy="65" r="6" fill="var(--course-art-accent)" />
          <circle cx="249" cy="60" r="4" fill="var(--course-art-accent)" opacity=".8" />
          <circle cx="229" cy="175" r="7" fill="var(--course-art-accent)" opacity=".55" />
          <path d="M31 169C59 147 73 180 99 161M198 34C219 17 235 25 258 16" stroke="var(--course-art-line)" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 36L43 43L50 46L43 49L40 56L37 49L30 46L37 43L40 36Z" fill="var(--course-art-accent)" />
          <path d="M260 123L263 130L270 133L263 136L260 143L257 136L250 133L257 130L260 123Z" fill="var(--course-art-accent)" opacity=".7" />
        </svg>
        <span className="iit-course-art-label">AI <i>/</i> DS</span>
      </div>
      <div className="iit-course-copy">
        <div className="iit-course-meta">
          <span className="iit-course-kicker">Current learning journey</span>
          <span className="iit-course-status"><span aria-hidden="true" /> Ongoing</span>
        </div>
        <h3>{name}</h3>
        <p className="iit-course-issuer">{issuer}</p>
        <p className="iit-course-description">
          This programme is currently in progress. The illustrated course record stays here until the issued credential is added.
        </p>
        <div className="iit-course-progress" role="img" aria-label="Course status: ongoing">
          <span />
        </div>
        <p className="iit-course-footnote">In progress · Certificate pending</p>
      </div>
    </article>
  );
}

function isIITPatnaAICourse(course: Certification): boolean {
  return /iit\s*patna/i.test(course.issuer || "") && /ai.*data science/i.test(course.name || "");
}

const NAV_LINKS = [
  { href: "#top", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#work", label: "Experience" },
  { href: "#education", label: "Education" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#certifications", label: "Certificates" },
  { href: "#memories", label: "Memories" },
];

const PORTFOLIO_LAYOUT_STYLES = `
.portfolio-nav-toggle { display:none; align-items:center; justify-content:center; gap:.5rem; min-height:2.5rem; border:1px solid var(--panel-edge); border-radius:.8rem; background:color-mix(in oklab,var(--color-secondary) 68%,transparent); color:var(--foreground); font-size:.8rem; font-weight:600; transition:background-color 180ms ease,border-color 180ms ease; }
.portfolio-nav-toggle:hover { background:var(--color-secondary); }
.portfolio-nav-overlay { position:fixed; inset:0; z-index:90; display:flex; align-items:stretch; background:rgb(0 0 0 / .58); -webkit-backdrop-filter:blur(5px); backdrop-filter:blur(5px); animation:portfolio-nav-fade 180ms ease both; }
.portfolio-nav-drawer { display:flex; flex-direction:column; gap:1.25rem; width:min(22rem,calc(100vw - 2.5rem)); height:100vh; height:100dvh; min-height:0; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; padding:calc(1.25rem + env(safe-area-inset-top)) 1rem calc(1rem + env(safe-area-inset-bottom)); border-right:1px solid var(--panel-edge); background:var(--panel-solid); color:var(--foreground); box-shadow:1.5rem 0 4rem rgb(0 0 0 / .35); animation:portfolio-nav-drawer-in 220ms cubic-bezier(.2,.8,.2,1) both; }
.portfolio-nav-drawer-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0 .25rem .9rem; border-bottom:1px solid var(--panel-edge); }
.portfolio-nav-drawer-links { display:flex; flex-direction:column; gap:.35rem; }
.portfolio-nav-drawer-link { display:flex; min-height:2.85rem; align-items:center; justify-content:space-between; gap:.75rem; padding:.7rem .85rem; border:1px solid transparent; border-radius:.85rem; color:var(--muted-foreground); font-size:.92rem; font-weight:550; transition:background-color 160ms ease,color 160ms ease,border-color 160ms ease; }
.portfolio-nav-drawer-link:hover,.portfolio-nav-drawer-link:focus-visible { background:color-mix(in oklab,var(--color-secondary) 78%,transparent); color:var(--foreground); outline:none; }
.portfolio-nav-drawer-link[aria-current="location"] { border-color:color-mix(in oklab,var(--color-primary) 38%,transparent); background:color-mix(in oklab,var(--color-primary) 14%,transparent); color:var(--foreground); }
.portfolio-nav-drawer-footer { display:flex; flex-direction:column; gap:.35rem; margin-top:auto; padding-top:1rem; border-top:1px solid var(--panel-edge); }
.portfolio-home section[data-reveal] > .float-panel { padding:clamp(1rem,2.6vw,2.25rem); }
.portfolio-home .portfolio-cert-card,.portfolio-home .portfolio-skill-card { min-width:0; }
@keyframes portfolio-nav-fade { from { opacity:0; } to { opacity:1; } }
@keyframes portfolio-nav-drawer-in { from { opacity:.7; transform:translateX(-1.25rem); } to { opacity:1; transform:translateX(0); } }
@media (max-width:1100px),(max-height:760px) { .portfolio-nav-inline { display:none !important; } .portfolio-nav-toggle { display:inline-flex; } }
@media (max-width:639px) { .portfolio-nav-drawer { width:min(20rem,calc(100vw - 2rem)); } .portfolio-nav-toggle { width:2.65rem; padding:0; } }
@media (prefers-reduced-motion:reduce) { .portfolio-nav-overlay,.portfolio-nav-drawer,.portfolio-nav-toggle,.portfolio-nav-drawer-link { animation:none !important; transition:none !important; } }
`;

function Home() {
  const { user } = useSession();
  const isAdmin = useIsAdmin(user?.id);
  const dragon = useDragon();
  const { theme } = useTheme();
  const [activeSection, setActiveSection] = useState("top");
  const [navOpen, setNavOpen] = useState(false);
  const navPanelRef = useRef<HTMLElement | null>(null);
  const navToggleRef = useRef<HTMLButtonElement | null>(null);

  const settings = useQuery({ queryKey: portfolioKeys.settings, queryFn: fetchSettings, staleTime: 60_000 });
  const experiences = useQuery({ queryKey: portfolioKeys.experiences, queryFn: fetchExperiences, staleTime: 60_000 });
  const projects = useQuery({ queryKey: portfolioKeys.projects, queryFn: fetchProjects, staleTime: 60_000 });
  const skills = useQuery({ queryKey: portfolioKeys.skills, queryFn: fetchSkills, staleTime: 60_000 });
  const education = useQuery({ queryKey: portfolioKeys.education, queryFn: fetchEducation, staleTime: 60_000 });
  const certs = useQuery({ queryKey: portfolioKeys.certifications, queryFn: fetchCertifications, staleTime: 60_000 });
  const memories = useQuery({ queryKey: portfolioKeys.memories, queryFn: fetchMemorableImages, staleTime: 60_000 });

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

  // Keep the homepage highlights concise, but always show every skill and certification.
  const homeExperiences = (experiences.data ?? []).slice(0, 5);
  const homeEducation = (education.data ?? []).slice(0, 5);
  const homeSkills = skills.data ?? [];
  const homeCertifications = certs.data ?? [];
  const homeMemories = (memories.data ?? []).slice(0, 5);
  const allProjects = mergeProjects(projects.data ?? [], ghRepos.data, ghUser).slice(0, 5);
  const categories = Array.from(new Set(homeSkills.map((k) => k.category)));
  // Prefer the LinkedIn-sourced About text; fall back to the GitHub bio until it is imported.
  const aboutText = s?.about?.trim() || ghProfile.data?.bio?.trim() || "";
  const totalStars = (ghRepos.data ?? []).reduce(
    (n, r) => n + (r.fork ? 0 : r.stargazers_count),
    0,
  );

  // Keep the IIT Patna course as a dedicated ongoing feature until a file is uploaded.
  const iitPatnaCourse = homeCertifications.find(isIITPatnaAICourse);
  const showIITPatnaOngoing = !iitPatnaCourse?.file_path;

  // Group completed credentials by category; the ongoing course is rendered separately.
  const certGroups = (() => {
    const map = new Map<string, NonNullable<typeof certs.data>>();
    for (const c of homeCertifications) {
      const key = c.category?.trim() || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map, ([category, items]) => ({
      category,
      items: showIITPatnaOngoing ? items.filter((item) => !isIITPatnaAICourse(item)) : items,
    })).filter((group) => group.items.length > 0);
  })();

  // Inner padding: the Dragon frames already supply their own.
  const pad = dragon ? "p-2 sm:p-3" : "p-4 sm:p-5";

  const activeNavLinks = NAV_LINKS.filter(({ href }) => {
    if (href === "#top") return true;
    if (href === "#about") return Boolean(aboutText);
    if (href === "#work") return experiences.isLoading || homeExperiences.length > 0;
    if (href === "#education") return education.isLoading || homeEducation.length > 0;
    if (href === "#projects") return projects.isLoading || ghRepos.isLoading || allProjects.length > 0;
    if (href === "#skills") return skills.isLoading || homeSkills.length > 0;
    if (href === "#certifications") return true;
    if (href === "#memories") return memories.isLoading || homeMemories.length > 0;
    return false;
  });
  const navSignature = activeNavLinks.map((item) => item.href).join("|");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = activeNavLinks.map((item) => document.getElementById(item.href.slice(1))).filter((node): node is HTMLElement => Boolean(node));
    if (!targets.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top);
      if (visible[0]) setActiveSection(visible[0].target.id);
    }, { rootMargin: "-18% 0px -68% 0px", threshold: [0,0.12,0.35,0.6] });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [navSignature]);

  // Compact navigation: lock background scrolling, support Escape, and trap focus.
  useEffect(() => {
    if (!navOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    navPanelRef.current?.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNavOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = navPanelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      navToggleRef.current?.focus();
    };
  }, [navOpen]);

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
          dragon ? "px-2 py-6 sm:px-6 sm:py-10" : "px-5 py-9 sm:px-9 sm:py-14 lg:px-12 lg:py-16",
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
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
              {s?.avatar_path ? (
                <img
                  src={getPublicUrl(MEDIA_BUCKET, s.avatar_path)}
                  alt={s.full_name}
                  className="h-24 w-24 shrink-0 rounded-full object-cover ring-2 ring-primary/70 ring-offset-2 ring-offset-transparent sm:h-28 sm:w-28 lg:h-32 lg:w-32"
                />
              ) : null}
              <div>
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur sm:mb-4">
                  <Sparkles className="h-3.5 w-3.5 text-link" />
                  Open to AI / ML & Data Science roles
                </p>
                <h1 className="max-w-3xl break-words text-3xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
                  {s?.full_name}
                </h1>
              </div>
            </div>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground/90 sm:mt-5 sm:text-lg">{s?.headline}</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{s?.tagline}</p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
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
              <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground sm:mt-6">
                <MapPin className="h-4 w-4" /> {s.location}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="portfolio-home min-h-screen text-foreground">
      <style>{PORTFOLIO_LAYOUT_STYLES}</style>
      <a href="#main-content" className="portfolio-skip-link">Skip to main content</a>
      <header className="portfolio-site-header sticky top-2 z-50 px-2 sm:px-4 lg:px-6">
        <div className="float-panel mx-auto max-w-6xl overflow-hidden rounded-2xl">
          <div className="flex min-w-0 items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
            <a href="#top" className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <img src="/favicon.svg" alt="" aria-hidden="true" className="h-8 w-8 shrink-0 rounded-full" />
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate font-display text-sm font-semibold">{s?.full_name || "Portfolio"}</span>
                <span className="text-[11px] text-muted-foreground">Personal portfolio</span>
              </span>
            </a>
            <button
              ref={navToggleRef}
              type="button"
              className="portfolio-nav-toggle px-3"
              onClick={() => setNavOpen(true)}
              aria-label="Open portfolio navigation"
              aria-controls="portfolio-nav-drawer"
              aria-expanded={navOpen}
            >
              <Menu className="h-4 w-4" />
              <span className="hidden sm:inline">Sections</span>
            </button>
            <nav className="portfolio-nav-inline flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" aria-label="Section navigation">
              {activeNavLinks.map((item) => (
                <a key={item.href} href={item.href}
                  aria-current={activeSection === item.href.slice(1) ? "location" : undefined}
                  className="portfolio-nav-link shrink-0 rounded-xl px-2.5 py-2 text-xs sm:px-3 sm:text-sm">
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="flex shrink-0 items-center gap-1">
              <Link to="/linkedin" aria-label="LinkedIn profile" className="rounded-xl p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><Linkedin className="h-4 w-4" /></Link>
              <Link to="/github" aria-label="GitHub projects" className="rounded-xl p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><Github className="h-4 w-4" /></Link>
              {isAdmin ? <Button asChild size="sm" variant="secondary" className="hidden h-9 rounded-xl sm:inline-flex"><Link to="/admin">Admin</Link></Button> : null}
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      </header>

      {navOpen ? (
        <div className="portfolio-nav-overlay" role="presentation" onClick={() => setNavOpen(false)}>
          <aside
            id="portfolio-nav-drawer"
            ref={navPanelRef}
            className="portfolio-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Portfolio navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="portfolio-nav-drawer-head">
              <div>
                <p className="text-base font-semibold">Explore portfolio</p>
                <p className="mt-1 text-xs text-muted-foreground">Jump to a section</p>
              </div>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                className="rounded-xl border border-border p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="portfolio-nav-drawer-links" aria-label="Portfolio sections">
              {activeNavLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setNavOpen(false)}
                  aria-current={activeSection === item.href.slice(1) ? "location" : undefined}
                  className="portfolio-nav-drawer-link"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                </a>
              ))}
            </nav>
            <div className="portfolio-nav-drawer-footer">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[.16em] text-muted-foreground">More</p>
              <Link to="/linkedin" onClick={() => setNavOpen(false)} className="portfolio-nav-drawer-link">
                <span>LinkedIn profile</span><ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
              </Link>
              <Link to="/github" onClick={() => setNavOpen(false)} className="portfolio-nav-drawer-link">
                <span>GitHub projects</span><ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
              </Link>
              {isAdmin ? (
                <Link to="/admin" onClick={() => setNavOpen(false)} className="portfolio-nav-drawer-link">
                  <span>Admin dashboard</span><ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl space-y-6 px-3 pb-10 pt-5 outline-none sm:space-y-8 sm:px-5 sm:pt-6 lg:px-7">
        {/* Hero */}
        <section id="top" className="scroll-mt-24">
          {dragon ? (
            <DracoFrame variant="red-wing-crest" className="draco-section">
              {heroBody}
            </DracoFrame>
          ) : (
            <div className="float-panel overflow-hidden rounded-3xl">{heroBody}</div>
          )}
        </section>

        {/* About */}
        {aboutText ? (
          <FloatingSection id="about" index="01" title="About">
            <div
              className={
                s?.about_image_path
                  ? "flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-start lg:gap-10"
                  : ""
              }
            >
              <div className="min-w-0 flex-1">
                <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground sm:space-y-4 sm:text-base">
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
                  className="mx-auto aspect-[3/4] w-full max-w-64 rounded-2xl object-cover ring-1 ring-border lg:mx-0 lg:w-64 lg:shrink-0"
                />
              ) : null}
            </div>
          </FloatingSection>
        ) : null}

        {/* Experience */}
        {experiences.isLoading || experiences.data?.length ? (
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

        {/* Projects — curated rows from Supabase merged with live GitHub repositories */}
        <FloatingSection id="projects" index="04" title="Projects">
          <div className="flex flex-col gap-4">
            {allProjects.length === 0 && (projects.isLoading || ghRepos.isLoading) ? (
              <Skeleton className="h-32 w-full rounded-2xl" />
            ) : null}
            {allProjects.map((p) => (
              <ProjectReadmeHover key={p.id} repoUrl={p.repo_url} title={p.title}>
                <FloatingCard
                  className="overflow-hidden transition-shadow hover:glow-ring"
                >
                  <div className="flex min-w-0 flex-col md:flex-row">
                    {p.image_path ? (
                      <img
                        src={getPublicUrl(MEDIA_BUCKET, p.image_path)}
                        alt={p.title}
                        loading="lazy"
                        decoding="async"
                        className="aspect-video w-full object-cover md:aspect-auto md:h-44 md:w-56 md:shrink-0"
                      />
                    ) : null}
                    <div className={cn(pad, "min-w-0 flex-1")}>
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

        {/* Skills — an open skill stream with category bands. */}
        <FloatingSection id="skills" index="05" title="Skills">
          {skills.isLoading ? <Skeleton className="h-28 w-full rounded-2xl" /> : null}
          {skills.isError ? (
            <div className="portfolio-data-state" role="alert">
              <p>Skills could not be loaded right now.</p>
              <Button size="sm" variant="secondary" onClick={() => void skills.refetch()}>Try again</Button>
            </div>
          ) : null}
          {!skills.isLoading && !skills.isError && !homeSkills.length ? (
            <p className="text-sm text-muted-foreground">Skills will appear here when they are added in Admin.</p>
          ) : null}
          {categories.length ? (
            <div className="skill-weave">
              {categories.map((cat, categoryIndex) => {
                const items = homeSkills.filter((skill) => skill.category === cat);
                return (
                  <section key={cat} className="skill-weave-band" data-pattern={categoryIndex % 4}>
                    <div className="skill-weave-heading">
                      <span className="skill-weave-index">{String(categoryIndex + 1).padStart(2, "0")}</span>
                      <h3>{cat}</h3>
                      <span className="skill-weave-count">{items.length}</span>
                    </div>
                    <ul className="skill-weave-tags">
                      {items.map((skill, skillIndex) => (
                        <li key={skill.id} data-pattern={skillIndex % 5}>{skill.name}</li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : null}
        </FloatingSection>

        {/* Certifications — all records follow an editorial credential timeline. */}
        <FloatingSection id="certifications" index="06" title="Certifications">
          <div className="certification-intro">
            <p>Credentials, programmes and professional learning</p>
            <span>{homeCertifications.length} records</span>
          </div>

          {showIITPatnaOngoing ? <IITPatnaCourseFeature course={iitPatnaCourse} /> : null}

          {certs.isLoading ? <Skeleton className="mt-5 h-24 w-full rounded-2xl" /> : null}
          {certs.isError ? (
            <div className="portfolio-data-state mt-5" role="alert">
              <p>Certificate records could not be loaded. The IIT Patna course illustration remains visible.</p>
              <Button size="sm" variant="secondary" onClick={() => void certs.refetch()}>Retry certificates</Button>
            </div>
          ) : null}
          {!certs.isLoading && !certs.isError && !homeCertifications.length ? (
            <p className="mt-5 text-sm text-muted-foreground">No completed certificates have been added yet. The current IIT Patna programme remains visible above.</p>
          ) : null}

          <div className="credential-groups">
            {certGroups.map((group, groupIndex) => (
              <section key={group.category} className="credential-group" data-pattern={groupIndex % 4}>
                <div className="credential-group-heading">
                  <span className="credential-group-kicker">Collection {String(groupIndex + 1).padStart(2, "0")}</span>
                  <h3>{group.category}</h3>
                  <span>{group.items.length} {group.items.length === 1 ? "record" : "records"}</span>
                </div>
                <ol className="credential-timeline">
                  {group.items.map((c, itemIndex) => {
                    const fileUrl = c.file_path ? getPublicUrl(CERTIFICATES_BUCKET, c.file_path) : "";
                    const isPdf = c.file_type === "application/pdf";
                    const previewUrl = c.preview_path ? getPublicUrl(CERTIFICATES_BUCKET, c.preview_path) : "";
                    const thumb = previewUrl || (!isPdf ? fileUrl : "");
                    return (
                      <li key={c.id} className="credential-entry" data-pattern={itemIndex % 4}>
                        <CertificateHover
                          previewUrl={previewUrl}
                          fileUrl={fileUrl}
                          isPdf={isPdf}
                          name={c.name}
                          issuer={c.issuer}
                          year={c.year}
                        >
                          <article className="credential-card">
                            {thumb ? (
                              <img src={thumb} alt="" loading="lazy" decoding="async" className="credential-thumbnail" />
                            ) : (
                              <CredentialArtwork />
                            )}
                            <div className="credential-details">
                              <div className="credential-title-row">
                                <h4>{c.name}</h4>
                                {c.year ? <span className="credential-year">{c.year}</span> : null}
                              </div>
                              {c.issuer ? <p className="credential-issuer">{c.issuer}</p> : null}
                              <div className="credential-card-footer">
                                <span>{isPdf ? "PDF credential" : fileUrl ? "Image credential" : "Credential record"}</span>
                                {fileUrl ? (
                                  <a href={fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-link hover:underline">
                                    View certificate <ArrowUpRight className="h-3 w-3" />
                                  </a>
                                ) : <span className="credential-no-file">Record saved</span>}
                              </div>
                            </div>
                          </article>
                        </CertificateHover>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>

          <div className="mt-7">
            <ProfileLink href={profileUrl(s?.linkedin_url, "/details/certifications/")} icon={Linkedin}>
              Licenses &amp; certifications on LinkedIn
            </ProfileLink>
            <p className="mt-1 text-xs text-muted-foreground">Rest the pointer on a certificate for a larger preview.</p>
          </div>
        </FloatingSection>

        {/* Memories — memorable photos from Supabase Storage (portfolio-media bucket) */}
        {memories.isLoading || homeMemories.length ? (
          <FloatingSection id="memories" index="07" title="Memories">
            {memories.isLoading ? <Skeleton className="h-40 w-full rounded-2xl" /> : null}
            {homeMemories.length ? <MemoryGallery images={homeMemories} /> : null}
          </FloatingSection>
        ) : null}
      </main>

      <footer className="px-4 pb-8 sm:px-6">
        <div className="float-panel mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-4 text-sm text-muted-foreground sm:px-6 sm:py-5">
          <p>
            © {new Date().getFullYear()} {s?.full_name}
          </p>
          <p className="text-xs">Built with TanStack Start, Supabase &amp; Draco UI</p>
        </div>
      </footer>
    </div>
  );
}
