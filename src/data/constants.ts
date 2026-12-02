import type { College, SectionTemplate } from '@/types/survey';

/** مقياس التقييم الخماسي (من ممتاز إلى ضعيف) */
export const LIKERT_SCALE = ['ممتاز', 'جيد جدًا', 'جيد', 'مقبول', 'ضعيف'] as const;

/** الحد الافتراضي للتنبيه */
export const DEFAULT_ALERT_THRESHOLD = 3.5;

/** الفصول الدراسية المرجعية للتحليل الزمني */
export const ACADEMIC_TERMS = ['خريف 2025', 'ربيع 2026', 'خريف 2026'] as const;

/** الكليات الرسمية في جامعة شرق بورسعيد الأهلية مع عدد سنوات الدراسة الفعلي لكل كلية */
export const COLLEGES: readonly College[] = [
  {
    id: 'cs',
    name: 'كلية علوم الحاسب وتقنية المعلومات',
    nameEn: 'Faculty of Computer Science & IT',
    shortName: 'الحاسبات',
    shortNameEn: 'CS & IT',
    levelsCount: 4,
    degreeNoteAr: '4 سنوات دراسية',
    degreeNoteEn: '4-Year Program',
  },
  {
    id: 'eng',
    name: 'كلية الهندسة',
    nameEn: 'Faculty of Engineering',
    shortName: 'الهندسة',
    shortNameEn: 'Engineering',
    levelsCount: 5,
    degreeNoteAr: '5 سنوات دراسية',
    degreeNoteEn: '5-Year Program',
  },
  {
    id: 'pha',
    name: 'كلية الصيدلة (Pharm-D)',
    nameEn: 'Faculty of Pharmacy (Pharm-D)',
    shortName: 'الصيدلة',
    shortNameEn: 'Pharmacy',
    levelsCount: 5,
    degreeNoteAr: '5 سنوات + سنة امتياز',
    degreeNoteEn: '5-Year + Internship',
  },
  {
    id: 'med',
    name: 'كلية الطب البشري',
    nameEn: 'Faculty of Medicine (MBBCh)',
    shortName: 'الطب',
    shortNameEn: 'Medicine',
    levelsCount: 5,
    degreeNoteAr: '5 سنوات أكاديمية + سنتا امتياز',
    degreeNoteEn: '5-Year + 2Y Internship',
  },
  {
    id: 'bus',
    name: 'كلية علوم الأعمال (إدارة الأعمال)',
    nameEn: 'Faculty of Business Sciences',
    shortName: 'إدارة الأعمال',
    shortNameEn: 'Business',
    levelsCount: 4,
    degreeNoteAr: '4 سنوات دراسية',
    degreeNoteEn: '4-Year Program',
  },
];

export const LEVELS: readonly string[] = [
  'المستوى الأول',
  'المستوى الثاني',
  'المستوى الثالث',
  'المستوى الرابع',
  'المستوى الخامس',
];

export const MAX_LEVELS_COUNT = 5;

export const SECTIONS_TEMPLATE: readonly SectionTemplate[] = [
  {
    id: 'course',
    name: 'محتوى المادة',
    questions: [
      'وضوح أهداف المادة ومخرجات التعلم',
      'ارتباط محتوى المادة بسوق العمل',
      'تنظيم موضوعات المادة وتسلسلها',
    ],
  },
  {
    id: 'book',
    name: 'الكتاب الدراسي',
    questions: [
      'وضوح الكتاب وسهولة فهمه',
      'حداثة المراجع والأمثلة',
      'توافر الكتاب والمراجع للطلاب',
    ],
  },
  {
    id: 'teach',
    name: 'أداء المحاضر',
    questions: [
      'الالتزام بمواعيد المحاضرات',
      'وضوح الشرح وجودته',
      'التفاعل مع الطلاب والرد على الأسئلة',
      'استخدام وسائل تعليمية مناسبة',
    ],
  },
  {
    id: 'lab',
    name: 'المعامل والتطبيق العملي',
    questions: [
      'جاهزية المعمل والأجهزة',
      'ارتباط التطبيق العملي بالمحاضرات',
      'دعم المعيدين أثناء السكشن',
      'كفاية عدد ساعات التطبيق',
    ],
  },
  {
    id: 'exam',
    name: 'التقييم والامتحانات',
    questions: [
      'وضوح معايير التقييم',
      'تناسب الامتحان مع ما تم تدريسه',
      'سرعة إعلان النتائج والتغذية الراجعة',
    ],
  },
];
