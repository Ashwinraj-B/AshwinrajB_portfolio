-- Preview portfolio content controls and LinkedIn public-feed tables.
-- Existing records are preserved. The first five existing rows in each collection (by sort_order)
-- are initially selected so the current homepage does not go blank; the owner can change these
-- choices in Admin. New rows remain hidden until explicitly selected.

ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS show_about_on_home boolean NOT NULL DEFAULT false;

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.education ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.skills ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.certifications ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;
ALTER TABLE public.memorable_images ADD COLUMN IF NOT EXISTS show_on_home boolean NOT NULL DEFAULT false;

-- Keep the About section enabled when profile copy already exists.
UPDATE public.site_settings
SET show_about_on_home = true
WHERE show_about_on_home = false
  AND NULLIF(trim(about), '') IS NOT NULL;

-- Seed up to five existing rows per collection by the order already managed in Admin.
-- The NOT EXISTS checks preserve any selections that may have been set before this migration runs.
DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.experiences WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.experiences
    )
    UPDATE public.experiences AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.education WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.education
    )
    UPDATE public.education AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.projects WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.projects
    )
    UPDATE public.projects AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.skills WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.skills
    )
    UPDATE public.skills AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.certifications WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.certifications
    )
    UPDATE public.certifications AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.memorable_images WHERE show_on_home = true) THEN
    WITH ranked AS (
      SELECT id, row_number() OVER (ORDER BY sort_order ASC, id ASC) AS position
      FROM public.memorable_images
    )
    UPDATE public.memorable_images AS item
    SET show_on_home = true
    FROM ranked
    WHERE item.id = ranked.id AND ranked.position <= 5;
  END IF;
END $;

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
