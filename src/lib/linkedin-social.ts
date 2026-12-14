import { supabase } from "@/integrations/supabase/client";

export type LinkedInPost = {
  id: string;
  content: string;
  share_url: string | null;
  media_url: string | null;
  posted_at: string | null;
  visibility: string;
  show_on_page: boolean;
};

export type LinkedInConnectedApp = {
  id: string;
  app_name: string;
  description: string;
  app_url: string | null;
  logo_url: string | null;
  sort_order: number;
  show_on_page: boolean;
};

export type LinkedInInterest = {
  id: string;
  category: string;
  name: string;
  description: string;
  followers: string;
  profile_url: string | null;
  is_following: boolean;
  sort_order: number;
  show_on_page: boolean;
};

export type LinkedInConnection = {
  id: string;
  first_name: string;
  last_name: string;
  profile_url: string | null;
  company: string;
  position: string;
  connected_on: string | null;
  show_on_page: boolean;
};

type QueryResult<T> = { data: T[] | null; error: { message: string } | null };

export async function fetchLinkedInPosts(): Promise<LinkedInPost[]> {
  const query = supabase.from("linkedin_posts" as never).select("*")
    .eq("show_on_page", true)
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(5);
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInPost>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchLinkedInConnections(): Promise<LinkedInConnection[]> {
  const query = supabase.from("linkedin_connections" as never).select("*")
    .eq("show_on_page", true)
    .order("connected_on", { ascending: false, nullsFirst: false })
    .limit(5);
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInConnection>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchAdminLinkedInConnections(): Promise<LinkedInConnection[]> {
  const query = supabase.from("linkedin_connections" as never).select("*")
    .order("connected_on", { ascending: false, nullsFirst: false })
    .limit(500);
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInConnection>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}


export async function fetchLinkedInApps(): Promise<LinkedInConnectedApp[]> {
  const query = supabase.from("linkedin_connected_apps" as never).select("*")
    .eq("show_on_page", true)
    .order("sort_order", { ascending: true });
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInConnectedApp>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchAdminLinkedInApps(): Promise<LinkedInConnectedApp[]> {
  const query = supabase.from("linkedin_connected_apps" as never).select("*")
    .order("sort_order", { ascending: true });
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInConnectedApp>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchLinkedInInterests(): Promise<LinkedInInterest[]> {
  const query = supabase.from("linkedin_interests" as never).select("*")
    .eq("show_on_page", true)
    .order("sort_order", { ascending: true });
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInInterest>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchAdminLinkedInInterests(): Promise<LinkedInInterest[]> {
  const query = supabase.from("linkedin_interests" as never).select("*")
    .order("sort_order", { ascending: true });
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInInterest>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}


export async function fetchAdminLinkedInPosts(): Promise<LinkedInPost[]> {
  const query = supabase.from("linkedin_posts" as never).select("*")
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(500);
  const { data, error } = await (query as unknown as Promise<QueryResult<LinkedInPost>>);
  if (error) throw new Error(error.message);
  return data ?? [];
}
