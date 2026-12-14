-- Additional content for the LinkedIn-style profile page.
-- No existing portfolio rows are changed or deleted.

ALTER TABLE public.linkedin_posts
  ADD COLUMN IF NOT EXISTS media_url text;

CREATE TABLE IF NOT EXISTS public.linkedin_connected_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  app_url text,
  logo_url text,
  sort_order integer NOT NULL DEFAULT 0,
  show_on_page boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.linkedin_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'Companies',
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  followers text NOT NULL DEFAULT '',
  profile_url text,
  is_following boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  show_on_page boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.linkedin_connected_apps TO anon, authenticated;
GRANT SELECT ON public.linkedin_interests TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.linkedin_connected_apps TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.linkedin_interests TO authenticated;
GRANT ALL ON public.linkedin_connected_apps TO service_role;
GRANT ALL ON public.linkedin_interests TO service_role;

ALTER TABLE public.linkedin_connected_apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linkedin_interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view selected LinkedIn apps" ON public.linkedin_connected_apps;
CREATE POLICY "Public can view selected LinkedIn apps" ON public.linkedin_connected_apps
  FOR SELECT TO anon, authenticated
  USING (show_on_page = true);

DROP POLICY IF EXISTS "Admins manage LinkedIn apps" ON public.linkedin_connected_apps;
CREATE POLICY "Admins manage LinkedIn apps" ON public.linkedin_connected_apps
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view selected LinkedIn interests" ON public.linkedin_interests;
CREATE POLICY "Public can view selected LinkedIn interests" ON public.linkedin_interests
  FOR SELECT TO anon, authenticated
  USING (show_on_page = true);

DROP POLICY IF EXISTS "Admins manage LinkedIn interests" ON public.linkedin_interests;
CREATE POLICY "Admins manage LinkedIn interests" ON public.linkedin_interests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS linkedin_connected_apps_updated ON public.linkedin_connected_apps;
CREATE TRIGGER linkedin_connected_apps_updated BEFORE UPDATE ON public.linkedin_connected_apps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS linkedin_interests_updated ON public.linkedin_interests;
CREATE TRIGGER linkedin_interests_updated BEFORE UPDATE ON public.linkedin_interests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
