import type {
  Comment,
  Question,
  Section,
  SentimentTone,
  Subject,
  TermScore,
} from '@/types/survey';
import { ACADEMIC_TERMS, COLLEGES, SECTIONS_TEMPLATE } from './constants';

// بيانات تجريبية مولّدة بشكل ثابت (seeded) مطابقة لهيكلة الكليات الخمس بجامعة شرق بورسعيد الأهلية (6 مقررات لكل مستوى)

const COURSE_NAMES_BY_COLLEGE: Record<string, string[][]> = {
  // كلية علوم الحاسب وتقنية المعلومات (4 سنوات × 6 مقررات = 24 مقررًا) - برامج epnu.edu.eg
  cs: [
    [
      'مقدمة في البرمجة',
      'الرياضيات المتقطعة',
      'مقدمة نظم الحاسب',
      'التفاضل والتكامل',
      'أساسيات التصميم المنطقي',
      'الاحتمالات والإحصاء لعلوم الحاسب',
    ],
    [
      'هياكل البيانات',
      'قواعد البيانات',
      'البرمجة الكائنية',
      'التحليل العددي',
      'معمارية الحاسب',
      'تطوير تطبيقات الويب',
    ],
    [
      'تحليل وتصميم النظم',
      'نظم التشغيل',
      'شبكات الحاسب',
      'الذكاء الاصطناعي',
      'تحليل وتصميم الخوارزميات',
      'تعلّم الآلة',
    ],
    [
      'هندسة البرمجيات',
      'أمن المعلومات',
      'علوم البيانات في نظم المعلومات',
      'المعلوماتية الطبية الحيوية',
      'الحوسبة السحابية والنظم الموزعة',
      'مشروع التخرج في علوم الحاسب',
    ],
  ],
  // كلية الهندسة (5 سنوات × 6 مقررات = 30 مقررًا) - تشمل الميكاترونيات والذكاء الاصطناعي والقوى الكهربية والتشييد
  eng: [
    [
      'الرياضيات الهندسية',
      'الفيزياء الهندسية',
      'الرسم الهندسي والـ CAD',
      'الميكانيكا الهندسية',
      'الكيمياء الهندسية',
      'تكنولوجيا الإنتاج والورش الهندسية',
    ],
    [
      'ميكانيكا المواد',
      'الدوائر الكهربية',
      'الديناميكا الحرارية',
      'البرمجة الهندسية',
      'الإلكترونيات التناظرية والرقمية',
      'المجالات الكهرومغناطيسية',
    ],
    [
      'نظم التحكم الآلي',
      'هندسة التشييد والبنية التحتية',
      'أساسيات الميكاترونيات',
      'الذكاء الاصطناعي الهندسي',
      'آلات القوى الكهربية',
      'تصميم العناصر الميكانيكية',
    ],
    [
      'الروبوتات والأتمتة',
      'الأنظمة المدمجة',
      'ميكانيكا الموائع والهيدروليك',
      'إدارة المشروعات الهندسية',
      'نظم القوى الكهربية ونقل الطاقة',
      'تعلّم الآلة في التطبيقات الهندسية',
    ],
    [
      'التصميم الهندسي المتكامل',
      'أنظمة الطاقة الذكية والمتجددة',
      'الجودة والسلامة الصناعية',
      'الشبكات الذكية والحماية الكهربية',
      'أخلاقيات وتشريعات الهندسة',
      'مشروع التخرج الهندسي',
    ],
  ],
  // كلية الصيدلة Pharm-D (5 سنوات × 6 مقررات = 30 مقررًا)
  pha: [
    [
      'علم التشريح والأنسجة',
      'الكيمياء العامة وغير العضوية',
      'الأحياء الدقيقة الصيدلية',
      'مصطلحات ومبادئ الصيدلة',
      'الكيمياء العضوية الصيدلية',
      'النبات الطبي والبيولوجيا الخلوية',
    ],
    [
      'الكيمياء الصيدلية',
      'علم وظائف الأعضاء',
      'الكيمياء الحيوية',
      'علم العقاقير',
      'الصيدلة الفيزيائية',
      'التحليل الصيدلي والآلي',
    ],
    [
      'علم الأدوية الأساسي',
      'الصيدلانيات والتكنولوجيا الصيدلية',
      'الكيمياء التحليلية الدوائية',
      'علم الأمراض',
      'التشخيص المعملي والسموم الإكلينيكية',
      'صيدلة المستشفيات والمعلومات الدوائية',
    ],
    [
      'العلاج الدوائي التطبيقي',
      'الحركية الدوائية الإكلينيكية',
      'الرقابة الدوائية وضمان الجودة',
      'التقنية الحيوية الصيدلية',
      'التغذية الإكلينيكية وصيدلة الأورام',
      'التفاعلات الدوائية والطب المسند بالدليل',
    ],
    [
      'الصيدلة الإكلينيكية المتقدمة',
      'اليقظة الدوائية واقتصاديات الدواء',
      'التشريع وأخلاقيات المهنة',
      'الرعاية الصيدلية للأمراض المزمنة',
      'التصميم الدوائي واكتشاف الأدوية',
      'مشروع التخرج الصيدلي',
    ],
  ],
  // كلية الطب البشري MBBCh (5 سنوات أكاديمية × 6 مقررات = 30 مقررًا + سنتا امتياز)
  med: [
    [
      'البيولوجيا الجزيئية والخلوية',
      'علم الأنسجة والأجنة',
      'التشريح الآدمي الأساسي',
      'الكيمياء الحيوية الطبية',
      'الفسيولوجيا الطبية العامة',
      'الإحصاء الحيوي وأساسيات البحث الطبي',
    ],
    [
      'علم وظائف الأعضاء الإكلينيكي',
      'الميكروبيولوجيا والمناعة',
      'علم الأمراض العام',
      'علم الأدوية الطبي',
      'التشريح الإقليمي والعصبي',
      'الوراثة الطبية والبيولوجيا السريرية',
    ],
    [
      'علم الطفيليات الطبية',
      'الطب الشرعي والسموم',
      'طب المجتمع والصحة العامة',
      'أساسيات الفحص الإكلينيكي',
      'الباثولوجيا الإكلينيكية والدم',
      'الأشعة التشخيصية والتصوير الطبي',
    ],
    [
      'الباطنة العامة',
      'الجراحة العامة',
      'طب العيون والأنف والأذن',
      'الأمراض الجلدية والعصبية',
      'طب القلب والأوعية الدموية',
      'جراحة العظام والمسالك البولية',
    ],
    [
      'طب الأطفال',
      'النساء والتوليد',
      'طب الطوارئ والعناية المركزة',
      'أخلاقيات الممارسة الطبية',
      'الطب النفسي وطب الأسرة',
      'التخدير والعلاج التلطيفي',
    ],
  ],
  // كلية علوم الأعمال - إدارة الأعمال (4 سنوات × 6 مقررات = 24 مقررًا)
  bus: [
    [
      'مبادئ المحاسبة المالية',
      'مبادئ الاقتصاد الجزئي',
      'مبادئ الإدارة الحديثة',
      'الإحصاء التطبيقي للأعمال',
      'الرياضيات المالية والتجارية',
      'سلوك المستهلك والاتصال التسويقي',
    ],
    [
      'التطبيقات البرمجية في المحاسبة',
      'التسويق الرقمي',
      'الاقتصاد الكلي',
      'القانون التجاري',
      'المحاسبة المتوسطة ومحاسبة التكاليف',
      'إدارة المنصات والمحتوى الرقمي',
    ],
    [
      'الإدارة المالية والاستثمار',
      'بحوث العمليات واتخاذ القرار',
      'نظم المعلومات الإدارية',
      'الإدارة الإلكترونية',
      'نظم المعلومات المحاسبية والمحاسبة الحكومية',
      'التخطيط والتحليل المالي',
    ],
    [
      'تحليل بيانات الأعمال',
      'إدارة الموارد البشرية',
      'التجارة الإلكترونية',
      'الإدارة الاستراتيجية وريادة الأعمال',
      'المراجعة وتدقيق النظم المحاسبية',
      'مشروع التخرج في علوم الأعمال',
    ],
  ],
};

const INSTRUCTORS_BY_COLLEGE: Record<string, string[]> = {
  // أسماء مديري البرامج الحقيقية المعلنة على epnu.edu.eg تُوضع أولاً في كلياتها مع أسماء تجريبية استرشادية لباقي المقررات
  med: ['أ.م.د. شيرين الخولي', 'د. أحمد مصطفى', 'د. منى عبد الله', 'د. محمود عزت', 'د. ريم حسن', 'د. طارق فؤاد'],
  pha: ['أ.م.د. محمد ياسر حمدي', 'د. هالة السيد', 'د. سارة نبيل', 'د. طارق فؤاد', 'د. ناهد قاسم', 'د. ريم حسن'],
  eng: ['د. أسماء راضي', 'د. محمد السقا', 'د. خالد إبراهيم', 'د. شريف المنياوي', 'د. طارق فؤاد', 'د. أحمد مصطفى'],
  cs: ['د. أحمد مصطفى', 'د. منى عبد الله', 'د. سارة نبيل', 'د. خالد إبراهيم', 'د. شريف المنياوي', 'د. أسماء راضي'],
  bus: ['د. طارق فؤاد', 'د. هالة السيد', 'د. ناهد قاسم', 'د. محمود عزت', 'د. ريم حسن', 'د. منى عبد الله'],
};

const POSITIVE_COMMENTS = [
  'الشرح كان واضح جدًا والدكتور بيجاوب على أي سؤال.',
  'المادة مفيدة وبتفيدنا في سوق العمل، والأمثلة العملية ممتازة.',
  'الكتاب منظم وسهل المذاكرة منه.',
  'الامتحان جه من اللي اتشرح بالظبط والنتيجة نزلت بسرعة.',
  'محاضرات منظمة والتزام تام بالمواعيد.',
  'أفضل مادة هذا الترم، أتمنى زيادة التطبيق العملي.',
];

const NEGATIVE_COMMENTS = [
  'الكتاب قديم ومحتاج تحديث، ومش متاح بسهولة.',
  'سرعة الشرح عالية وصعب نلحق، محتاجين أمثلة أكتر.',
  'الامتحان كان فيه أسئلة من خارج المنهج.',
  'محتاجين تغذية راجعة أسرع على الواجبات والنتايج.',
  'المحاضرات بتتأجل كتير ومواعيدها مش ثابتة.',
  'المادة نظرية زيادة وناقصها تطبيق عملي داخل المعمل.',
];

const NEUTRAL_COMMENTS = [
  'المادة كويسة بشكل عام لكن محتاجة تنظيم أفضل.',
  'أتمنى زيادة عدد السكاشن العملية في المعمل.',
  'الشرح جيد، ويفضل إتاحة المحاضرات مسجلة.',
  'مناسبة، لكن الامتحان كان أصعب من التدريب.',
];

const BASE_SCORES: Record<string, number[][]> = {
  cs: [
    [4.2, 3.9, 4.4, 3.3, 4.0, 3.8],
    [4.5, 4.1, 3.8, 3.4, 4.0, 4.3],
    [4.3, 3.2, 4.0, 4.6, 3.9, 4.4],
    [4.4, 3.7, 4.2, 4.7, 4.1, 4.6],
  ],
  eng: [
    [3.3, 3.9, 4.1, 3.8, 3.6, 4.0],
    [4.0, 4.2, 3.7, 4.4, 3.9, 3.4],
    [3.4, 4.1, 3.9, 4.0, 4.2, 3.8],
    [4.3, 3.8, 4.5, 4.2, 4.0, 4.1],
    [4.4, 4.1, 3.9, 4.2, 4.0, 4.7],
  ],
  pha: [
    [4.1, 4.3, 3.7, 4.0, 3.8, 4.2],
    [3.4, 4.2, 3.9, 4.1, 3.8, 4.0],
    [4.4, 3.8, 4.0, 3.3, 4.1, 4.2],
    [4.2, 4.0, 3.9, 4.3, 4.1, 4.4],
    [4.3, 4.1, 4.4, 4.2, 3.9, 4.6],
  ],
  med: [
    [4.1, 4.0, 3.8, 4.2, 4.1, 3.7],
    [4.3, 3.4, 4.1, 3.9, 4.0, 4.2],
    [4.0, 4.2, 4.4, 3.7, 4.1, 3.9],
    [4.2, 3.9, 3.3, 4.1, 4.4, 4.0],
    [4.5, 4.3, 4.2, 4.6, 4.1, 4.3],
  ],
  bus: [
    [4.0, 4.3, 3.8, 4.1, 3.7, 4.2],
    [3.3, 4.2, 4.0, 3.7, 3.9, 4.1],
    [4.1, 3.4, 3.9, 4.3, 4.0, 4.2],
    [4.0, 4.4, 4.2, 3.8, 4.1, 4.5],
  ],
};

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distributeCounts(totalRespondents: number, targetMean: number, spread = 0.85): number[] {
  const weights = [5, 4, 3, 2, 1].map((score) =>
    Math.exp(-((score - targetMean) ** 2) / (2 * spread ** 2))
  );
  const weightSum = weights.reduce((acc, w) => acc + w, 0);
  const counts = weights.map((w) => Math.floor((w / weightSum) * totalRespondents));

  let remainder = totalRespondents - counts.reduce((acc, c) => acc + c, 0);
  let idx = 0;
  while (remainder > 0) {
    const bucket = idx % 5 === 4 ? 0 : idx % 5;
    counts[bucket] = (counts[bucket] ?? 0) + 1;
    remainder--;
    idx++;
  }
  return counts;
}

function calculateCountsMean(counts: number[]): number {
  const total = counts.reduce((acc, c) => acc + c, 0);
  if (total === 0) return 0;
  return counts.reduce((acc, count, index) => acc + count * (5 - index), 0) / total;
}

function buildComments(mean: number, rand: () => number): Comment[] {
  let tones: SentimentTone[];
  if (mean >= 4.1) {
    tones = ['pos', 'pos', 'mid', 'pos', 'neg'];
  } else if (mean < 3.6) {
    tones = ['neg', 'neg', 'mid', 'neg', 'pos'];
  } else {
    tones = ['mid', 'pos', 'neg', 'mid', 'pos'];
  }

  return tones.map((tone, idx) => {
    const pool =
      tone === 'pos' ? POSITIVE_COMMENTS : tone === 'neg' ? NEGATIVE_COMMENTS : NEUTRAL_COMMENTS;
    const text = pool[(Math.floor(rand() * 10) + idx) % pool.length] ?? '';
    return { text, tone };
  });
}

function buildTermHistory(
  currentMean: number,
  currentRespondents: number,
  rand: () => number
): TermScore[] {
  const clamp = (val: number) => Number(Math.min(4.95, Math.max(1.8, val)).toFixed(2));
  const delta1 = (rand() - 0.48) * 0.65;
  const delta2 = (rand() - 0.45) * 0.45;
  const term1Mean = clamp(currentMean - delta1 - delta2 * 0.4);
  const term2Mean = clamp(currentMean - delta2);

  return [
    {
      term: ACADEMIC_TERMS[0],
      mean: term1Mean,
      respondents: Math.max(20, Math.round(currentRespondents * (0.85 + rand() * 0.2))),
    },
    {
      term: ACADEMIC_TERMS[1],
      mean: term2Mean,
      respondents: Math.max(20, Math.round(currentRespondents * (0.9 + rand() * 0.16))),
    },
    {
      term: ACADEMIC_TERMS[2],
      mean: Number(currentMean.toFixed(2)),
      respondents: currentRespondents,
    },
  ];
}

function generateDemoSubjects(): Subject[] {
  const subjects: Subject[] = [];
  let counter = 0;

  COLLEGES.forEach((college) => {
    for (let levelIndex = 0; levelIndex < college.levelsCount; levelIndex++) {
      const courseNames = COURSE_NAMES_BY_COLLEGE[college.id]?.[levelIndex] ?? [];

      courseNames.forEach((courseName, subjectIndex) => {
        counter++;
        const rand = createSeededRng(1000 + counter * 37);
        const baseScore = BASE_SCORES[college.id]?.[levelIndex]?.[subjectIndex] ?? 4.0;
        const enrolled = 90 + Math.floor(rand() * 140);

        const participationRatio =
          counter % 15 === 0 ? 0.24 : 0.52 + rand() * 0.34;
        const respondents = Math.floor(enrolled * participationRatio);
        const spread = counter % 11 === 0 ? 1.55 : 0.85;

        const sectionOffsets = Array.from({ length: 5 }, (_, i) =>
          (rand() - 0.5) * (i === 1 ? 0.7 : i >= 3 ? 0.6 : 0.5)
        );

        const hasLab =
          college.id === 'eng' || college.id === 'pha' || college.id === 'med'
            ? true
            : (counter * 7) % 3 !== 0;
        const hasBook = (counter * 5) % 7 !== 0;

        const activeTemplates = SECTIONS_TEMPLATE.map((template, idx) => ({
          template,
          idx,
        })).filter(({ template }) => {
          if (template.id === 'lab') return hasLab;
          if (template.id === 'book') return hasBook;
          return true;
        });

        const sections: Section[] = activeTemplates.map(({ template, idx }) => {
          const trimLast = Math.floor(rand() * 3) === 0 ? 1 : 0;
          const questionTexts = template.questions.slice(0, template.questions.length - trimLast);
          const offset = sectionOffsets[idx] ?? 0;

          const questions: Question[] = questionTexts.map((questionText) => {
            const targetMean = Math.min(
              4.85,
              Math.max(1.8, baseScore + offset + (rand() - 0.5) * 0.4)
            );
            const counts = distributeCounts(respondents, targetMean, spread);
            return {
              text: questionText,
              counts,
              mean: calculateCountsMean(counts),
            };
          });

          const sectionMean =
            questions.length > 0
              ? questions.reduce((acc, q) => acc + q.mean, 0) / questions.length
              : 0;

          return {
            id: template.id,
            name: template.name,
            questions,
            mean: sectionMean,
          };
        });

        const subjectMean =
          sections.length > 0
            ? sections.reduce((acc, sec) => acc + sec.mean, 0) / sections.length
            : 0;

        const collegeInstructors = INSTRUCTORS_BY_COLLEGE[college.id] ?? ['هيئة التدريس'];
        const instructor =
          collegeInstructors[(levelIndex + subjectIndex) % collegeInstructors.length] ??
          'هيئة التدريس';

        subjects.push({
          id: `s${counter}`,
          name: courseName,
          college: college.id,
          level: levelIndex,
          instructor,
          respondents,
          enrolled,
          mean: subjectMean,
          sections,
          comments: buildComments(subjectMean, rand),
          openCount: 1 + (counter % 2),
          termHistory: buildTermHistory(subjectMean, respondents, rand),
          source: 'demo',
        });
      });
    }
  });

  return subjects;
}

export const DEMO_SUBJECTS: Subject[] = generateDemoSubjects();
