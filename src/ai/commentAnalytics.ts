import { mergeSort } from '@/algorithms';
import type { Comment, TopicAnalysis } from '@/types/survey';

const TOPIC_LABELS: Record<string, string> = {
  teach: 'أداء المحاضر والشرح',
  exam: 'الامتحانات والتغذية الراجعة',
  book: 'الكتاب الدراسي والمراجع',
  lab: 'المعامل والتطبيق العملي',
  course: 'محتوى المادة وسوق العمل',
  schedule: 'الجدول والمواعيد والتنظيم',
};

/** Unicode normalization used for matching Arabic survey headers and identifiers. */
export function normalizeArabic(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Aggregates Python-classified comment labels; does not classify comment text. */
export function analyzeCommentsTopics(comments: Comment[]): TopicAnalysis[] {
  const map = new Map<string, TopicAnalysis>();
  for (const comment of comments) {
    for (const topicId of comment.topics ?? []) {
      const entry = map.get(topicId) ?? {
        id: topicId,
        label: TOPIC_LABELS[topicId] ?? topicId,
        totalCount: 0,
        negativeCount: 0,
        positiveCount: 0,
        sampleComments: [],
      };
      entry.totalCount += 1;
      if (comment.tone === 'neg') entry.negativeCount += 1;
      if (comment.tone === 'pos') entry.positiveCount += 1;
      if (entry.sampleComments.length < 2) entry.sampleComments.push(comment.text);
      map.set(topicId, entry);
    }
  }
  return mergeSort(
    Array.from(map.values()),
    (a, b) => b.negativeCount - a.negativeCount || b.totalCount - a.totalCount
  );
}
