-- Education section (also a target for the LinkedIn export import in /admin).
CREATE TABLE IF NOT EXISTS public.education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school text NOT NULL DEFAULT '',
  degree text NOT NULL DEFAULT '',
  period text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view education" ON public.education;
CREATE POLICY "Public can view education" ON public.education FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage education" ON public.education;
CREATE POLICY "Admins manage education" ON public.education FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed from facts already on the portfolio / certificates (no dates invented).
INSERT INTO public.education (school, degree, period, description, sort_order)
SELECT 'Panimalar Engineering College', 'B.Tech, Artificial Intelligence & Data Science', '', '', 1
WHERE NOT EXISTS (SELECT 1 FROM public.education WHERE school = 'Panimalar Engineering College');

INSERT INTO public.education (school, degree, period, description, sort_order)
SELECT 'CSC Computer Education', 'Honours Diploma in Computer Application (HDCA)', 'Aug 2024 – Aug 2025',
       'Overall grade A. Coverage: MS Office, C, C++ (OOP), Python, HTML5 & CSS3, MySQL, Internet, Digital Marketing & ChatGPT.', 2
WHERE NOT EXISTS (SELECT 1 FROM public.education WHERE school = 'CSC Computer Education');
