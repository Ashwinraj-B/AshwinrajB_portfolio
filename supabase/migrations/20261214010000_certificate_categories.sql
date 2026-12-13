-- Group certificates on the public page (Internships, Courses & Programs, ...).
ALTER TABLE public.certifications
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
