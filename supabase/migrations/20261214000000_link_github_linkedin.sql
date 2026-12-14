-- Link the portfolio to the owner's real LinkedIn + GitHub profiles and
-- import public GitHub repositories as projects.
-- Idempotent: safe to run more than once. Data-only (no schema changes).

-- 1) Profile links ----------------------------------------------------------
UPDATE public.site_settings
SET linkedin_url = 'https://www.linkedin.com/in/ashwinraj-b-off/',
    github_url   = 'https://github.com/Ashwinraj-B'
WHERE id = true;

-- 2) Existing project now has a public repo --------------------------------
UPDATE public.projects
SET repo_url = 'https://github.com/Ashwinraj-B/Hand-Gestures',
    summary  = 'Project #1 of my #100ProjectsChallenge: hands-free Google Slides control using real-time hand-gesture recognition (open palm, fist, two/three fingers) with MediaPipe, OpenCV and PyAutoGUI.',
    tech     = ARRAY['Python','MediaPipe','OpenCV','PyAutoGUI','Computer Vision']
WHERE title = 'Hand Gesture Recognition';

-- 3) Experience description matches the actual CodeAlpha repos --------------
UPDATE public.experiences
SET description = 'Completed structured Python tasks with reviewed deliverables, including a chatbot, the backend logic for a Hangman word game, and a stock-investment tracker.'
WHERE company = 'CodeAlpha' AND role = 'Student Intern';

-- 4) New projects from GitHub (skipped if the repo URL is already present) --
INSERT INTO public.projects (title, summary, tech, repo_url, featured, sort_order)
SELECT v.title, v.summary, v.tech, v.repo_url, false, v.sort_order
FROM (VALUES
  ('NHANES Body Metrics Analysis',
   'Exploratory and statistical analysis of NHANES adult body measurements (4,081 male / 4,221 female records) built from first principles with NumPy and Matplotlib: descriptive statistics, BMI, z-score standardization and correlation, with no pandas or scipy.stats.',
   ARRAY['Python','NumPy','Matplotlib','Jupyter Notebook'],
   'https://github.com/Ashwinraj-B/NHANES-numpy-body-metrics', 6),
  ('Stock Tracker',
   'A basic tracking program that stores the details of stocks invested in. Built as a CodeAlpha internship task.',
   ARRAY['Python'],
   'https://github.com/Ashwinraj-B/CodeAlpha_Stock_tracker', 7),
  ('Hangman Word Game',
   'Backend logic for a basic word-guessing Hangman game. Built as a CodeAlpha internship task.',
   ARRAY['Python'],
   'https://github.com/Ashwinraj-B/CodeAlpha_Hangman_WordsGame', 8),
  ('Basic Chatbot',
   'A basic chatbot written in Python. Built as a CodeAlpha internship task.',
   ARRAY['Python'],
   'https://github.com/Ashwinraj-B/CodeAlpha_Chatbot_basic', 9),
  ('This Portfolio',
   'The site you are looking at: a dynamic, editable portfolio built with TanStack Start (React 19, SSR) and Supabase, with content managed from a protected admin dashboard.',
   ARRAY['TypeScript','TanStack Start','React','Supabase','Tailwind CSS'],
   'https://github.com/Ashwinraj-B/AshwinrajB_portfolio', 10)
) AS v(title, summary, tech, repo_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.repo_url = v.repo_url);

-- 5) Skills evidenced by the GitHub repositories ------------------------------
INSERT INTO public.skills (name, category, sort_order)
SELECT v.name, v.category, v.sort_order
FROM (VALUES
  ('TypeScript','Languages',16),
  ('Computer Vision','AI & Data',17),
  ('Statistical Analysis','AI & Data',18),
  ('React','Engineering',19),
  ('Supabase','Engineering',20),
  ('Jupyter Notebook','Engineering',21)
) AS v(name, category, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.skills s WHERE lower(s.name) = lower(v.name));

-- 6) Closing line from the GitHub profile bio (added once)
UPDATE public.site_settings
SET about = about || E'\n' || 'I''m an aspiring engineering student, chasing success through hard work, smart work, and a mindset rooted in joy and focus.'
WHERE id = true AND about NOT ILIKE '%hard work, smart work%';
