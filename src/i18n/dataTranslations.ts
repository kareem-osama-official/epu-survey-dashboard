import type { Language } from '@/types/survey';

/** ترجمات أسماء المقررات الدراسية لجميع الكليات الخمس (6 مقررات لكل مستوى) */
const COURSE_TRANSLATIONS: Record<string, string> = {
  // CS & IT (4 years × 6 courses)
  'مقدمة في البرمجة': 'Introduction to Programming',
  'الرياضيات المتقطعة': 'Discrete Mathematics',
  'مقدمة نظم الحاسب': 'Intro to Computer Systems',
  'التفاضل والتكامل': 'Calculus & Analytical Geometry',
  'أساسيات التصميم المنطقي': 'Digital Logic Design',
  'الاحتمالات والإحصاء لعلوم الحاسب': 'Probability & Statistics for CS',
  'هياكل البيانات': 'Data Structures',
  'قواعد البيانات': 'Database Systems',
  'البرمجة الكائنية': 'Object-Oriented Programming',
  'التحليل العددي': 'Numerical Analysis',
  'معمارية الحاسب': 'Computer Architecture',
  'تطوير تطبيقات الويب': 'Web Application Development',
  'تحليل وتصميم النظم': 'Systems Analysis & Design',
  'نظم التشغيل': 'Operating Systems',
  'شبكات الحاسب': 'Computer Networks',
  'الذكاء الاصطناعي': 'Artificial Intelligence',
  'تحليل وتصميم الخوارزميات': 'Design & Analysis of Algorithms',
  'تعلّم الآلة': 'Machine Learning',
  'هندسة البرمجيات': 'Software Engineering',
  'أمن المعلومات': 'Information Security',
  'علوم البيانات في نظم المعلومات': 'Data Science in Information Systems',
  'المعلوماتية الطبية الحيوية': 'Biomedical Informatics',
  'الحوسبة السحابية والنظم الموزعة': 'Cloud Computing & Distributed Systems',
  'مشروع التخرج في علوم الحاسب': 'Computer Science Capstone Project',

  // Engineering (5 years × 6 courses)
  'الرياضيات الهندسية': 'Engineering Mathematics',
  'الفيزياء الهندسية': 'Engineering Physics',
  'الرسم الهندسي والـ CAD': 'Engineering Drawing & CAD',
  'الميكانيكا الهندسية': 'Engineering Mechanics',
  'الكيمياء الهندسية': 'Engineering Chemistry',
  'تكنولوجيا الإنتاج والورش الهندسية': 'Manufacturing Technology & Workshops',
  'ميكانيكا المواد': 'Mechanics of Materials',
  'الدوائر الكهربية': 'Electric Circuits',
  'الديناميكا الحرارية': 'Thermodynamics',
  'البرمجة الهندسية': 'Engineering Programming',
  'الإلكترونيات التناظرية والرقمية': 'Analog & Digital Electronics',
  'المجالات الكهرومغناطيسية': 'Electromagnetic Fields',
  'نظم التحكم الآلي': 'Automatic Control Systems',
  'هندسة التشييد والبنية التحتية': 'Construction & Infrastructure Engineering',
  'أساسيات الميكاترونيات': 'Fundamentals of Mechatronics',
  'الذكاء الاصطناعي الهندسي': 'Engineering AI Applications',
  'آلات القوى الكهربية': 'Electrical Power Machines',
  'تصميم العناصر الميكانيكية': 'Machine Elements Design',
  'الروبوتات والأتمتة': 'Robotics & Automation',
  'الأنظمة المدمجة': 'Embedded Systems',
  'ميكانيكا الموائع والهيدروليك': 'Fluid Mechanics & Hydraulics',
  'إدارة المشروعات الهندسية': 'Engineering Project Management',
  'نظم القوى الكهربية ونقل الطاقة': 'Power Systems & Transmission',
  'تعلّم الآلة في التطبيقات الهندسية': 'Applied Machine Learning in Engineering',
  'التصميم الهندسي المتكامل': 'Integrated Engineering Design',
  'أنظمة الطاقة الذكية والمتجددة': 'Smart & Renewable Energy Systems',
  'الجودة والسلامة الصناعية': 'Industrial Quality & Safety',
  'الشبكات الذكية والحماية الكهربية': 'Smart Grids & Power Protection',
  'أخلاقيات وتشريعات الهندسة': 'Engineering Ethics & Contracts',
  'مشروع التخرج الهندسي': 'Engineering Capstone Project',

  // Pharmacy Pharm-D (5 years × 6 courses)
  'علم التشريح والأنسجة': 'Anatomy & Histology',
  'الكيمياء العامة وغير العضوية': 'General & Inorganic Chemistry',
  'الأحياء الدقيقة الصيدلية': 'Pharmaceutical Microbiology',
  'مصطلحات ومبادئ الصيدلة': 'Pharmacy Orientation & Terminology',
  'الكيمياء العضوية الصيدلية': 'Pharmaceutical Organic Chemistry',
  'النبات الطبي والبيولوجيا الخلوية': 'Medicinal Botany & Cell Biology',
  'الكيمياء الصيدلية': 'Pharmaceutical Chemistry',
  'علم وظائف الأعضاء': 'Human Physiology',
  'الكيمياء الحيوية': 'Biochemistry',
  'علم العقاقير': 'Pharmacognosy',
  'الصيدلة الفيزيائية': 'Physical Pharmacy',
  'التحليل الصيدلي والآلي': 'Pharmaceutical & Instrumental Analysis',
  'علم الأدوية الأساسي': 'Basic Pharmacology',
  'الصيدلانيات والتكنولوجيا الصيدلية': 'Pharmaceutics & Drug Technology',
  'الكيمياء التحليلية الدوائية': 'Pharmaceutical Analytical Chemistry',
  'علم الأمراض': 'Pathophysiology',
  'التشخيص المعملي والسموم الإكلينيكية': 'Clinical Diagnostics & Toxicology',
  'صيدلة المستشفيات والمعلومات الدوائية': 'Hospital Pharmacy & Drug Information',
  'العلاج الدوائي التطبيقي': 'Applied Pharmacotherapy',
  'الحركية الدوائية الإكلينيكية': 'Clinical Pharmacokinetics',
  'الرقابة الدوائية وضمان الجودة': 'Pharmaceutical Quality Control',
  'التقنية الحيوية الصيدلية': 'Pharmaceutical Biotechnology',
  'التغذية الإكلينيكية وصيدلة الأورام': 'Clinical Nutrition & Oncology Pharmacy',
  'التفاعلات الدوائية والطب المسند بالدليل': 'Drug Interactions & Evidence-Based Medicine',
  'الصيدلة الإكلينيكية المتقدمة': 'Advanced Clinical Pharmacy',
  'اليقظة الدوائية واقتصاديات الدواء': 'Pharmacovigilance & Pharmacoeconomics',
  'التشريع وأخلاقيات المهنة': 'Pharmacy Law & Ethics',
  'الرعاية الصيدلية للأمراض المزمنة': 'Pharmaceutical Care in Chronic Diseases',
  'التصميم الدوائي واكتشاف الأدوية': 'Drug Design & Discovery',
  'مشروع التخرج الصيدلي': 'Pharm-D Graduation Project',

  // Medicine MBBCh (5 academic years × 6 courses)
  'البيولوجيا الجزيئية والخلوية': 'Molecular & Cell Biology',
  'علم الأنسجة والأجنة': 'Histology & Embryology',
  'التشريح الآدمي الأساسي': 'Foundational Human Anatomy',
  'الكيمياء الحيوية الطبية': 'Medical Biochemistry',
  'الفسيولوجيا الطبية العامة': 'General Medical Physiology',
  'الإحصاء الحيوي وأساسيات البحث الطبي': 'Biostatistics & Medical Research Basics',
  'علم وظائف الأعضاء الإكلينيكي': 'Clinical Physiology',
  'الميكروبيولوجيا والمناعة': 'Microbiology & Immunology',
  'علم الأمراض العام': 'General Pathology',
  'علم الأدوية الطبي': 'Medical Pharmacology',
  'التشريح الإقليمي والعصبي': 'Regional & Neuroanatomy',
  'الوراثة الطبية والبيولوجيا السريرية': 'Medical Genetics & Clinical Biology',
  'علم الطفيليات الطبية': 'Medical Parasitology',
  'الطب الشرعي والسموم': 'Forensic Medicine & Toxicology',
  'طب المجتمع والصحة العامة': 'Community Medicine & Public Health',
  'أساسيات الفحص الإكلينيكي': 'Clinical Skills & Diagnostics',
  'الباثولوجيا الإكلينيكية والدم': 'Clinical Pathology & Hematology',
  'الأشعة التشخيصية والتصوير الطبي': 'Diagnostic Radiology & Medical Imaging',
  'الباطنة العامة': 'Internal Medicine',
  'الجراحة العامة': 'General Surgery',
  'طب العيون والأنف والأذن': 'Ophthalmology & ENT',
  'الأمراض الجلدية والعصبية': 'Dermatology & Neurology',
  'طب القلب والأوعية الدموية': 'Cardiology & Vascular Medicine',
  'جراحة العظام والمسالك البولية': 'Orthopedics & Urology',
  'طب الأطفال': 'Pediatrics',
  'النساء والتوليد': 'Obstetrics & Gynecology',
  'طب الطوارئ والعناية المركزة': 'Emergency & Critical Care Medicine',
  'أخلاقيات الممارسة الطبية': 'Medical Ethics & Professionalism',
  'الطب النفسي وطب الأسرة': 'Psychiatry & Family Medicine',
  'التخدير والعلاج التلطيفي': 'Anesthesiology & Palliative Care',

  // Business Sciences (4 years × 6 courses)
  'مبادئ المحاسبة المالية': 'Principles of Financial Accounting',
  'مبادئ الاقتصاد الجزئي': 'Principles of Microeconomics',
  'مبادئ الإدارة الحديثة': 'Principles of Management',
  'الإحصاء التطبيقي للأعمال': 'Applied Business Statistics',
  'الرياضيات المالية والتجارية': 'Business & Financial Mathematics',
  'سلوك المستهلك والاتصال التسويقي': 'Consumer Behavior & Marketing Comm.',
  'التطبيقات البرمجية في المحاسبة': 'Accounting Software Applications',
  'التسويق الرقمي': 'Digital Marketing',
  'الاقتصاد الكلي': 'Macroeconomics',
  'القانون التجاري': 'Commercial Law',
  'المحاسبة المتوسطة ومحاسبة التكاليف': 'Intermediate & Cost Accounting',
  'إدارة المنصات والمحتوى الرقمي': 'Digital Platforms & Content Management',
  'الإدارة المالية والاستثمار': 'Financial Management & Investment',
  'بحوث العمليات واتخاذ القرار': 'Operations Research & Decision Making',
  'نظم المعلومات الإدارية': 'Management Information Systems',
  'الإدارة الإلكترونية': 'E-Management Systems',
  'نظم المعلومات المحاسبية والمحاسبة الحكومية': 'Accounting Information & Gov. Systems',
  'التخطيط والتحليل المالي': 'Financial Planning & Analysis',
  'تحليل بيانات الأعمال': 'Business Data Analytics',
  'إدارة الموارد البشرية': 'Human Resource Management',
  'التجارة الإلكترونية': 'E-Commerce',
  'الإدارة الاستراتيجية وريادة الأعمال': 'Strategic Management & Entrepreneurship',
  'المراجعة وتدقيق النظم المحاسبية': 'Auditing & Accounting Systems Review',
  'مشروع التخرج في علوم الأعمال': 'Business Sciences Capstone Project',

  // Sample template courses
  'تطوير تطبيقات الويب المتقدمة': 'Advanced Web Development',
  'نظم قواعد البيانات الموزعة': 'Distributed Database Systems',
};

const INSTRUCTOR_TRANSLATIONS: Record<string, string> = {
  'أ.م.د. شيرين الخولي': 'Assoc. Prof. Sherine El-Khouly',
  'أ.م.د. محمد ياسر حمدي': 'Assoc. Prof. Mohamed Yasser Hamdy',
  'د. أسماء راضي': 'Dr. Asmaa Rady',
  'د. محمد السقا': 'Dr. Mohamed El-Sakka',
  'د. أحمد مصطفى': 'Dr. Ahmed Mostafa',
  'د. منى عبد الله': 'Dr. Mona Abdallah',
  'د. خالد إبراهيم': 'Dr. Khaled Ibrahim',
  'د. هالة السيد': 'Dr. Hala El-Sayed',
  'د. طارق فؤاد': 'Dr. Tarek Fouad',
  'د. سارة نبيل': 'Dr. Sara Nabil',
  'د. محمود عزت': 'Dr. Mahmoud Ezzat',
  'د. ريم حسن': 'Dr. Reem Hassan',
  'د. شريف المنياوي': 'Dr. Sherif El-Meniawy',
  'د. ناهد قاسم': 'Dr. Nahed Kassem',
  'هيئة التدريس': 'Faculty Member',
};

const SECTION_TRANSLATIONS: Record<string, string> = {
  course: 'Course Content',
  book: 'Textbook & References',
  teach: 'Instructor Performance',
  lab: 'Labs & Practical Sessions',
  exam: 'Assessment & Exams',
  general: 'General Evaluation',
};

const SECTION_SHORT_TRANSLATIONS: Record<string, { ar: string; en: string }> = {
  course: { ar: 'محتوى المادة', en: 'Content' },
  book: { ar: 'الكتاب الدراسي', en: 'Textbook' },
  teach: { ar: 'أداء المحاضر', en: 'Instructor' },
  lab: { ar: 'المعامل والتطبيق', en: 'Labs' },
  exam: { ar: 'التقييم والامتحانات', en: 'Exams' },
  general: { ar: 'التقييم العام', en: 'General' },
};

const QUESTION_TRANSLATIONS: Record<string, string> = {
  'وضوح أهداف المادة ومخرجات التعلم': 'Clarity of course objectives & learning outcomes',
  'ارتباط محتوى المادة بسوق العمل': 'Alignment of course content with labor market',
  'تنظيم موضوعات المادة وتسلسلها': 'Organization and logical sequence of topics',
  'وضوح الكتاب وسهولة فهمه': 'Clarity and readability of the textbook',
  'حداثة المراجع والأمثلة': 'Currency of references and practical examples',
  'توافر الكتاب والمراجع للطلاب': 'Availability of textbooks and study materials',
  'الالتزام بمواعيد المحاضرات': 'Punctuality and adherence to lecture schedules',
  'وضوح الشرح وجودته': 'Clarity and quality of instruction',
  'التفاعل مع الطلاب والرد على الأسئلة': 'Interaction with students and answering questions',
  'استخدام وسائل تعليمية مناسبة': 'Effective use of teaching aids and tools',
  'جاهزية المعمل والأجهزة': 'Readiness of laboratory facilities and equipment',
  'ارتباط التطبيق العملي بالمحاضرات': 'Alignment between lab sessions and lectures',
  'دعم المعيدين أثناء السكشن': 'Teaching assistants support during lab sections',
  'كفاية عدد ساعات التطبيق': 'Sufficiency of practical lab hours',
  'وضوح معايير التقييم': 'Clarity of grading and assessment criteria',
  'تناسب الامتحان مع ما تم تدريسه': 'Alignment of exams with taught material',
  'سرعة إعلان النتائج والتغذية الراجعة': 'Timeliness of grade release and feedback',
};

const COMMENT_TRANSLATIONS: Record<string, string> = {
  'الشرح كان واضح جدًا والدكتور بيجاوب على أي سؤال.':
    'The explanation was very clear and the instructor answered every question.',
  'المادة مفيدة وبتفيدنا في سوق العمل، والأمثلة العملية ممتازة.':
    'Very useful course for the job market, with excellent practical examples.',
  'الكتاب منظم وسهل المذاكرة منه.':
    'The textbook is well-organized and easy to study from.',
  'الامتحان جه من اللي اتشرح بالظبط والنتيجة نزلت بسرعة.':
    'The exam matched what was taught and results were released quickly.',
  'محاضرات منظمة والتزام تام بالمواعيد.':
    'Well-structured lectures with strict adherence to schedule.',
  'أفضل مادة هذا الترم، أتمنى زيادة التطبيق العملي.':
    'Best course this semester; I hope practical sessions increase.',
  'الكتاب قديم ومحتاج تحديث، ومش متاح بسهولة.':
    'The textbook is outdated, needs revision, and is hard to obtain.',
  'سرعة الشرح عالية وصعب نلحق، محتاجين أمثلة أكتر.':
    'The lecture pace is too fast to follow; we need more worked examples.',
  'الامتحان كان فيه أسئلة من خارج المنهج.':
    'The exam included questions outside the covered syllabus.',
  'محتاجين تغذية راجعة أسرع على الواجبات والنتايج.':
    'We need faster feedback on assignments and exam results.',
  'المحاضرات بتتأجل كتير ومواعيدها مش ثابتة.':
    'Lectures are frequently rescheduled and timings are inconsistent.',
  'المادة نظرية زيادة وناقصها تطبيق عملي داخل المعمل.':
    'The course is overly theoretical and lacks hands-on lab practice.',
  'المادة كويسة بشكل عام لكن محتاجة تنظيم أفضل.':
    'Good course overall, though better organization would help.',
  'أتمنى زيادة عدد السكاشن العملية في المعمل.':
    'Would appreciate increasing the number of practical lab sections.',
  'الشرح جيد، ويفضل إتاحة المحاضرات مسجلة.':
    'Good instruction; providing recorded lectures would be helpful.',
  'مناسبة، لكن الامتحان كان أصعب من التدريب.':
    'Reasonable overall, though the exam was harder than class exercises.',
};

const TERM_TRANSLATIONS: Record<string, string> = {
  'خريف 2025': 'Fall 2025',
  'ربيع 2026': 'Spring 2026',
  'خريف 2026': 'Fall 2026',
};

const TOPIC_TRANSLATIONS: Record<string, { ar: string; en: string }> = {
  teach: { ar: 'أداء المحاضر والشرح', en: 'Instruction & Delivery' },
  exam: { ar: 'الامتحانات والتغذية الراجعة', en: 'Exams & Feedback' },
  book: { ar: 'الكتاب الدراسي والمراجع', en: 'Textbooks & Resources' },
  lab: { ar: 'المعامل والتطبيق العملي', en: 'Labs & Practical Work' },
  course: { ar: 'محتوى المادة وسوق العمل', en: 'Curriculum & Market Fit' },
  schedule: { ar: 'الجدول والمواعيد والتنظيم', en: 'Schedule & Organization' },
};

export function tCourseName(name: string, lang: Language): string {
  if (lang === 'ar') return name;
  return COURSE_TRANSLATIONS[name] ?? name;
}

export function tInstructorName(name: string, lang: Language): string {
  if (lang === 'ar') return name;
  return INSTRUCTOR_TRANSLATIONS[name] ?? name;
}

export function tSectionName(sectionId: string, fallbackAr: string, lang: Language): string {
  if (lang === 'ar') return fallbackAr;
  return SECTION_TRANSLATIONS[sectionId] ?? fallbackAr;
}

export function tSectionShortName(sectionId: string, fallbackAr: string, lang: Language): string {
  const hit = SECTION_SHORT_TRANSLATIONS[sectionId];
  if (hit) return hit[lang];
  return fallbackAr;
}

export function tQuestionText(text: string, lang: Language): string {
  if (lang === 'ar') return text;
  return QUESTION_TRANSLATIONS[text] ?? text;
}

export function tCommentText(text: string, lang: Language): string {
  if (lang === 'ar') return text;
  return COMMENT_TRANSLATIONS[text] ?? text;
}

export function tTermName(term: string, lang: Language): string {
  if (lang === 'ar') return term;
  return TERM_TRANSLATIONS[term] ?? term;
}

export function tTopicLabel(topicId: string, fallbackAr: string, lang: Language): string {
  const hit = TOPIC_TRANSLATIONS[topicId];
  if (hit) return hit[lang];
  return fallbackAr;
}
