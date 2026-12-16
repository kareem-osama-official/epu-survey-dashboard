import { lowerBound, mergeSort } from '@/algorithms';
import {
  tCommentText,
  tCourseName,
  tSectionName,
  tTopicLabel,
} from '@/i18n/dataTranslations';
import type { Language, Subject, TopicAnalysis } from '@/types/survey';
import { formatScore } from '@/utils/formatters';
import { calculateAverage, getSystemicSectionStats } from '@/utils/surveyHelpers';
import { analyzeCommentsTopics } from './commentAnalytics';

export interface UniversityInsights {
  overallMean: number;
  totalRespondents: number;
  alertedCount: number;
  topTopics: TopicAnalysis[];
  weakestSystemicSection: ReturnType<typeof getSystemicSectionStats>[number] | undefined;
  prioritySubjects: Subject[];
  executiveBullets: string[];
}

/** Statistical summaries only; diagnosis and question answering run in Python. */
export function generateUniversityExecutiveInsights(
  subjects: Subject[],
  threshold: number,
  lang: Language = 'ar'
): UniversityInsights {
  const overallMean = calculateAverage(subjects.map((subject) => subject.mean));
  const totalRespondents = subjects.reduce((total, subject) => total + subject.respondents, 0);
  const sortedByMean = mergeSort(subjects, (a, b) => a.mean - b.mean);
  const alertedCount = lowerBound(
    sortedByMean.map((subject) => subject.mean),
    threshold,
    (a, b) => a - b
  );
  const prioritySubjects = sortedByMean.slice(0, alertedCount);
  const comments = subjects.flatMap((subject) => subject.comments);
  const topTopics = analyzeCommentsTopics(comments).map((topic) => ({
    ...topic,
    label: tTopicLabel(topic.id, topic.label, lang),
    sampleComments: topic.sampleComments.map((comment) => tCommentText(comment, lang)),
  }));
  const weakestSystemicSection = getSystemicSectionStats(subjects, threshold)
    .map((section) => ({ ...section, name: tSectionName(section.id, section.name, lang) }))[0];
  const bullets: string[] = [];

  if (lang === 'en') {
    bullets.push(
      `Overall mean across ${subjects.length} accessible courses is ${formatScore(overallMean)} / 5 based on ${totalRespondents} student responses.`
    );
    bullets.push(
      alertedCount > 0
        ? `${alertedCount} course(s) fall below the ${threshold.toFixed(2)} threshold; highest priority is "${tCourseName(prioritySubjects[0]?.name ?? '', lang)}" (${formatScore(prioritySubjects[0]?.mean ?? 0)}).`
        : `All accessible courses currently meet the alert threshold (${threshold.toFixed(2)}).`
    );
    if (weakestSystemicSection) {
      bullets.push(
        `The weakest university-wide dimension is "${weakestSystemicSection.name}" (${weakestSystemicSection.belowThresholdCount} course(s) below threshold).`
      );
    }
    if (topTopics[0]?.negativeCount) {
      bullets.push(`The most frequent complaint theme is "${topTopics[0].label}" (${topTopics[0].negativeCount} negative mentions).`);
    }
  } else {
    bullets.push(
      `المتوسط العام عبر ${subjects.length} مقررًا هو ${formatScore(overallMean)} من 5 بإجمالي ${totalRespondents} استجابة طلابية.`
    );
    bullets.push(
      alertedCount > 0
        ? `تم رصد ${alertedCount} مقررًا دون حد التنبيه (${threshold.toFixed(2)}), وأكثرها احتياجًا للمراجعة «${prioritySubjects[0]?.name ?? ''}» بمتوسط ${formatScore(prioritySubjects[0]?.mean ?? 0)}.`
        : `جميع المقررات المعروضة تحقق حد التنبيه الحالي (${threshold.toFixed(2)}).`
    );
    if (weakestSystemicSection) {
      bullets.push(
        `أكثر محور يشكّل تحديًا عامًا هو «${weakestSystemicSection.name}» (${weakestSystemicSection.belowThresholdCount} مقررًا دون الحد).`
      );
    }
    if (topTopics[0]?.negativeCount) {
      bullets.push(`أكثر موضوع تكرر في الشكاوى هو «${topTopics[0].label}» بعدد ${topTopics[0].negativeCount} ملاحظة سلبية.`);
    }
  }

  return {
    overallMean,
    totalRespondents,
    alertedCount,
    topTopics,
    weakestSystemicSection,
    prioritySubjects: prioritySubjects.slice(0, 5),
    executiveBullets: bullets,
  };
}
