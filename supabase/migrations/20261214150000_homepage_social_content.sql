-- Preview portfolio content controls and LinkedIn public-feed tables.
-- Existing content is preserved. All existing rows default to hidden on the curated homepage;
-- the owner can explicitly select which items appear in Admin.

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS show_about_on_home boolean NOT NULL DEFAULT false;

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.education ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.skills ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.certifications ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.memorable_images ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.linkedin_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL DEFAULT '',
  share_url text UNIQUE,
  posted_at timestamptz,
  visibility text NOT NULL DEFAULT 'Private',
  show_on_page boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.linkedin_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  profile_url text UNIQUE,
  company text NOT NULL DEFAULT '',
  position text NOT NULL DEFAULT '',
  connected_on timestamptz,
  show_on_page boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.linkedin_posts TO anon, authenticated;
GRANT SELECT ON public.linkedin_connections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.linkedin_posts TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.linkedin_connections TO authenticated;
GRANT ALL ON public.linkedin_posts TO service_role;
GRANT ALL ON public.linkedin_connections TO service_role;

ALTER TABLE public.linkedin_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view selected LinkedIn posts" ON public.linkedin_posts;
CREATE POLICY "Public can view selected LinkedIn posts" ON public.linkedin_posts
  FOR SELECT TO anon, authenticated
  USING (show_on_page = true AND lower(visibility) IN ('public', 'anyone'));

DROP POLICY IF EXISTS "Admins manage LinkedIn posts" ON public.linkedin_posts;
CREATE POLICY "Admins manage LinkedIn posts" ON public.linkedin_posts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view selected LinkedIn connections" ON public.linkedin_connections;
CREATE POLICY "Public can view selected LinkedIn connections" ON public.linkedin_connections
  FOR SELECT TO anon, authenticated
  USING (show_on_page = true);

DROP POLICY IF EXISTS "Admins manage LinkedIn connections" ON public.linkedin_connections;
CREATE POLICY "Admins manage LinkedIn connections" ON public.linkedin_connections
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS linkedin_posts_updated ON public.linkedin_posts;
CREATE TRIGGER linkedin_posts_updated BEFORE UPDATE ON public.linkedin_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS linkedin_connections_updated ON public.linkedin_connections;
CREATE TRIGGER linkedin_connections_updated BEFORE UPDATE ON public.linkedin_connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
