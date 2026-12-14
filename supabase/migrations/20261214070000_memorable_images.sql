-- "Memories" gallery: memorable photos shown on the portfolio.
-- Files live in the existing public `portfolio-media` bucket (uploaded from /admin ->
-- Memories, stored under the row id; 5 MB limit, PNG/JPEG/WebP/GIF), so no new bucket or storage policy is needed.
-- Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS public.memorable_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  taken_on text NOT NULL DEFAULT '',
  image_path text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.memorable_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memorable_images TO authenticated;
GRANT ALL ON public.memorable_images TO service_role;

ALTER TABLE public.memorable_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view memorable images" ON public.memorable_images;
CREATE POLICY "Public can view memorable images" ON public.memorable_images
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage memorable images" ON public.memorable_images;
CREATE POLICY "Admins manage memorable images" ON public.memorable_images
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS memorable_images_updated ON public.memorable_images;
CREATE TRIGGER memorable_images_updated BEFORE UPDATE ON public.memorable_images
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
