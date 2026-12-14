import type { Certification, Education, Experience, Skill, SiteSettings } from "@/lib/portfolio";

/**
 * The official LinkedIn OpenID Connect API supplies basic identity fields only. This
 * planner handles the separate LinkedIn "Get a copy of your data" export for detailed
 * profile sections. Everything below runs in the admin's browser and only reads the
 * whitelisted columns; unrelated private export fields are never stored.
 */

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, newlines inside quotes, BOM). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return rows;
}

/** CSV text -> records keyed by lower-cased header. */
export function toRecords(text: string): Record<string, string>[] {
  const [header, ...rest] = parseCsv(text);
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return rest.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Loose name match: equal, or one contains the other (only when the shorter is long enough). */
export function similar(a: string, b: string, minContain = 4): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= minContain && long.includes(short);
}

const dash = " – ";
function period(start: string, end: string): string {
  if (!start && !end) return "";
  if (!start) return end;
  return `${start}${dash}${end || "Present"}`;
}
const yearOf = (s: string) => s.match(/\d{4}/)?.[0] ?? "";

export type ImportPlan = {
  profile: { full_name?: string; headline?: string; about?: string; location?: string } | null;
  experiences: {
    id?: string;
    role: string;
    company: string;
    period: string;
    description: string;
    sort_order: number;
  }[];
  education: {
    id?: string;
    school: string;
    degree: string;
    period: string;
    description: string;
    sort_order: number;
  }[];
  certifications: {
    id?: string;
    name: string;
    issuer: string;
    year: string;
    category: string;
    sort_order: number;
  }[];
  skills: { name: string; category: string; sort_order: number }[];
  unchanged: number;
  found: string[]; // which export files were recognised
};

export type Existing = {
  settings: SiteSettings | null;
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
  skills: Skill[];
};

/** `files` maps lower-cased file name (e.g. "positions.csv") to its text. */
export function planImport(files: Record<string, string>, ex: Existing): ImportPlan {
  const plan: ImportPlan = {
    profile: null,
    experiences: [],
    education: [],
    certifications: [],
    skills: [],
    unchanged: 0,
    found: [],
  };
  const get = (name: string) => {
    const t = files[name];
    if (t !== undefined) plan.found.push(name);
    return t === undefined ? null : toRecords(t);
  };

  // Profile: only headline, summary, location.
  const profile = get("profile.csv")?.[0];
  if (profile) {
    const p: NonNullable<ImportPlan["profile"]> = {};
    const fullName = [profile["first name"], profile["last name"]].filter(Boolean).join(" ").trim();
    if (fullName && fullName !== ex.settings?.full_name) p.full_name = fullName;
    if (profile["headline"] && profile["headline"] !== ex.settings?.headline)
      p.headline = profile["headline"];
    if (profile["summary"] && profile["summary"] !== ex.settings?.about)
      p.about = profile["summary"];
    if (profile["geo location"] && profile["geo location"] !== ex.settings?.location)
      p.location = profile["geo location"];
    if (Object.keys(p).length) plan.profile = p;
  }

  // Experience (LinkedIn lists newest first; keep that order for new rows).
  get("positions.csv")?.forEach((r, i) => {
    const company = r["company name"] ?? "";
    const role = r["title"] ?? "";
    if (!company && !role) return;
    const per = period(r["started on"] ?? "", r["finished on"] ?? "");
    const desc = r["description"] ?? "";
    const sameCompany = ex.experiences.filter((e) => similar(e.company, company));
    const match =
      sameCompany.find((e) => similar(e.role, role, 3)) ??
      (sameCompany.length === 1 ? sameCompany[0] : undefined);
    if (!match) {
      plan.experiences.push({ role, company, period: per, description: desc, sort_order: i });
    } else {
      const next = { period: per || match.period, description: desc || match.description };
      if (next.period !== match.period || next.description !== match.description) {
        plan.experiences.push({
          id: match.id,
          role: match.role,
          company: match.company,
          ...next,
          sort_order: match.sort_order,
        });
      } else plan.unchanged++;
    }
  });

  // Education.
  get("education.csv")?.forEach((r, i) => {
    const school = r["school name"] ?? "";
    if (!school) return;
    const per = period(yearOf(r["start date"] ?? ""), yearOf(r["end date"] ?? ""));
    const degree = r["degree name"] ?? "";
    const notes = [r["notes"], r["activities"]].filter(Boolean).join(" ");
    const match = ex.education.find((e) => similar(e.school, school));
    if (!match) {
      plan.education.push({ school, degree, period: per, description: notes, sort_order: i });
    } else {
      const next = {
        degree: degree || match.degree,
        period: per || match.period,
        description: notes || match.description,
      };
      if (
        next.degree !== match.degree ||
        next.period !== match.period ||
        next.description !== match.description
      ) {
        plan.education.push({
          id: match.id,
          school: match.school,
          ...next,
          sort_order: match.sort_order,
        });
      } else plan.unchanged++;
    }
  });

  // Certifications: match on name; keep the existing file/category, only refresh the year.
  get("certifications.csv")?.forEach((r, i) => {
    const name = r["name"] ?? "";
    if (!name) return;
    const issuer = r["authority"] ?? "";
    const year = yearOf(r["started on"] ?? "") || yearOf(r["finished on"] ?? "");
    const match = ex.certifications.find(
      (c) => similar(c.name, name, 10) && (!issuer || !c.issuer || similar(c.issuer, issuer)),
    );
    if (!match) {
      const category = /infosys/i.test(issuer) ? "Infosys Springboard" : "Courses & Programs";
      plan.certifications.push({ name, issuer, year, category, sort_order: 200 + i });
    } else if (year && year !== match.year) {
      plan.certifications.push({
        id: match.id,
        name: match.name,
        issuer: match.issuer,
        year,
        category: match.category,
        sort_order: match.sort_order,
      });
    } else plan.unchanged++;
  });

  // Skills: add the ones that are missing.
  const known = new Set(ex.skills.map((s) => norm(s.name)));
  get("skills.csv")?.forEach((r, i) => {
    const name = r["name"] ?? "";
    if (!name || known.has(norm(name))) return;
    known.add(norm(name));
    plan.skills.push({ name, category: "Other", sort_order: 100 + i });
  });

  return plan;
}

export const PLAN_FILES = [
  "profile.csv",
  "positions.csv",
  "education.csv",
  "certifications.csv",
  "skills.csv",
];
