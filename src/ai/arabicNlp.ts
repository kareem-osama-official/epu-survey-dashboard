import { mergeSort } from '@/algorithms';
import type { Comment, SentimentTone, TopicAnalysis } from '@/types/survey';

/** توحيد الحروف العربية وإزالة التشكيل لتسهيل التحليل اللغوي */
export function normalizeArabic(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // التشكيل والتطويل
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const NEGATION_TOKENS = new Set([
  'مش',
  'غير',
  'لا',
  'ما',
  'مفيش',
  'بدون',
  'ليس',
  'ليست',
  'قله',
  'نقص',
  'ناقص',
  'ناقصها',
  'عدم',
  'صعب',
]);

const POSITIVE_LEXICON: Record<string, number> = {
  ممتاز: 2,
  ممتازه: 2,
  واضح: 1.5,
  واضحه: 1.5,
  رائع: 2,
  مفيد: 1.5,
  مفيده: 1.5,
  بتفيدنا: 1.4,
  منظم: 1.5,
  منظمه: 1.5,
  التزام: 1.5,
  سريع: 1.2,
  بسرعه: 1.2,
  كويس: 1.2,
  كويسه: 1.2,
  جيد: 1.2,
  جيده: 1.2,
  سهل: 1.3,
  سهله: 1.3,
  افضل: 1.8,
  متعاون: 1.6,
  بيجاوب: 1.4,
  مناسب: 1.1,
  مناسبه: 1.1,
  عملي: 0.8,
  excellent: 2,
  clear: 1.5,
  helpful: 1.5,
  great: 1.8,
  good: 1.2,
};

const NEGATIVE_LEXICON: Record<string, number> = {
  قديم: -1.6,
  قديمه: -1.6,
  صعب: -1.5,
  صعبه: -1.5,
  اصعب: -1.4,
  متاجل: -1.6,
  بتتاجل: -1.8,
  بطيء: -1.5,
  مفيش: -1.6,
  ضعيف: -1.8,
  ضعيفه: -1.8,
  سيئ: -2,
  سيئه: -2,
  معقد: -1.6,
  معقده: -1.6,
  خارج: -1.5,
  نظري: -0.9,
  نظريه: -0.9,
  ناقصها: -1.4,
  ناقص: -1.4,
  محتاج: -0.6,
  محتاجين: -0.6,
  تحديث: -0.8,
  كتير: -0.5,
  متاخر: -1.4,
  سريعه: -0.8,
  سرعه: -0.7,
  ثابته: -0.5,
  bad: -1.8,
  poor: -1.8,
  hard: -1.4,
  unclear: -1.6,
  slow: -1.4,
};

export interface SentimentResult {
  tone: SentimentTone;
  score: number;
  confidence: number;
  matchedSignals: string[];
}

/** تحليل المشاعر للردود العربية (فصحى وعامية مصرية) مع مراعاة أسلوب النفي */
export function analyzeArabicSentiment(text: string): SentimentResult {
  const normalized = normalizeArabic(text);
  if (!normalized) {
    return { tone: 'mid', score: 0, confidence: 0.5, matchedSignals: [] };
  }

  const tokens = normalized.split(' ');
  let score = 0;
  const matchedSignals: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? '';
    const prev1 = i > 0 ? (tokens[i - 1] ?? '') : '';
    const prev2 = i > 1 ? (tokens[i - 2] ?? '') : '';
    const isNegated = NEGATION_TOKENS.has(prev1) || NEGATION_TOKENS.has(prev2);

    const posWeight = POSITIVE_LEXICON[token];
    if (posWeight !== undefined) {
      const effective = isNegated ? -posWeight * 1.1 : posWeight;
      score += effective;
      matchedSignals.push(isNegated ? `${prev1} ${token}` : token);
      continue;
    }

    const negWeight = NEGATIVE_LEXICON[token];
    if (negWeight !== undefined) {
      // النفي مع كلمة سلبية زي "مش صعب" يخفف السلبية أو يحولها إيجابي
      const effective =
        isNegated && !['مفيش', 'ناقص', 'ناقصها'].includes(token)
          ? -negWeight * 0.6
          : negWeight;
      score += effective;
      matchedSignals.push(token);
    }
  }

  // قواعد سياقية شائعة في استبيانات الطلاب
  if (normalized.includes('خارج المنهج') || normalized.includes('مش ثابته')) {
    score -= 1.2;
  }
  if (normalized.includes('لكن') || normalized.includes('اتمني')) {
    score -= 0.25;
  }

  let tone: SentimentTone = 'mid';
  if (score >= 0.9) tone = 'pos';
  else if (score <= -0.7) tone = 'neg';

  const confidence = Math.min(0.96, Number((0.55 + Math.min(1, Math.abs(score) / 3) * 0.4).toFixed(2)));

  return {
    tone,
    score: Number(score.toFixed(2)),
    confidence,
    matchedSignals: Array.from(new Set(matchedSignals)),
  };
}

interface TopicDefinition {
  id: string;
  label: string;
  keywords: string[];
}

const TOPIC_DEFINITIONS: readonly TopicDefinition[] = [
  {
    id: 'teach',
    label: 'أداء المحاضر والشرح',
    keywords: ['شرح', 'الشرح', 'دكتور', 'الدكتور', 'المحاضر', 'سؤال', 'سرعه', 'امثله', 'مسجله'],
  },
  {
    id: 'exam',
    label: 'الامتحانات والتغذية الراجعة',
    keywords: ['امتحان', 'الامتحان', 'اسئله', 'المنهج', 'نتيجه', 'النتيجه', 'النتايج', 'تغذيه', 'واجبات', 'التدريب'],
  },
  {
    id: 'book',
    label: 'الكتاب الدراسي والمراجع',
    keywords: ['كتاب', 'الكتاب', 'مراجع', 'المذاكره', 'تحديث', 'متاح'],
  },
  {
    id: 'lab',
    label: 'المعامل والتطبيق العملي',
    keywords: ['عملي', 'العملي', 'معمل', 'المعمل', 'سكاشن', 'السكاشن', 'سكشن', 'تطبيق', 'تطبيقات', 'اجهزه'],
  },
  {
    id: 'course',
    label: 'محتوى المادة وسوق العمل',
    keywords: ['محتوي', 'سوق العمل', 'مفيده', 'موضوعات', 'نظري', 'نظريه', 'اهداف'],
  },
  {
    id: 'schedule',
    label: 'الجدول والمواعيد والتنظيم',
    keywords: ['مواعيد', 'المواعيد', 'بتتاجل', 'تنظيم', 'محاضرات', 'المحاضرات', 'ثابته'],
  },
];

/** استخراج المحاور الموضوعية من تعليق نصي واحد */
export function extractTopicsFromText(text: string): string[] {
  const normalized = normalizeArabic(text);
  if (!normalized) return [];

  const hits: string[] = [];
  TOPIC_DEFINITIONS.forEach((topic) => {
    const matched = topic.keywords.some((kw) => normalized.includes(normalizeArabic(kw)));
    if (matched) {
      hits.push(topic.id);
    }
  });

  return hits;
}

/** تجميع وتحليل موضوعات التعليقات وتوزيع مشاعرها */
export function analyzeCommentsTopics(comments: Comment[]): TopicAnalysis[] {
  const map = new Map<string, TopicAnalysis>();

  TOPIC_DEFINITIONS.forEach((def) => {
    map.set(def.id, {
      id: def.id,
      label: def.label,
      totalCount: 0,
      negativeCount: 0,
      positiveCount: 0,
      sampleComments: [],
    });
  });

  comments.forEach((comment) => {
    const topicIds =
      comment.topics && comment.topics.length > 0
        ? comment.topics
        : extractTopicsFromText(comment.text);

    topicIds.forEach((topicId) => {
      const entry = map.get(topicId);
      if (!entry) return;
      entry.totalCount += 1;
      if (comment.tone === 'neg') entry.negativeCount += 1;
      if (comment.tone === 'pos') entry.positiveCount += 1;
      if (entry.sampleComments.length < 2) {
        entry.sampleComments.push(comment.text);
      }
    });
  });

  return mergeSort(
    Array.from(map.values()).filter((t) => t.totalCount > 0),
    (a, b) => b.negativeCount - a.negativeCount || b.totalCount - a.totalCount
  );
}
