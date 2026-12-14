import { supabase } from "@/integrations/supabase/client";

export type SiteSettings = {
  id: boolean;
  full_name: string;
  headline: string;
  tagline: string;
  about: string;
  location: string;
  email: string;
  linkedin_url: string;
  github_url: string;
  resume_url: string;
  avatar_path: string;
  avatar_external_url: string;
  about_image_path: string;
  hero_image_path: string;
  linkedin_imported_at: string | null;
};

export type Experience = {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  sort_order: number;
};

export type Education = {
  id: string;
  school: string;
  degree: string;
  period: string;
  description: string;
  sort_order: number;
};

export type Project = {
  id: string;
  title: string;
  summary: string;
  tech: string[];
  repo_url: string;
  demo_url: string;
  featured: boolean;
  sort_order: number;
  image_path: string;
  show_on_home?: boolean;
  source_provider?: string | null;
  source_external_id?: string | null;
  source_synced_at?: string | null;
  sync_locked?: boolean;
};

export type Skill = {
  id: string;
  name: string;
  category: string;
  sort_order: number;
};

export type Certification = {
  id: string;
  name: string;
  issuer: string;
  year: string;
  category: string;
  sort_order: number;
  preview_path: string;
  file_path: string;
  file_type: string;
  file_size: number;
};

export type MemorableImage = {
  id: string;
  title: string;
  caption: string;
  taken_on: string;
  image_path: string;
  sort_order: number;
};

export const portfolioKeys = {
  settings: ["site_settings"] as const,
  experiences: ["experiences"] as const,
  education: ["education"] as const,
  projects: ["projects"] as const,
  skills: ["skills"] as const,
  certifications: ["certifications"] as const,
  memories: ["memorable_images"] as const,
};

export async function fetchSettings(): Promise<SiteSettings | null> {
  const { data, error } = await supabase.from("site_settings").select("*").maybeSingle();
  if (error) throw error;
  return data as SiteSettings | null;
}

export async function fetchExperiences(): Promise<Experience[]> {
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Experience[];
}

export async function fetchProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function fetchSkills(): Promise<Skill[]> {
  const { data, error } = await supabase
    .from("skills")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Skill[];
}

export async function fetchCertifications(): Promise<Certification[]> {
  const { data, error } = await supabase
    .from("certifications")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Certification[];
}

export async function fetchEducation(): Promise<Education[]> {
  const { data, error } = await supabase
    .from("education")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Education[];
}

/** Memorable photos for the "Memories" gallery (files live in the portfolio-media bucket). */
export async function fetchMemorableImages(): Promise<MemorableImage[]> {
  const { data, error } = await supabase
    .from("memorable_images")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as MemorableImage[];
}
