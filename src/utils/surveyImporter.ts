import * as XLSX from 'xlsx';
import { normalizeArabic } from '@/ai/commentAnalytics';
import { classifyCommentsWithPython } from '@/ai/pythonAiClient';
import { ACADEMIC_TERMS, COLLEGES, LEVELS } from '@/data/constants';
import type { Comment, Question, Section, Subject } from '@/types/survey';

export interface ImportDefaults {
  college: string;
  level: number;
  subjectName: string;
  instructor: string;
  enrolled: number;
}

export interface ImportPreviewResult {
  subjects: Subject[];
  detectedRatingColumns: number;
  detectedOpenColumns: number;
  totalRows: number;
  warnings: string[];
}

const IGNORED_COLUMN_PATTERNS = [
  'طابع زمني',
  'التاريخ',
  'timestamp',
  'email',
  'البريد',
  'id',
  'الرقم الجامعي',
  'الاسم',
  'name',
];

const METADATA_ALIASES = {
  course: ['الماده', 'اسم الماده', 'المقرر', 'اسم المقرر', 'course', 'subject'],
  college: ['الكليه', 'college', 'faculty'],
  level: ['المستوي', 'الفرقه', 'السنه', 'level', 'year'],
  instructor: ['المحاضر', 'الدكتور', 'استاذ الماده', 'أستاذ المادة', 'استاذ المادة', 'عضو هيئه التدريس', 'instructor', 'professor'],
  enrolled: ['المسجلين', 'عدد المسجلين', 'عدد الطلاب', 'enrolled'],
};

const SECTION_KEYWORDS: Array<{ id: string; name: string; keywords: string[] }> = [
  {
    id: 'course',
    name: 'محتوى المادة',
    keywords: ['محتوي', 'اهداف', 'مخرجات', 'سوق العمل', 'موضوعات', 'تسلسل', 'منهج', 'course'],
  },
  {
    id: 'book',
    name: 'الكتاب الدراسي',
    keywords: ['كتاب', 'الكتاب', 'مراجع', 'مذكره', 'توافر', 'book'],
  },
  {
    id: 'teach',
    name: 'أداء المحاضر',
    keywords: ['محاضر', 'دكتور', 'شرح', 'مواعيد', 'تفاعل', 'وسائل', 'اسئله', 'تدريس', 'instructor'],
  },
  {
    id: 'lab',
    name: 'المعامل والتطبيق العملي',
    keywords: ['معمل', 'معامل', 'تطبيق', 'عملي', 'سكشن', 'معيد', 'اجهزه', 'lab'],
  },
  {
    id: 'exam',
    name: 'التقييم والامتحانات',
    keywords: ['امتحان', 'تقييم', 'درجات', 'نتائج', 'تغذيه راجعه', 'اختبار', 'exam'],
  },
];

/** تحويل القيمة النصية أو الرقمية إلى مقياس ليكرت من 5 إلى 1 */
export function parseLikertValue(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;

  if (typeof raw === 'number') {
    if (raw >= 1 && raw <= 5 && Number.isInteger(raw)) return raw;
    return null;
  }

  const str = String(raw).trim();
  if (/^[1-5](\.0+)?$/.test(str)) {
    return Number(str);
  }

  const norm = normalizeArabic(str);
  if (!norm) return null;

  if (
    norm === 'ممتاز' ||
    norm === 'اوافق بشده' ||
    norm === 'موافق بشده' ||
    norm === 'strongly agree' ||
    norm === 'excellent'
  ) {
    return 5;
  }
  if (norm === 'جيد جدا' || norm === 'اوافق' || norm === 'موافق' || norm === 'very good' || norm === 'agree') {
    return 4;
  }
  if (norm === 'جيد' || norm === 'محايد' || norm === 'good' || norm === 'neutral') {
    return 3;
  }
  if (
    norm === 'مقبول' ||
    norm === 'لا اوافق' ||
    norm === 'غير موافق' ||
    norm === 'اعارض' ||
    norm === 'fair' ||
    norm === 'disagree'
  ) {
    return 2;
  }
  if (
    norm === 'ضعيف' ||
    norm === 'لا اوافق بشده' ||
    norm === 'اعارض بشده' ||
    norm === 'poor' ||
    norm === 'strongly disagree'
  ) {
    return 1;
  }

  return null;
}

function classifyQuestionSection(header: string): { id: string; name: string } {
  const norm = normalizeArabic(header);
  for (const sec of SECTION_KEYWORDS) {
    if (sec.keywords.some((kw) => norm.includes(normalizeArabic(kw)))) {
      return { id: sec.id, name: sec.name };
    }
  }
  return { id: 'general', name: 'محور التقييم العام' };
}

function matchMetadataColumn(header: string): keyof typeof METADATA_ALIASES | null {
  const norm = normalizeArabic(header);
  return Object.entries(METADATA_ALIASES)
    .flatMap(([key, aliases]) =>
      aliases
        .map((alias) => normalizeArabic(alias))
        .filter((alias) => alias && (norm === alias || norm.includes(alias)))
        .map((alias) => ({ key: key as keyof typeof METADATA_ALIASES, length: alias.length }))
    )
    .reduce<{ key: keyof typeof METADATA_ALIASES; length: number } | null>(
      (best, match) => (!best || match.length > best.length ? match : best),
      null
    )?.key ?? null;
}

function isIgnoredColumn(header: string): boolean {
  const norm = normalizeArabic(header);
  return IGNORED_COLUMN_PATTERNS.some((pat) => norm.includes(normalizeArabic(pat)));
}

function resolveCollegeId(raw: unknown, fallback: string): string {
  const norm = normalizeArabic(String(raw ?? ''));
  if (!norm) return fallback;

  if (
    norm.includes('تجاره') ||
    norm.includes('اعمال') ||
    norm.includes('business') ||
    norm.includes('commerce') ||
    norm === 'com'
  ) {
    return 'bus';
  }
  if (norm.includes('هندس') || norm.includes('engineering')) return 'eng';
  if (norm.includes('صيدل') || norm.includes('pharmacy')) return 'pha';
  if (norm.includes('طب') || norm.includes('medicine')) return 'med';
  if (norm.includes('حاسب') || norm.includes('computer')) return 'cs';

  const found = COLLEGES.find(
    (c) =>
      normalizeArabic(c.id) === norm ||
      normalizeArabic(c.name).includes(norm) ||
      normalizeArabic(c.shortName).includes(norm) ||
      normalizeArabic(c.nameEn).includes(norm)
  );
  return found?.id ?? fallback;
}

function resolveLevelIndex(raw: unknown, collegeId: string, fallback: number): number {
  const college = COLLEGES.find((c) => c.id === collegeId);
  const maxLevels = college?.levelsCount ?? 4;

  let index = fallback;
  if (typeof raw === 'number' && raw >= 1 && raw <= 5) {
    index = raw - 1;
  } else {
    const str = String(raw ?? '').trim();
    if (/^[1-5]$/.test(str)) {
      index = Number(str) - 1;
    } else {
      const norm = normalizeArabic(str);
      const foundIdx = LEVELS.findIndex(
        (lvl) => normalizeArabic(lvl) === norm || norm.includes(normalizeArabic(lvl))
      );
      if (foundIdx >= 0) index = foundIdx;
    }
  }
  return Math.min(Math.max(0, index), maxLevels - 1);
}

/** تحويل صفوف بيانات الاستبيان (من Excel أو CSV أو Google Forms JSON) إلى مقررات محللة */
export async function parseSurveyRows(
  rows: Record<string, unknown>[],
  defaults: ImportDefaults,
  source: 'imported' | 'google_form' = 'imported'
): Promise<ImportPreviewResult> {
  if (rows.length === 0) {
    throw new Error('لا توجد صفوف استجابات في مصدر البيانات.');
  }

  const firstRow = rows[0] ?? {};
  const headers = Object.keys(firstRow);
  if (headers.length === 0) {
    throw new Error('لم يتم العثور على عناوين أعمدة صالحة.');
  }

  const metadataCols: Partial<Record<keyof typeof METADATA_ALIASES, string>> = {};
  const ratingCols: string[] = [];
  const openCols: string[] = [];
  const warnings: string[] = [];

  headers.forEach((header) => {
    const metaKey = matchMetadataColumn(header);
    if (metaKey && !metadataCols[metaKey]) {
      metadataCols[metaKey] = header;
      return;
    }

    if (isIgnoredColumn(header)) {
      return;
    }

    const nonEmptyValues = rows
      .map((r) => r[header])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

    if (nonEmptyValues.length === 0) return;

    const likertHits = nonEmptyValues.filter((v) => parseLikertValue(v) !== null).length;
    if (likertHits / nonEmptyValues.length >= 0.5) {
      ratingCols.push(header);
    } else {
      const avgLength =
        nonEmptyValues.reduce<number>((acc, v) => acc + String(v).trim().length, 0) /
        nonEmptyValues.length;
      if (avgLength >= 4) {
        openCols.push(header);
      }
    }
  });

  if (ratingCols.length === 0) {
    throw new Error(
      'لم يتم اكتشاف أي أعمدة تقييمية (مقياس 1-5 أو ممتاز/جيد جدًا/جيد/مقبول/ضعيف). تأكد من تنسيق الاستبيان.'
    );
  }

  if (openCols.length === 0) {
    warnings.push('لم يتم رصد أعمدة لتعليقات نصية مفتوحة؛ سيتم عرض التحليل الكمي فقط.');
  }

  const grouped = new Map<string, Record<string, unknown>[]>();
  const courseCol = metadataCols.course;

  rows.forEach((row) => {
    const key = courseCol
      ? String(row[courseCol] ?? '').trim() || defaults.subjectName
      : defaults.subjectName;
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  });

  const subjects: Subject[] = [];
  let counter = 0;

  grouped.forEach((courseRows, courseName) => {
    counter++;
    const sampleRow = courseRows[0] ?? {};
    const college = metadataCols.college
      ? resolveCollegeId(sampleRow[metadataCols.college], defaults.college)
      : defaults.college;
    const level = metadataCols.level
      ? resolveLevelIndex(sampleRow[metadataCols.level], college, defaults.level)
      : resolveLevelIndex(defaults.level + 1, college, defaults.level);
    const instructor = metadataCols.instructor
      ? String(sampleRow[metadataCols.instructor] ?? '').trim() || defaults.instructor
      : defaults.instructor;
    const rawEnrolled = metadataCols.enrolled ? Number(sampleRow[metadataCols.enrolled]) : NaN;
    const respondents = courseRows.length;
    const enrolled =
      Number.isFinite(rawEnrolled) && rawEnrolled >= respondents
        ? Math.round(rawEnrolled)
        : null;

    const sectionBuckets = new Map<string, { id: string; name: string; questions: Question[] }>();

    ratingCols.forEach((col) => {
      const counts = [0, 0, 0, 0, 0];
      courseRows.forEach((row) => {
        const val = parseLikertValue(row[col]);
        if (val !== null) {
          const bucketIdx = 5 - val;
          counts[bucketIdx] = (counts[bucketIdx] ?? 0) + 1;
        }
      });

      const totalValid = counts.reduce((acc, c) => acc + c, 0);
      if (totalValid === 0) return;

      const mean =
        counts.reduce((acc, count, idx) => acc + count * (5 - idx), 0) / totalValid;

      const { id, name } = classifyQuestionSection(col);
      const sec = sectionBuckets.get(id) ?? { id, name, questions: [] };
      sec.questions.push({ text: col, counts, mean });
      sectionBuckets.set(id, sec);
    });

    const sections: Section[] = Array.from(sectionBuckets.values()).map((sec) => ({
      id: sec.id,
      name: sec.name,
      questions: sec.questions,
      mean:
        sec.questions.length > 0
          ? sec.questions.reduce((acc, q) => acc + q.mean, 0) / sec.questions.length
          : 0,
    }));

    const overallMean =
      sections.length > 0
        ? sections.reduce((acc, s) => acc + s.mean, 0) / sections.length
        : 0;

    const comments: Comment[] = [];
    openCols.forEach((col) => {
      courseRows.forEach((row) => {
        const text = String(row[col] ?? '').trim();
        if (text.length < 4) return;
        comments.push({
          text,
          tone: 'mid',
          topics: [],
        });
      });
    });

    const stableId = `${college}-${level}-${normalizeArabic(courseName).replace(/[^\p{L}\p{N}]+/gu, '-')}`;
    subjects.push({
      id: stableId,
      name: courseName,
      college,
      level,
      instructor,
      respondents,
      enrolled,
      openCount: openCols.length,
      mean: overallMean,
      sections,
      comments,
      termHistory: [
        {
          term: ACADEMIC_TERMS[2],
          mean: Number(overallMean.toFixed(2)),
          respondents,
        },
      ],
      source,
    });
  });

  const comments = subjects.flatMap((subject) => subject.comments);
  const classifiedComments = await classifyCommentsWithPython(comments);
  let commentOffset = 0;
  for (const subject of subjects) {
    subject.comments = classifiedComments.slice(
      commentOffset,
      commentOffset + subject.comments.length
    );
    commentOffset += subject.comments.length;
  }

  return {
    subjects,
    detectedRatingColumns: ratingCols.length,
    detectedOpenColumns: openCols.length,
    totalRows: rows.length,
    warnings,
  };
}

/** تحليل مصفوفة بايت لملف Excel أو CSV */
export async function parseSurveyWorkbook(
  buffer: ArrayBuffer,
  defaults: ImportDefaults,
  source: 'imported' | 'google_form' = 'imported'
): Promise<ImportPreviewResult> {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('الملف لا يحتوي على أي أوراق بيانات (Sheets).');
  }

  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) {
    throw new Error('تعذر قراءة الورقة الأولى في الملف.');
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  return parseSurveyRows(rows, defaults, source);
}

/** تنزيل ملف Excel تجريبي منسق لاختبار الاستيراد أمام لجنة المناقشة */
export async function downloadSampleSurveyExcel(): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const Excel = ExcelJSModule.default;
  const workbook = new Excel.Workbook();
  const sheet = workbook.addWorksheet('ردود الاستبيان', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }],
  });

  const headers = [
    'المادة',
    'الكلية',
    'المستوى',
    'المحاضر',
    'وضوح أهداف المادة ومخرجات التعلم',
    'ارتباط محتوى المادة بسوق العمل',
    'وضوح الكتاب وسهولة فهمه',
    'وضوح الشرح وجودته',
    'التفاعل مع الطلاب والرد على الأسئلة',
    'جاهزية المعمل والأجهزة',
    'تناسب الامتحان مع ما تم تدريسه',
    'ملاحظات ومقترحات الطلاب',
  ];

  sheet.columns = headers.map((h, idx) => ({
    header: h,
    width: idx === 11 ? 45 : idx <= 3 ? 26 : 24,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2A55' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });

  const sampleComments = [
    'الشرح ممتاز والدكتور متعاون جدًا وبيجاوب على الأسئلة.',
    'الامتحان كان صعب وفيه أسئلة من خارج المنهج.',
    'المعمل محتاج أجهزة أحدث ووقت أطول للتطبيق العملي.',
    'الكتاب واضح ومنظم وسهل المذاكرة.',
    'نتمنى إعلان نتائج الميدترم بشكل أسرع.',
    'المادة مفيدة جدًا ومرتبطة بسوق العمل.',
  ];

  const scaleLabels = ['ممتاز', 'جيد جدًا', 'جيد', 'مقبول', 'ضعيف'];

  for (let idx = 0; idx < 24; idx++) {
    const isStrong = idx % 3 !== 0;
    const pick = (offset: number) =>
      scaleLabels[isStrong ? (idx + offset) % 3 : 2 + ((idx + offset) % 3)] ?? 'جيد';

    const row = sheet.addRow([
      idx < 12 ? 'تطوير تطبيقات الويب المتقدمة' : 'التصميم الهندسي المتكامل',
      idx < 12 ? 'كلية علوم الحاسب وتقنية المعلومات' : 'كلية الهندسة',
      idx < 12 ? 'المستوى الثالث' : 'المستوى الخامس',
      idx < 12 ? 'د. أحمد مصطفى' : 'د. سارة نبيل',
      pick(0),
      pick(1),
      pick(2),
      idx < 12 ? 'ممتاز' : pick(2),
      pick(0),
      idx < 12 ? pick(1) : 'ضعيف',
      idx < 12 ? pick(1) : 'مقبول',
      sampleComments[idx % sampleComments.length] ?? '',
    ]);

    row.height = 22;
    row.eachCell((cell) => {
      cell.font = { name: 'Cairo', size: 10 };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'نموذج_استبيان_تجريبي_EPU.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
