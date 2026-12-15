const LINKEDIN_HOSTS = new Set(["linkedin.com", "www.linkedin.com"]);

export type LinkedInProfileSection =
  | "recent-activity/all"
  | "details/experience"
  | "details/education"
  | "details/certifications"
  | "details/skills";

export function normalizeLinkedInProfileUrl(value: string | null | undefined): string {
  if (!value?.trim()) return "";
  try {
    const url = new URL(value.trim());
    if (!LINKEDIN_HOSTS.has(url.hostname.toLowerCase())) return "";
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length !== 2 || parts[0]?.toLowerCase() !== "in") return "";
    const slug = parts[1];
    if (!slug || !/^[a-zA-Z0-9._-]+$/.test(slug)) return "";
    return `https://www.linkedin.com/in/${slug}/`;
  } catch {
    return "";
  }
}

export function getLinkedInProfileUrl(
  value: string | null | undefined,
  section?: LinkedInProfileSection,
): string {
  const base = normalizeLinkedInProfileUrl(value);
  if (!base || !section) return base;
  return `${base}${section}/`;
}
