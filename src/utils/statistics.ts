import type { Language, SampleReliability, Subject, TermScore } from '@/types/survey';
import { calcParticipationRate } from './formatters';

export interface CountsStats {
  total: number;
  mean: number;
  stdDev: number;
}

/** حساب المتوسط والانحراف المعياري من توزيع مقياس ليكرت (5..1) */
export function calculateCountsStats(counts: number[]): CountsStats {
  const total = counts.reduce((acc, c) => acc + c, 0);
  if (total === 0) {
    return { total: 0, mean: 0, stdDev: 0 };
  }

  const mean =
    counts.reduce((acc, count, index) => acc + count * (5 - index), 0) / total;

  const variance =
    counts.reduce((acc, count, index) => {
      const score = 5 - index;
      return acc + count * (score - mean) ** 2;
    }, 0) / total;

  return {
    total,
    mean,
    stdDev: Math.sqrt(variance),
  };
}

/** حساب الانحراف المعياري الإجمالي للمادة عبر تجميع استجابات كل الأسئلة */
export function calculateSubjectStdDev(subject: Subject): number {
  const aggregated = [0, 0, 0, 0, 0];

  subject.sections.forEach((section) => {
    section.questions.forEach((question) => {
      question.counts.forEach((count, index) => {
        if (index < aggregated.length) {
          aggregated[index] = (aggregated[index] ?? 0) + count;
        }
      });
    });
  });

  return calculateCountsStats(aggregated).stdDev;
}

/**
 * مؤشر الاستقطاب/التباين المئوي (0..100)
 * أقصى انحراف معياري نظري على مقياس 1..5 هو 2.0 (عند انقسام 50% عند 1 و 50% عند 5)
 */
export function calculatePolarizationIndex(stdDev: number): number {
  return Math.min(100, Math.round((stdDev / 2.0) * 100));
}

export function isHighPolarization(polarizationIndex: number): boolean {
  return polarizationIndex >= 55;
}

/** تقييم موثوقية العينة بناءً على نسبة المشاركة */
export function getSampleReliability(
  respondents: number,
  enrolled: number | null,
  lang: Language = 'ar'
): SampleReliability {
  const rate = calcParticipationRate(respondents, enrolled);

  if (rate === null) {
    return {
      rate: null,
      level: 'unknown',
      label: lang === 'en' ? 'Enrollment Unknown' : 'عدد المسجلين غير معروف',
      note:
        lang === 'en'
          ? 'Enrollment data is unavailable, so turnout reliability cannot be assessed.'
          : 'بيانات عدد المسجلين غير متاحة، لذلك لا يمكن تقدير موثوقية المشاركة.',
    };
  }

  if (rate < 30) {
    return {
      rate,
      level: 'low',
      label: lang === 'en' ? 'Low Turnout Sample' : 'عينة منخفضة المشاركة',
      note:
        lang === 'en'
          ? 'Turnout is below 30%; interpret the course mean cautiously until additional responses arrive.'
          : 'نسبة المشاركة أقل من 30%؛ يُنصح بتفسير المتوسط بحذر لحين استكمال الردود.',
    };
  }

  if (rate < 60) {
    return {
      rate,
      level: 'medium',
      label: lang === 'en' ? 'Moderate Reliability' : 'عينة متوسطة الموثوقية',
      note:
        lang === 'en'
          ? 'Turnout is between 30% and 59%; statistically acceptable with room for higher representation.'
          : 'نسبة المشاركة بين 30% و59% وتُعد مقبولة إحصائيًا مع إمكانية رفع التمثيل.',
    };
  }

  return {
    rate,
    level: 'high',
    label: lang === 'en' ? 'High Reliability' : 'عينة عالية الموثوقية',
    note:
      lang === 'en'
        ? 'Turnout is 60% or higher; metrics strongly represent the enrolled student cohort.'
        : 'نسبة المشاركة 60% فأكثر؛ النتائج تمثل الشريحة الطلابية بدرجة موثوقية عالية.',
  };
}

/** حساب الدرجة المعيارية (Z-Score) مقارنة بمتوسط الأقران */
export function calculateZScore(value: number, peerValues: number[]): number {
  if (peerValues.length < 2) return 0;
  const mean = peerValues.reduce((acc, v) => acc + v, 0) / peerValues.length;
  const variance =
    peerValues.reduce((acc, v) => acc + (v - mean) ** 2, 0) / peerValues.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev === 0) return 0;
  return (value - mean) / stdDev;
}

/** حساب التغير بين آخر فصلين دراسيين */
export function calculateTrendDelta(history: TermScore[]): number {
  if (history.length < 2) return 0;
  const latest = history[history.length - 1];
  const previous = history[history.length - 2];
  if (!latest || !previous) return 0;
  return latest.mean - previous.mean;
}
