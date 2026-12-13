-- Import certificate files (served statically from /public/certificates).
-- Idempotent: rows are matched on (name, issuer); existing rows only get a file
-- attached if they don't already have one. Safe to run more than once.

WITH v(name, issuer, year, category, sort_order, file_path, file_type, file_size) AS (VALUES
  ('Data Science Internship Certification', 'Corizo Edutech (IBM)', '2026', 'Internships', 10, '/certificates/internships/corizo-internship-completion.pdf', 'application/pdf', 451550),
  ('Data Science Training Certificate', 'Corizo Edutech (IBM)', '2026', 'Internships', 11, '/certificates/internships/corizo-training-completion.pdf', 'application/pdf', 511533),
  ('Python Programming Internship Certificate', 'CodeAlpha', '2026', 'Internships', 12, '/certificates/internships/codealpha-completion.pdf', 'application/pdf', 176518),
  ('Letter of Recommendation: Python Programming Internship', 'CodeAlpha', '2026', 'Internships', 13, '/certificates/internships/codealpha-recommendation-letter.pdf', 'application/pdf', 171104),
  ('Python Programming Internship Certificate (Feb to Mar 2026)', 'InternPe', '2026', 'Internships', 14, '/certificates/internships/internpe-1-completion.png', 'image/png', 143844),
  ('Python Programming Internship Certificate (Jun to Jul 2026)', 'InternPe', '2026', 'Internships', 15, '/certificates/internships/internpe-2-completion.png', 'image/png', 160259),
  ('AI Bootcamp', 'Intellipaat', '2026', 'Courses & Programs', 31, '/certificates/courses/intellipaat-ai-bootcamp.pdf', 'application/pdf', 504606),
  ('AI Tools & ChatGPT Workshop', 'Be10x', '2026', 'Courses & Programs', 32, '/certificates/courses/be10x-ai-tools-workshop.pdf', 'application/pdf', 203393),
  ('Foundational Course on Applied Machine Learning and AI', 'Confederation of Indian Industry (CII)', '2026', 'Courses & Programs', 33, '/certificates/courses/cii-applied-ml-and-ai.png', 'image/png', 133708),
  ('Machine Learning and Image Processing', 'Nasscom Foundation (thingQbator)', '', 'Courses & Programs', 34, '/certificates/courses/nasscom-ml-image-processing.pdf', 'application/pdf', 1006242),
  ('Problem Solving Through Programming in C', 'NPTEL', '2026', 'Courses & Programs', 35, '/certificates/courses/nptel-c-programming.png', 'image/png', 182534),
  ('C++ Programming for Beginners', 'GUVI', '2026', 'Courses & Programs', 36, '/certificates/courses/guvi-cpp-for-beginners.png', 'image/png', 401012),
  ('Honours Diploma in Computer Application (HDCA), Grade A', 'CSC Computer Education', '2025', 'Courses & Programs', 37, '/certificates/courses/csc-hdca-diploma.pdf', 'application/pdf', 147595),
  ('Introduction to Data Science', 'Infosys Springboard', '2025', 'Infosys Springboard', 50, '/certificates/infosys-springboard/introduction-to-data-science.png', 'image/png', 305598),
  ('Learning Full Stack Development', 'Infosys Springboard', '2025', 'Infosys Springboard', 51, '/certificates/infosys-springboard/full-stack-development.pdf', 'application/pdf', 231918),
  ('Python for Data Science', 'Infosys Springboard', '2026', 'Infosys Springboard', 52, '/certificates/infosys-springboard/python-for-data-science.png', 'image/png', 304948),
  ('Basics of Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 53, '/certificates/infosys-springboard/basics-of-python.pdf', 'application/pdf', 364964),
  ('Programming Concepts in Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 54, '/certificates/infosys-springboard/programming-concepts-in-python.pdf', 'application/pdf', 231066),
  ('Basics of Linear Algebra using Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 55, '/certificates/infosys-springboard/linear-algebra-using-python.pdf', 'application/pdf', 231587),
  ('Getting Started with Object-Oriented Programming in Python 3', 'Infosys Springboard', '2026', 'Infosys Springboard', 56, '/certificates/infosys-springboard/oop-in-python-3.pdf', 'application/pdf', 233786),
  ('Fast Numerical Computing with Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 57, '/certificates/infosys-springboard/fast-numerical-computing-numpy.pdf', 'application/pdf', 231769),
  ('Introduction to Artificial Intelligence', 'Infosys Springboard', '2026', 'Infosys Springboard', 58, '/certificates/infosys-springboard/introduction-to-ai.pdf', 'application/pdf', 231284),
  ('Introduction to Machine Learning', 'Infosys Springboard', '2026', 'Infosys Springboard', 59, '/certificates/infosys-springboard/introduction-to-machine-learning.pdf', 'application/pdf', 230293),
  ('Machine Learning Beginner', 'Infosys Springboard', '2026', 'Infosys Springboard', 60, '/certificates/infosys-springboard/machine-learning-beginner.pdf', 'application/pdf', 230049),
  ('Introduction to Natural Language Processing', 'Infosys Springboard', '2026', 'Infosys Springboard', 61, '/certificates/infosys-springboard/introduction-to-nlp.pdf', 'application/pdf', 231505),
  ('Excel with Python: Working with Excel Spreadsheets from Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 62, '/certificates/infosys-springboard/excel-with-python-spreadsheets.png', 'image/png', 133995),
  ('Excel with Python: Constructing Data Visualizations', 'Infosys Springboard', '2026', 'Infosys Springboard', 63, '/certificates/infosys-springboard/excel-with-python-visualizations.png', 'image/png', 133132),
  ('Blender for Beginners', 'Infosys Springboard', '2026', 'Infosys Springboard', 64, '/certificates/infosys-springboard/blender-beginners.png', 'image/png', 302085),
  ('How Culture Impacts Communication', 'Infosys Springboard', '2026', 'Infosys Springboard', 65, '/certificates/infosys-springboard/culture-and-communication.png', 'image/png', 126794),
  ('Python Foundation Certification', 'Infosys Springboard', '2026', 'Infosys Springboard', 66, '/certificates/infosys-springboard/python-foundation-certification.pdf', 'application/pdf', 358793),
  ('Java Programming Fundamentals', 'Infosys Springboard', '2026', 'Infosys Springboard', 67, '/certificates/infosys-springboard/java-programming-fundamentals.pdf', 'application/pdf', 221330),
  ('Java Foundation Certification', 'Infosys Springboard', '2026', 'Infosys Springboard', 68, '/certificates/infosys-springboard/java-foundation-certification.pdf', 'application/pdf', 216530),
  ('Learn R Programming', 'Infosys Springboard', '2026', 'Infosys Springboard', 69, '/certificates/infosys-springboard/learn-r-programming.pdf', 'application/pdf', 216978),
  ('Data Science Internship Offer Letter', 'Corizo Edutech (IBM)', '2026', 'Offer Letters', 80, '/certificates/offer-letters/corizo-offer-letter.png', 'image/png', 165727),
  ('Python Programming Internship Offer Letter', 'CodeAlpha', '2026', 'Offer Letters', 81, '/certificates/offer-letters/codealpha-offer-letter.pdf', 'application/pdf', 184346),
  ('Python Programming Internship Offer Letter (Feb to Mar 2026)', 'InternPe', '2026', 'Offer Letters', 82, '/certificates/offer-letters/internpe-1-offer-letter.png', 'image/png', 159773),
  ('Python Programming Internship Offer Letter (Jun to Jul 2026)', 'InternPe', '2026', 'Offer Letters', 83, '/certificates/offer-letters/internpe-2-offer-letter.png', 'image/png', 165970),
  ('Data Science Internship Offer Letter', 'Codomax Digital Solutions', '2026', 'Offer Letters', 84, '/certificates/offer-letters/codomax-offer-letter.pdf', 'application/pdf', 705424),
  ('Student Partner Program Offer Letter', 'Internshala', '2026', 'Offer Letters', 85, '/certificates/offer-letters/internshala-student-partner-offer-letter.png', 'image/png', 119937)
)
UPDATE public.certifications c
SET category   = v.category,
    sort_order = v.sort_order,
    file_path  = CASE WHEN c.file_path = '' THEN v.file_path ELSE c.file_path END,
    file_type  = CASE WHEN c.file_path = '' THEN v.file_type ELSE c.file_type END,
    file_size  = CASE WHEN c.file_path = '' THEN v.file_size ELSE c.file_size END
FROM v
WHERE c.name = v.name AND c.issuer = v.issuer;

WITH v(name, issuer, year, category, sort_order, file_path, file_type, file_size) AS (VALUES
  ('Data Science Internship Certification', 'Corizo Edutech (IBM)', '2026', 'Internships', 10, '/certificates/internships/corizo-internship-completion.pdf', 'application/pdf', 451550),
  ('Data Science Training Certificate', 'Corizo Edutech (IBM)', '2026', 'Internships', 11, '/certificates/internships/corizo-training-completion.pdf', 'application/pdf', 511533),
  ('Python Programming Internship Certificate', 'CodeAlpha', '2026', 'Internships', 12, '/certificates/internships/codealpha-completion.pdf', 'application/pdf', 176518),
  ('Letter of Recommendation: Python Programming Internship', 'CodeAlpha', '2026', 'Internships', 13, '/certificates/internships/codealpha-recommendation-letter.pdf', 'application/pdf', 171104),
  ('Python Programming Internship Certificate (Feb to Mar 2026)', 'InternPe', '2026', 'Internships', 14, '/certificates/internships/internpe-1-completion.png', 'image/png', 143844),
  ('Python Programming Internship Certificate (Jun to Jul 2026)', 'InternPe', '2026', 'Internships', 15, '/certificates/internships/internpe-2-completion.png', 'image/png', 160259),
  ('AI Bootcamp', 'Intellipaat', '2026', 'Courses & Programs', 31, '/certificates/courses/intellipaat-ai-bootcamp.pdf', 'application/pdf', 504606),
  ('AI Tools & ChatGPT Workshop', 'Be10x', '2026', 'Courses & Programs', 32, '/certificates/courses/be10x-ai-tools-workshop.pdf', 'application/pdf', 203393),
  ('Foundational Course on Applied Machine Learning and AI', 'Confederation of Indian Industry (CII)', '2026', 'Courses & Programs', 33, '/certificates/courses/cii-applied-ml-and-ai.png', 'image/png', 133708),
  ('Machine Learning and Image Processing', 'Nasscom Foundation (thingQbator)', '', 'Courses & Programs', 34, '/certificates/courses/nasscom-ml-image-processing.pdf', 'application/pdf', 1006242),
  ('Problem Solving Through Programming in C', 'NPTEL', '2026', 'Courses & Programs', 35, '/certificates/courses/nptel-c-programming.png', 'image/png', 182534),
  ('C++ Programming for Beginners', 'GUVI', '2026', 'Courses & Programs', 36, '/certificates/courses/guvi-cpp-for-beginners.png', 'image/png', 401012),
  ('Honours Diploma in Computer Application (HDCA), Grade A', 'CSC Computer Education', '2025', 'Courses & Programs', 37, '/certificates/courses/csc-hdca-diploma.pdf', 'application/pdf', 147595),
  ('Introduction to Data Science', 'Infosys Springboard', '2025', 'Infosys Springboard', 50, '/certificates/infosys-springboard/introduction-to-data-science.png', 'image/png', 305598),
  ('Learning Full Stack Development', 'Infosys Springboard', '2025', 'Infosys Springboard', 51, '/certificates/infosys-springboard/full-stack-development.pdf', 'application/pdf', 231918),
  ('Python for Data Science', 'Infosys Springboard', '2026', 'Infosys Springboard', 52, '/certificates/infosys-springboard/python-for-data-science.png', 'image/png', 304948),
  ('Basics of Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 53, '/certificates/infosys-springboard/basics-of-python.pdf', 'application/pdf', 364964),
  ('Programming Concepts in Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 54, '/certificates/infosys-springboard/programming-concepts-in-python.pdf', 'application/pdf', 231066),
  ('Basics of Linear Algebra using Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 55, '/certificates/infosys-springboard/linear-algebra-using-python.pdf', 'application/pdf', 231587),
  ('Getting Started with Object-Oriented Programming in Python 3', 'Infosys Springboard', '2026', 'Infosys Springboard', 56, '/certificates/infosys-springboard/oop-in-python-3.pdf', 'application/pdf', 233786),
  ('Fast Numerical Computing with Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 57, '/certificates/infosys-springboard/fast-numerical-computing-numpy.pdf', 'application/pdf', 231769),
  ('Introduction to Artificial Intelligence', 'Infosys Springboard', '2026', 'Infosys Springboard', 58, '/certificates/infosys-springboard/introduction-to-ai.pdf', 'application/pdf', 231284),
  ('Introduction to Machine Learning', 'Infosys Springboard', '2026', 'Infosys Springboard', 59, '/certificates/infosys-springboard/introduction-to-machine-learning.pdf', 'application/pdf', 230293),
  ('Machine Learning Beginner', 'Infosys Springboard', '2026', 'Infosys Springboard', 60, '/certificates/infosys-springboard/machine-learning-beginner.pdf', 'application/pdf', 230049),
  ('Introduction to Natural Language Processing', 'Infosys Springboard', '2026', 'Infosys Springboard', 61, '/certificates/infosys-springboard/introduction-to-nlp.pdf', 'application/pdf', 231505),
  ('Excel with Python: Working with Excel Spreadsheets from Python', 'Infosys Springboard', '2026', 'Infosys Springboard', 62, '/certificates/infosys-springboard/excel-with-python-spreadsheets.png', 'image/png', 133995),
  ('Excel with Python: Constructing Data Visualizations', 'Infosys Springboard', '2026', 'Infosys Springboard', 63, '/certificates/infosys-springboard/excel-with-python-visualizations.png', 'image/png', 133132),
  ('Blender for Beginners', 'Infosys Springboard', '2026', 'Infosys Springboard', 64, '/certificates/infosys-springboard/blender-beginners.png', 'image/png', 302085),
  ('How Culture Impacts Communication', 'Infosys Springboard', '2026', 'Infosys Springboard', 65, '/certificates/infosys-springboard/culture-and-communication.png', 'image/png', 126794),
  ('Python Foundation Certification', 'Infosys Springboard', '2026', 'Infosys Springboard', 66, '/certificates/infosys-springboard/python-foundation-certification.pdf', 'application/pdf', 358793),
  ('Java Programming Fundamentals', 'Infosys Springboard', '2026', 'Infosys Springboard', 67, '/certificates/infosys-springboard/java-programming-fundamentals.pdf', 'application/pdf', 221330),
  ('Java Foundation Certification', 'Infosys Springboard', '2026', 'Infosys Springboard', 68, '/certificates/infosys-springboard/java-foundation-certification.pdf', 'application/pdf', 216530),
  ('Learn R Programming', 'Infosys Springboard', '2026', 'Infosys Springboard', 69, '/certificates/infosys-springboard/learn-r-programming.pdf', 'application/pdf', 216978),
  ('Data Science Internship Offer Letter', 'Corizo Edutech (IBM)', '2026', 'Offer Letters', 80, '/certificates/offer-letters/corizo-offer-letter.png', 'image/png', 165727),
  ('Python Programming Internship Offer Letter', 'CodeAlpha', '2026', 'Offer Letters', 81, '/certificates/offer-letters/codealpha-offer-letter.pdf', 'application/pdf', 184346),
  ('Python Programming Internship Offer Letter (Feb to Mar 2026)', 'InternPe', '2026', 'Offer Letters', 82, '/certificates/offer-letters/internpe-1-offer-letter.png', 'image/png', 159773),
  ('Python Programming Internship Offer Letter (Jun to Jul 2026)', 'InternPe', '2026', 'Offer Letters', 83, '/certificates/offer-letters/internpe-2-offer-letter.png', 'image/png', 165970),
  ('Data Science Internship Offer Letter', 'Codomax Digital Solutions', '2026', 'Offer Letters', 84, '/certificates/offer-letters/codomax-offer-letter.pdf', 'application/pdf', 705424),
  ('Student Partner Program Offer Letter', 'Internshala', '2026', 'Offer Letters', 85, '/certificates/offer-letters/internshala-student-partner-offer-letter.png', 'image/png', 119937)
)
INSERT INTO public.certifications (name, issuer, year, category, sort_order, file_path, file_type, file_size)
SELECT v.name, v.issuer, v.year, v.category, v.sort_order, v.file_path, v.file_type, v.file_size
FROM v
WHERE NOT EXISTS (SELECT 1 FROM public.certifications c WHERE c.name = v.name AND c.issuer = v.issuer);

-- Certificates that already existed without a matching file
UPDATE public.certifications SET category = 'Courses & Programs', sort_order = 30
WHERE name = 'AI & Data Science Certification' AND issuer = 'IIT Patna / Vishlesan I-Hub Foundation';
UPDATE public.certifications SET category = 'Courses & Programs', sort_order = 38
WHERE name = 'Student Partner Program' AND issuer = 'Internshala';

-- Experience dates now backed by the completion certificates
UPDATE public.experiences SET period = 'Jul 2026 – Sep 2026'
WHERE company = 'Corizo Edutech (IBM)' AND role = 'Data Science Intern';
UPDATE public.experiences SET period = 'Feb 2026'
WHERE company = 'CodeAlpha' AND role = 'Student Intern';
UPDATE public.experiences SET period = 'Feb – Mar 2026, Jun – Jul 2026'
WHERE company = 'InternPe' AND role = 'Summer Intern';

INSERT INTO public.experiences (role, company, period, description, sort_order)
SELECT 'Data Science Intern', 'Codomax Digital Solutions', 'Dec 2026',
       'One-month virtual Data Science internship (3 to 31 Dec 2026), with tasks assigned, submitted and tracked through the Codomax internship portal.', 0
WHERE NOT EXISTS (SELECT 1 FROM public.experiences WHERE company = 'Codomax Digital Solutions');

-- Skills evidenced by the certificates
INSERT INTO public.skills (name, category, sort_order)
SELECT v.name, v.category, v.sort_order
FROM (VALUES
  ('C','Languages',22),
  ('R','Languages',23),
  ('HTML & CSS','Engineering',24),
  ('MySQL','Engineering',25),
  ('Linear Algebra','AI & Data',26),
  ('Excel Automation (openpyxl)','Libraries',27),
  ('Blender','Engineering',28)
) AS v(name, category, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.skills s WHERE lower(s.name) = lower(v.name));
