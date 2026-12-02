import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { answerQuestionLocally, analyzeSubjectWithAi } from '@/ai/analyticsEngine';
import {
  analyzeArabicSentiment,
  analyzeCommentsTopics,
  normalizeArabic,
} from '@/ai/arabicNlp';
import { COLLEGES } from '@/data/constants';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';
import { tCourseName, tInstructorName } from '@/i18n/dataTranslations';
import {
  calculateCountsStats,
  calculatePolarizationIndex,
  calculateZScore,
  getSampleReliability,
} from '@/utils/statistics';
import { getCollegeLevels, getSubjectPeerStats } from '@/utils/surveyHelpers';
import { normalizeGoogleSheetFetchUrl } from '@/utils/googleSheetsSync';
import { parseLikertValue, parseSurveyWorkbook } from '@/utils/surveyImporter';

describe('هيكلة الكليات الخمس وسنوات الدراسة', () => {
  it('تطابق الكليات الخمس الفعلية لجامعة شرق بورسعيد الأهلية وسنوات كل كلية', () => {
    expect(COLLEGES.map((c) => c.id)).toEqual(['cs', 'eng', 'pha', 'med', 'bus']);
    expect(getCollegeLevels('cs', 'ar')).toHaveLength(4);
    expect(getCollegeLevels('bus', 'en')).toHaveLength(4);
    expect(getCollegeLevels('eng', 'ar')).toHaveLength(5);
    expect(getCollegeLevels('pha', 'ar')).toHaveLength(5);
    expect(getCollegeLevels('med', 'en')).toHaveLength(5);
    expect(DEMO_SUBJECTS.some((s) => s.college === 'eng' && s.level === 4)).toBe(true);
    expect(DEMO_SUBJECTS.some((s) => s.college === 'cs' && s.level === 4)).toBe(false);
  });

  it('تتضمن 6 مقررات مكتملة ومترجمة بدون تكرار في كل مستوى من كل كلية', () => {
    expect(DEMO_SUBJECTS).toHaveLength(138);

    COLLEGES.forEach((college) => {
      const collegeCourses = DEMO_SUBJECTS.filter((s) => s.college === college.id);
      expect(collegeCourses).toHaveLength(college.levelsCount * 6);

      const uniqueNames = new Set(collegeCourses.map((s) => s.name));
      expect(uniqueNames.size).toBe(collegeCourses.length);

      for (let level = 0; level < college.levelsCount; level++) {
        const levelCourses = collegeCourses.filter((s) => s.level === level);
        expect(levelCourses).toHaveLength(6);

        const uniqueInstructors = new Set(levelCourses.map((s) => s.instructor));
        expect(uniqueInstructors.size).toBe(6);

        levelCourses.forEach((course) => {
          expect(tCourseName(course.name, 'en')).not.toBe(course.name);
          expect(tInstructorName(course.instructor, 'en')).not.toBe(course.instructor);
        });
      }
    });
  });
});

describe('الإحصاء ومؤشرات الموثوقية والتباين', () => {
  it('يحسب المتوسط والانحراف المعياري بدقة من توزيع ليكرت', () => {
    const stats = calculateCountsStats([50, 0, 0, 0, 50]);
    expect(stats.total).toBe(100);
    expect(stats.mean).toBeCloseTo(3.0, 2);
    expect(stats.stdDev).toBeCloseTo(2.0, 2);
    expect(calculatePolarizationIndex(stats.stdDev)).toBe(100);
  });

  it('يصنف موثوقية العينة حسب نسبة المشاركة بالعربية والإنجليزية', () => {
    expect(getSampleReliability(20, 100, 'ar').level).toBe('low');
    expect(getSampleReliability(45, 100, 'en').label).toBe('Moderate Reliability');
    expect(getSampleReliability(75, 100, 'ar').level).toBe('high');
  });

  it('يحسب الدرجة المعيارية Z-Score بشكل صحيح', () => {
    const z = calculateZScore(4.5, [3.5, 4.0, 4.5]);
    expect(z).toBeGreaterThan(1.0);
  });
});

describe('محرك معالجة اللغة العربية (Arabic NLP)', () => {
  it('يوحّد الحروف العربية ويزيل التشكيل', () => {
    expect(normalizeArabic('أَداءُ المُحَاضِرِ وَالشَّرْحُ جَيِّدٌ جِدًّا')).toBe(
      'اداء المحاضر والشرح جيد جدا'
    );
  });

  it('يرصد المشاعر الإيجابية والسلبية ويعالج النفي في العامية والفصحى', () => {
    expect(analyzeArabicSentiment('الشرح ممتاز والدكتور متعاون جدًا').tone).toBe('pos');
    expect(analyzeArabicSentiment('الشرح مش واضح والامتحان صعب').tone).toBe('neg');
    expect(analyzeArabicSentiment('الكتاب قديم ومحتاج تحديث').tone).toBe('neg');
  });

  it('يستخرج الموضوعات الأكاديمية من التعليقات', () => {
    const topics = analyzeCommentsTopics([
      { text: 'المعمل محتاج أجهزة جديدة وتطبيق عملي أكتر.', tone: 'neg' },
      { text: 'الامتحان جه من خارج المنهج.', tone: 'neg' },
    ]);
    const topicIds = topics.map((t) => t.id);
    expect(topicIds).toContain('lab');
    expect(topicIds).toContain('exam');
  });
});

describe('الاستيراد التلقائي لملفات Excel (Smart Schema Parser)', () => {
  it('يتعرف على قيم ليكرت العربية والإنجليزية والرقمية', () => {
    expect(parseLikertValue('ممتاز')).toBe(5);
    expect(parseLikertValue('جيد جدًا')).toBe(4);
    expect(parseLikertValue('جيد')).toBe(3);
    expect(parseLikertValue('مقبول')).toBe(2);
    expect(parseLikertValue('ضعيف')).toBe(1);
    expect(parseLikertValue(4)).toBe(4);
    expect(parseLikertValue('Strongly Agree')).toBe(5);
  });

  it('يقرأ ملف Excel ويصنف الأسئلة والتعليقات تلقائيًا إلى مقررات ويدعم 5 مستويات للهندسة والطب', () => {
    const rows = [
      {
        'المادة': 'التصميم الهندسي المتكامل',
        'الكلية': 'كلية الهندسة',
        'المستوى': 'المستوى الخامس',
        'المحاضر': 'د. أحمد مصطفى',
        'وضوح الشرح وجودته': 'ممتاز',
        'جاهزية المعمل والأجهزة': 'جيد جدًا',
        'ملاحظات الطلاب': 'الشرح واضح جدًا والمادة مفيدة.',
      },
      {
        'المادة': 'التصميم الهندسي المتكامل',
        'الكلية': 'كلية الهندسة',
        'المستوى': 'المستوى الخامس',
        'المحاضر': 'د. أحمد مصطفى',
        'وضوح الشرح وجودته': 'جيد جدًا',
        'جاهزية المعمل والأجهزة': 'مقبول',
        'ملاحظات الطلاب': 'المعمل محتاج أجهزة أحدث.',
      },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Sheet1');
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const preview = parseSurveyWorkbook(out, {
      college: 'cs',
      level: 0,
      subjectName: 'افتراضي',
      instructor: 'افتراضي',
      enrolled: 60,
    });

    expect(preview.subjects).toHaveLength(1);
    const sub = preview.subjects[0]!;
    expect(sub.college).toBe('eng');
    expect(sub.level).toBe(4);
    expect(sub.sections.map((s) => s.id)).toEqual(['teach', 'lab']);
    expect(sub.comments).toHaveLength(2);
  });
});

describe('محرك التشخيص الذكي والـ RAG ثنائي اللغة', () => {
  it('يولّد تقرير تشخيصي متكامل بالعربية والإنجليزية', () => {
    const sample = DEMO_SUBJECTS.find((s) => s.mean < 3.5) ?? DEMO_SUBJECTS[0]!;
    const peers = getSubjectPeerStats(DEMO_SUBJECTS, sample);

    const arReport = analyzeSubjectWithAi(sample, peers, 3.5, 'ar');
    const enReport = analyzeSubjectWithAi(sample, peers, 3.5, 'en');

    expect(arReport.riskScore).toBeGreaterThan(0);
    expect(enReport.executiveSummary).toContain('mean of');
    expect(enReport.recommendedActions.length).toBeGreaterThan(0);
  });

  it('يجيب على الاستفسارات الطبيعية بالعربية والإنجليزية', () => {
    const arAns = answerQuestionLocally(
      'ما هي أضعف المواد التي تحتاج مراجعة؟',
      DEMO_SUBJECTS,
      3.5,
      'ar'
    );
    const enAns = answerQuestionLocally(
      'Which courses are flagged and need urgent review?',
      DEMO_SUBJECTS,
      3.5,
      'en'
    );
    expect(arAns).toContain('المواد الأكثر احتياجًا للمراجعة');
    expect(enAns).toContain('Flagged Courses Requiring Urgent Review');
  });
});

describe('تحويل روابط Google Forms / Sheets للربط الحي', () => {
  it('يحول رابط Google Sheets القياسي إلى رابط CSV مباشر', () => {
    const res = normalizeGoogleSheetFetchUrl(
      'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit?gid=123#gid=123'
    );
    expect(res.mode).toBe('csv');
    expect(res.fetchUrl).toBe(
      'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/export?format=csv&gid=123'
    );
  });

  it('يميز روابط Google Apps Script بصيغة JSON', () => {
    const res = normalizeGoogleSheetFetchUrl(
      'https://script.google.com/macros/s/AKfycb123/exec'
    );
    expect(res.mode).toBe('apps_script_json');
  });
});
