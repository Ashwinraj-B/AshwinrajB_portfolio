-- Preview image (first page) for each certificate; powers the hover popup.
ALTER TABLE public.certifications
  ADD COLUMN IF NOT EXISTS preview_path text NOT NULL DEFAULT '';

UPDATE public.certifications c SET preview_path = v.preview_path
FROM (VALUES
  ('/certificates/internships/corizo-internship-completion.pdf', '/certificates/previews/internships-corizo-internship-completion.jpg'),
  ('/certificates/internships/corizo-training-completion.pdf', '/certificates/previews/internships-corizo-training-completion.jpg'),
  ('/certificates/internships/codealpha-completion.pdf', '/certificates/previews/internships-codealpha-completion.jpg'),
  ('/certificates/internships/codealpha-recommendation-letter.pdf', '/certificates/previews/internships-codealpha-recommendation-letter.jpg'),
  ('/certificates/internships/internpe-1-completion.png', '/certificates/previews/internships-internpe-1-completion.jpg'),
  ('/certificates/internships/internpe-2-completion.png', '/certificates/previews/internships-internpe-2-completion.jpg'),
  ('/certificates/courses/intellipaat-ai-bootcamp.pdf', '/certificates/previews/courses-intellipaat-ai-bootcamp.jpg'),
  ('/certificates/courses/be10x-ai-tools-workshop.pdf', '/certificates/previews/courses-be10x-ai-tools-workshop.jpg'),
  ('/certificates/courses/cii-applied-ml-and-ai.png', '/certificates/previews/courses-cii-applied-ml-and-ai.jpg'),
  ('/certificates/courses/nasscom-ml-image-processing.pdf', '/certificates/previews/courses-nasscom-ml-image-processing.jpg'),
  ('/certificates/courses/nptel-c-programming.png', '/certificates/previews/courses-nptel-c-programming.jpg'),
  ('/certificates/courses/guvi-cpp-for-beginners.png', '/certificates/previews/courses-guvi-cpp-for-beginners.jpg'),
  ('/certificates/courses/csc-hdca-diploma.pdf', '/certificates/previews/courses-csc-hdca-diploma.jpg'),
  ('/certificates/infosys-springboard/introduction-to-data-science.png', '/certificates/previews/infosys-springboard-introduction-to-data-science.jpg'),
  ('/certificates/infosys-springboard/full-stack-development.pdf', '/certificates/previews/infosys-springboard-full-stack-development.jpg'),
  ('/certificates/infosys-springboard/python-for-data-science.png', '/certificates/previews/infosys-springboard-python-for-data-science.jpg'),
  ('/certificates/infosys-springboard/basics-of-python.pdf', '/certificates/previews/infosys-springboard-basics-of-python.jpg'),
  ('/certificates/infosys-springboard/programming-concepts-in-python.pdf', '/certificates/previews/infosys-springboard-programming-concepts-in-python.jpg'),
  ('/certificates/infosys-springboard/linear-algebra-using-python.pdf', '/certificates/previews/infosys-springboard-linear-algebra-using-python.jpg'),
  ('/certificates/infosys-springboard/oop-in-python-3.pdf', '/certificates/previews/infosys-springboard-oop-in-python-3.jpg'),
  ('/certificates/infosys-springboard/fast-numerical-computing-numpy.pdf', '/certificates/previews/infosys-springboard-fast-numerical-computing-numpy.jpg'),
  ('/certificates/infosys-springboard/introduction-to-ai.pdf', '/certificates/previews/infosys-springboard-introduction-to-ai.jpg'),
  ('/certificates/infosys-springboard/introduction-to-machine-learning.pdf', '/certificates/previews/infosys-springboard-introduction-to-machine-learning.jpg'),
  ('/certificates/infosys-springboard/machine-learning-beginner.pdf', '/certificates/previews/infosys-springboard-machine-learning-beginner.jpg'),
  ('/certificates/infosys-springboard/introduction-to-nlp.pdf', '/certificates/previews/infosys-springboard-introduction-to-nlp.jpg'),
  ('/certificates/infosys-springboard/excel-with-python-spreadsheets.png', '/certificates/previews/infosys-springboard-excel-with-python-spreadsheets.jpg'),
  ('/certificates/infosys-springboard/excel-with-python-visualizations.png', '/certificates/previews/infosys-springboard-excel-with-python-visualizations.jpg'),
  ('/certificates/infosys-springboard/blender-beginners.png', '/certificates/previews/infosys-springboard-blender-beginners.jpg'),
  ('/certificates/infosys-springboard/culture-and-communication.png', '/certificates/previews/infosys-springboard-culture-and-communication.jpg'),
  ('/certificates/infosys-springboard/python-foundation-certification.pdf', '/certificates/previews/infosys-springboard-python-foundation-certification.jpg'),
  ('/certificates/infosys-springboard/java-programming-fundamentals.pdf', '/certificates/previews/infosys-springboard-java-programming-fundamentals.jpg'),
  ('/certificates/infosys-springboard/java-foundation-certification.pdf', '/certificates/previews/infosys-springboard-java-foundation-certification.jpg'),
  ('/certificates/infosys-springboard/learn-r-programming.pdf', '/certificates/previews/infosys-springboard-learn-r-programming.jpg'),
  ('/certificates/offer-letters/corizo-offer-letter.png', '/certificates/previews/offer-letters-corizo-offer-letter.jpg'),
  ('/certificates/offer-letters/codealpha-offer-letter.pdf', '/certificates/previews/offer-letters-codealpha-offer-letter.jpg'),
  ('/certificates/offer-letters/internpe-1-offer-letter.png', '/certificates/previews/offer-letters-internpe-1-offer-letter.jpg'),
  ('/certificates/offer-letters/internpe-2-offer-letter.png', '/certificates/previews/offer-letters-internpe-2-offer-letter.jpg'),
  ('/certificates/offer-letters/codomax-offer-letter.pdf', '/certificates/previews/offer-letters-codomax-offer-letter.jpg'),
  ('/certificates/offer-letters/internshala-student-partner-offer-letter.png', '/certificates/previews/offer-letters-internshala-student-partner-offer-letter.jpg')
) AS v(file_path, preview_path)
WHERE c.file_path = v.file_path AND c.preview_path = '';
