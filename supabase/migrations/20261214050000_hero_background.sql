-- Hero background photo (managed from /admin -> Profile).
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS hero_image_path text NOT NULL DEFAULT '';

UPDATE public.site_settings SET hero_image_path = '/images/hero-bg.jpg'
WHERE id = true AND hero_image_path = '';
