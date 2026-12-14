-- Second profile photo (shown beside the About text) + default photos shipped in /public/images.
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS about_image_path text NOT NULL DEFAULT '';

-- Only fill the photos in if nothing was uploaded through the admin yet.
UPDATE public.site_settings SET avatar_path = '/images/avatar.jpg'
WHERE id = true AND avatar_path = '';
UPDATE public.site_settings SET about_image_path = '/images/about-portrait.jpg'
WHERE id = true AND about_image_path = '';
