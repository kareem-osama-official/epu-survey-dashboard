import { lowerBound, mergeSort, similarity, topK } from '@/algorithms';
import {
  tCommentText,
  tCourseName,
  tInstructorName,
  tQuestionText,
  tSectionName,
  tTopicLabel,
} from '@/i18n/dataTranslations';
import { LEVELS_BY_LANG } from '@/i18n/translations';
import type {
  ActionPriority,
  Language,
  Subject,
  SubjectAiReport,
  SubjectPeerStats,
} from '@/types/survey';
import { calcParticipationRate, formatDelta, formatParticipationRate, formatScore } from '@/utils/formatters';
import { calculateZScore } from '@/utils/statistics';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
  isHighPolarization,
} from '@/utils/statistics';
import {
  calculateAverage,
  getCollegeName,
  getQuestionExtremes,
  getSystemicSectionStats,
} from '@/utils/surveyHelpers';
import { QualityAssuranceAgent } from './agent';
import { analyzeCommentsTopics, normalizeArabic } from './arabicNlp';

const ACTION_TEMPLATE_BY_SECTION: Record<
  string,
  {
    titleAr: string;
    titleEn: string;
    ownerAr: string;
    ownerEn: string;
    priority: ActionPriority;
  }
> = {
  course: {
    titleAr: 'مراجعة توصيف المقرر وربط الموضوعات بتطبيقات حديثة مرتبطة بسوق العمل',
    titleEn: 'Update course syllabus and align topics with modern labor-market case studies',
    ownerAr: 'لجنة المناهج بالقسم',
    ownerEn: 'Department Curriculum Committee',
    priority: 'medium',
  },
  book: {
    titleAr: 'تحديث المرجع الدراسي وإتاحة نسخة إلكترونية معتمدة للطلاب على المنصة',
    titleEn: 'Update course textbook and publish an approved digital reference on the LMS',
    ownerAr: 'أستاذ المقرر',
    ownerEn: 'Course Instructor',
    priority: 'medium',
  },
  teach: {
    titleAr: 'تنظيم جلسة تفاعلية لمراجعة أسلوب العرض وضبط إيقاع الشرح مع زيادة الأمثلة',
    titleEn: 'Review lecture pacing and incorporate more interactive worked examples',
    ownerAr: 'رئيس القسم وأستاذ المادة',
    ownerEn: 'Department Chair & Instructor',
    priority: 'high',
  },
  lab: {
    titleAr: 'فحص جاهزية المعامل وزيادة ساعات التطبيق العملي ودعم المعيدين في السكاشن',
    titleEn: 'Audit lab equipment readiness, expand hands-on hours, and increase TA support',
    ownerAr: 'منسق المعامل والهيئة المعاونة',
    ownerEn: 'Lab Coordinator & Teaching Assistants',
    priority: 'high',
  },
  exam: {
    titleAr: 'مراجعة مواصفات الورقة الامتحانية (Blueprint) وتسريع إعلان النتائج والتغذية الراجعة',
    titleEn: 'Audit exam blueprint alignment with syllabus and expedite grading feedback',
    ownerAr: 'لجنة القياس والتقويم',
    ownerEn: 'Assessment & Evaluation Committee',
    priority: 'high',
  },
};

/** توليد تقرير تشخيصي ذكي متكامل لمادة واحدة (ثنائي اللغة عربي / إنجليزي) */
export function analyzeSubjectWithAi(
  subject: Subject,
  peerStats: SubjectPeerStats,
  threshold: number,
  lang: Language = 'ar'
): SubjectAiReport {
  const stdDev = calculateSubjectStdDev(subject);
  const polarization = calculatePolarizationIndex(stdDev);
  const reliability = getSampleReliability(subject.respondents, subject.enrolled, lang);
  const trendDelta = calculateTrendDelta(subject.termHistory);
  const topics = analyzeCommentsTopics(subject.comments).map((t) => ({
    ...t,
    label: tTopicLabel(t.id, t.label, lang),
  }));

  const courseTitle = tCourseName(subject.name, lang);
  const allQuestions = subject.sections.flatMap((s) => s.questions);
  const { best, worst } = getQuestionExtremes(allQuestions);
  const sortedSections = mergeSort(subject.sections, (a, b) => a.mean - b.mean);
  const weakestSection = sortedSections[0];
  const strongestSection = sortedSections[sortedSections.length - 1];

  const qaAgent = new QualityAssuranceAgent();
  qaAgent.perceive(peerStats.peers.length > 0 ? peerStats.peers : [subject]);
  const agentDecision = qaAgent.decide(subject, peerStats, threshold);
  const riskScore = agentDecision.utility;

  const riskTier: SubjectAiReport['riskTier'] =
    riskScore >= 60 ? 'high' : riskScore >= 35 ? 'medium' : 'low';

  const riskLabel =
    lang === 'en'
      ? riskTier === 'high'
        ? 'High'
        : riskTier === 'medium'
          ? 'Moderate'
          : 'Low'
      : riskTier === 'high'
        ? 'مرتفع'
        : riskTier === 'medium'
          ? 'متوسط'
          : 'منخفض';

  const strengths: string[] = [];
  if (strongestSection && strongestSection.mean >= 3.9) {
    const secName = tSectionName(strongestSection.id, strongestSection.name, lang);
    strengths.push(
      lang === 'en'
        ? `Strong performance in "${secName}" with a mean of ${formatScore(strongestSection.mean)} / 5.`
        : `تميّز محور «${secName}» بمتوسط ${formatScore(strongestSection.mean)} من 5.`
    );
  }
  if (best) {
    const qText = tQuestionText(best.text, lang);
    strengths.push(
      lang === 'en'
        ? `Highest student satisfaction on "${qText}" (${formatScore(best.mean)}).`
        : `أعلى مؤشر رضا في بند «${qText}» (${formatScore(best.mean)}).`
    );
  }
  if (trendDelta >= 0.15) {
    strengths.push(
      lang === 'en'
        ? `Positive term-over-term improvement of ${formatDelta(trendDelta)}.`
        : `تحسن إيجابي مقارنة بالفصل السابق بمقدار ${formatDelta(trendDelta)}.`
    );
  }
  if (reliability.level === 'high') {
    strengths.push(
      lang === 'en'
        ? `High response turnout (${reliability.rate}%) ensures reliable statistical findings.`
        : `نسبة مشاركة قوية (${reliability.rate}%) تمنح النتائج موثوقية عالية.`
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      lang === 'en'
        ? 'Overall evaluation remains stable with positive student feedback pockets.'
        : 'استقرار نسبي في التقييم العام مع وجود ردود إيجابية من بعض الطلاب.'
    );
  }

  const weaknesses: string[] = [];
  subject.sections
    .filter((sec) => sec.mean < threshold)
    .forEach((sec) => {
      const secName = tSectionName(sec.id, sec.name, lang);
      weaknesses.push(
        lang === 'en'
          ? `"${secName}" dropped to ${formatScore(sec.mean)} (below threshold ${threshold.toFixed(2)}).`
          : `انخفاض محور «${secName}» إلى ${formatScore(sec.mean)} (أقل من حد التنبيه ${threshold.toFixed(2)}).`
      );
    });
  if (worst && worst.mean < threshold) {
    const qText = tQuestionText(worst.text, lang);
    weaknesses.push(
      lang === 'en'
        ? `Lowest rated item is "${qText}" at ${formatScore(worst.mean)}.`
        : `أضعف بند تقييمي هو «${qText}» بمتوسط ${formatScore(worst.mean)}.`
    );
  }
  if (isHighPolarization(polarization)) {
    weaknesses.push(
      lang === 'en'
        ? `High opinion polarization detected (${polarization}%, σ = ${formatScore(stdDev)}).`
        : `تباين واستقطاب ملحوظ في آراء الطلاب (مؤشر التباين ${polarization}%، σ = ${formatScore(stdDev)}).`
    );
  }
  if (reliability.level === 'low') {
    weaknesses.push(
      lang === 'en'
        ? `Low sample representation (${reliability.rate}% of ${subject.enrolled} enrolled students).`
        : `ضعف تمثيل العينة (${reliability.rate}% فقط من إجمالي ${subject.enrolled} طالب).`
    );
  }
  if (trendDelta <= -0.15) {
    weaknesses.push(
      lang === 'en'
        ? `Performance declined by ${formatDelta(trendDelta)} compared to the previous term.`
        : `تراجع في التقييم بمقدار ${formatDelta(trendDelta)} عن الفصل السابق.`
    );
  }

  const rootCauses: string[] = [];
  topics.forEach((topic) => {
    if (topic.negativeCount > 0) {
      const relatedSection = subject.sections.find((s) => s.id === topic.id);
      if (relatedSection && relatedSection.mean < 3.85) {
        const secName = tSectionName(relatedSection.id, relatedSection.name, lang);
        rootCauses.push(
          lang === 'en'
            ? `Direct correlation between low "${secName}" score (${formatScore(relatedSection.mean)}) and ${topic.negativeCount} negative student comment(s) on "${topic.label}".`
            : `تطابق واضح بين انخفاض «${secName}» (${formatScore(relatedSection.mean)}) وتكرار شكاوى الطلاب حول «${topic.label}» (${topic.negativeCount} تعليق سلبي).`
        );
      } else {
        rootCauses.push(
          lang === 'en'
            ? `Detected ${topic.negativeCount} negative comment(s) concerning "${topic.label}" despite moderate overall score.`
            : `رصد ${topic.negativeCount} ملاحظة سلبية من الطلاب تتعلق بـ «${topic.label}» رغم تقارب المتوسط العام.`
        );
      }
    }
  });
  if (rootCauses.length === 0 && weakestSection) {
    const secName = tSectionName(weakestSection.id, weakestSection.name, lang);
    rootCauses.push(
      lang === 'en'
        ? `Primary improvement leverage lies in "${secName}" (${formatScore(weakestSection.mean)}).`
        : `الفرصة الرئيسية للتحسين تتركز في محور «${secName}» (${formatScore(weakestSection.mean)}) لرفع متوسط المادة.`
    );
  }

  const recommendedActions: SubjectAiReport['recommendedActions'] = [];
  sortedSections
    .filter((sec) => sec.mean < threshold + 0.25)
    .slice(0, 2)
    .forEach((sec) => {
      const tpl = ACTION_TEMPLATE_BY_SECTION[sec.id];
      if (tpl) {
        recommendedActions.push({
          title: lang === 'en' ? tpl.titleEn : tpl.titleAr,
          owner: lang === 'en' ? tpl.ownerEn : tpl.ownerAr,
          priority: sec.mean < threshold ? 'high' : 'medium',
        });
      }
    });

  if (reliability.level === 'low') {
    recommendedActions.push({
      title:
        lang === 'en'
          ? 'Launch targeted reminder campaign before survey close to exceed 50% turnout'
          : 'تفعيل حملة تذكير قبل إغلاق الاستبيان لرفع نسبة المشاركة فوق 50%',
      owner: lang === 'en' ? 'Faculty QA Coordinator' : 'وحدة ضمان الجودة بالكلية',
      priority: 'medium',
    });
  }

  if (recommendedActions.length === 0) {
    recommendedActions.push({
      title:
        lang === 'en'
          ? 'Document effective teaching practices and share across peer courses'
          : 'توثيق تجربة التدريس المتميزة وتعميم ممارساتها على المقررات النظيرة',
      owner: lang === 'en' ? 'Quality Assurance Unit' : 'وحدة ضمان الجودة',
      priority: 'low',
    });
  }

  const weakSecName = weakestSection
    ? tSectionName(weakestSection.id, weakestSection.name, lang)
    : lang === 'en'
      ? 'general dimensions'
      : 'المحاور العامة';

  const levelTitle = LEVELS_BY_LANG[lang][subject.level] ?? '';

  const executiveSummary =
    lang === 'en'
      ? subject.mean < threshold
        ? `"${courseTitle}" is flagged for urgent review with a mean of ${formatScore(subject.mean)} (Rank ${peerStats.rank} of ${peerStats.peers.length} in ${levelTitle}, Z-Score = ${formatDelta(peerStats.zScore)}). The main gap centers on "${weakSecName}".`
        : `"${courseTitle}" maintains solid standing at ${formatScore(subject.mean)} (Rank ${peerStats.rank} of ${peerStats.peers.length} in ${levelTitle}). ${
            weaknesses.length > 0
              ? 'Minor targeted observations warrant follow-up to sustain quality.'
              : 'Indicators support continuing the current instructional approach.'
          }`
      : subject.mean < threshold
        ? `تقع مادة «${courseTitle}» ضمن نطاق المراجعة العاجلة بمتوسط ${formatScore(
            subject.mean
          )} (الترتيب ${peerStats.rank} من ${peerStats.peers.length} في المستوى، Z-Score = ${formatDelta(
            peerStats.zScore
          )}). أبرز فجوة تتركز في «${weakSecName}».`
        : `تحقق مادة «${courseTitle}» أداءً مستقرًا بمتوسط ${formatScore(
            subject.mean
          )} (الترتيب ${peerStats.rank} من ${peerStats.peers.length} في ${levelTitle}). ${
            weaknesses.length > 0
              ? 'توجد بعض الملاحظات الفردية التي يوصى بمتابعتها للحفاظ على المستوى.'
              : 'توصي المؤشرات باستمرار النهج التدريسي الحالي.'
          }`;

  return {
    riskScore,
    riskLabel,
    riskTier,
    executiveSummary,
    strengths,
    weaknesses,
    rootCauses,
    recommendedActions,
    topics,
    reasoning: agentDecision.trace,
    plan: agentDecision.recommendedPlan,
    learning: agentDecision.learning,
  };
}

export interface UniversityInsights {
  overallMean: number;
  totalRespondents: number;
  alertedCount: number;
  topTopics: ReturnType<typeof analyzeCommentsTopics>;
  weakestSystemicSection: ReturnType<typeof getSystemicSectionStats>[number] | undefined;
  prioritySubjects: Subject[];
  executiveBullets: string[];
}

export function generateUniversityExecutiveInsights(
  subjects: Subject[],
  threshold: number,
  lang: Language = 'ar'
): UniversityInsights {
  const overallMean = calculateAverage(subjects.map((s) => s.mean));
  const totalRespondents = subjects.reduce((acc, s) => acc + s.respondents, 0);
  const sortedByMeanAsc = mergeSort(subjects, (a, b) => a.mean - b.mean);
  const belowCutoff = lowerBound(
    sortedByMeanAsc.map((s) => s.mean),
    threshold,
    (a, b) => a - b
  );
  const alertedSubjects = sortedByMeanAsc.slice(0, belowCutoff);

  const allComments = subjects.flatMap((s) => s.comments);
  const topTopics = analyzeCommentsTopics(allComments).map((t) => ({
    ...t,
    label: tTopicLabel(t.id, t.label, lang),
    sampleComments: t.sampleComments.map((c) => tCommentText(c, lang)),
  }));

  const systemicSections = getSystemicSectionStats(subjects, threshold).map((sec) => ({
    ...sec,
    name: tSectionName(sec.id, sec.name, lang),
  }));
  const weakestSystemicSection = systemicSections[0];

  const executiveBullets: string[] = [];

  if (lang === 'en') {
    executiveBullets.push(
      `Overall mean across ${subjects.length} accessible courses is ${formatScore(
        overallMean
      )} / 5 based on ${totalRespondents} student responses.`
    );
    if (alertedSubjects.length > 0) {
      const worst = alertedSubjects[0];
      executiveBullets.push(
        `${alertedSubjects.length} course(s) fall below the ${threshold.toFixed(
          2
        )} threshold; highest priority is "${tCourseName(worst?.name ?? '', lang)}" (${formatScore(
          worst?.mean ?? 0
        )}).`
      );
    } else {
      executiveBullets.push(
        `All accessible courses currently exceed the alert threshold (${threshold.toFixed(2)}).`
      );
    }
    if (weakestSystemicSection) {
      executiveBullets.push(
        `The weakest university-wide dimension is "${weakestSystemicSection.name}" with a mean of ${formatScore(
          weakestSystemicSection.mean
        )} (${weakestSystemicSection.belowThresholdCount} course(s) below threshold).`
      );
    }
    const topNegTopic = topTopics[0];
    if (topNegTopic && topNegTopic.negativeCount > 0) {
      executiveBullets.push(
        `The most frequent complaint theme in open comments is "${topNegTopic.label}" (${topNegTopic.negativeCount} negative mentions).`
      );
    }
  } else {
    executiveBullets.push(
      `المتوسط العام عبر ${subjects.length} مقررًا هو ${formatScore(
        overallMean
      )} من 5 بإجمالي ${totalRespondents} استجابة طلابية.`
    );
    if (alertedSubjects.length > 0) {
      const worst = alertedSubjects[0];
      executiveBullets.push(
        `تم رصد ${alertedSubjects.length} مقررًا دون حد التنبيه (${threshold.toFixed(
          2
        )})، أكثرها احتياجًا للتدخل السريع هو «${worst?.name ?? ''}» بمتوسط ${formatScore(
          worst?.mean ?? 0
        )}.`
      );
    } else {
      executiveBullets.push(
        `جميع المقررات المعروضة تتجاوز حد التنبيه الحالي (${threshold.toFixed(2)}) بنجاح.`
      );
    }
    if (weakestSystemicSection) {
      executiveBullets.push(
        `أكثر محور يشكّل تحديًا عامًا هو «${weakestSystemicSection.name}» بمتوسط ${formatScore(
          weakestSystemicSection.mean
        )} (${weakestSystemicSection.belowThresholdCount} مقررًا أقل من الحد).`
      );
    }
    const topNegTopic = topTopics[0];
    if (topNegTopic && topNegTopic.negativeCount > 0) {
      executiveBullets.push(
        `أكثر موضوع تكرر في الشكاوى المفتوحة هو «${topNegTopic.label}» بعدد ${topNegTopic.negativeCount} ملاحظة سلبية.`
      );
    }
  }

  return {
    overallMean,
    totalRespondents,
    alertedCount: alertedSubjects.length,
    topTopics,
    weakestSystemicSection,
    prioritySubjects: alertedSubjects.slice(0, 5),
    executiveBullets,
  };
}

/** Local bilingual question answering using rules, keyword matching, and survey metrics. */
export function answerQuestionLocally(
  rawQuestion: string,
  subjects: Subject[],
  threshold: number,
  lang: Language = 'ar'
): string {
  const qNorm = normalizeArabic(rawQuestion);
  const qLower = rawQuestion.toLowerCase();

  if (subjects.length === 0) {
    return lang === 'en'
      ? 'No courses are currently accessible under your active RBAC role.'
      : 'لا توجد مقررات متاحة حاليًا في نطاق صلاحيتك للإجابة عن الاستفسار.';
  }

  const insights = generateUniversityExecutiveInsights(subjects, threshold, lang);

  // 1) مطابقة مادة محددة بالعربية أو الإنجليزية (تطابق تام ثم تقريب عبر similarity n-grams)
  let matchedSubject: Subject | undefined = subjects.find((s) => {
    const arName = normalizeArabic(s.name);
    const enName = tCourseName(s.name, 'en').toLowerCase();
    return (
      (arName.length >= 4 && qNorm.includes(arName)) ||
      (enName.length >= 4 && qLower.includes(enName))
    );
  });
  let approxSimilarity = 0;

  if (!matchedSubject) {
    const arTokens = qNorm.split(/\s+/).filter(Boolean);
    const enTokens = qLower
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);

    const buildNgrams = (tokens: string[]): string[] => {
      const grams: string[] = [];
      for (let i = 0; i < tokens.length; i++) {
        for (let len = 1; len <= 4 && i + len <= tokens.length; len++) {
          const phrase = tokens.slice(i, i + len).join(' ');
          if (phrase.length >= 4) grams.push(phrase);
        }
      }
      return grams;
    };

    const arGrams = buildNgrams(arTokens);
    const enGrams = buildNgrams(enTokens);
    let bestScore = 0;
    let bestSubject: Subject | undefined;

    for (const candidate of subjects) {
      const targetAr = normalizeArabic(candidate.name);
      const targetEn = tCourseName(candidate.name, 'en').toLowerCase();

      for (const gram of arGrams) {
        const score = similarity(gram, targetAr);
        if (score > bestScore) {
          bestScore = score;
          bestSubject = candidate;
        }
      }
      for (const gram of enGrams) {
        const score = similarity(gram, targetEn);
        if (score > bestScore) {
          bestScore = score;
          bestSubject = candidate;
        }
      }
    }

    if (bestSubject && bestScore >= 0.75) {
      matchedSubject = bestSubject;
      approxSimilarity = bestScore;
    }
  }

  if (matchedSubject) {
    const peers = subjects.filter(
      (p) => p.college === matchedSubject.college && p.level === matchedSubject.level
    );
    const sorted = mergeSort(peers, (a, b) => b.mean - a.mean);
    const rank = sorted.findIndex((p) => p.id === matchedSubject.id) + 1;
    const avgLevel = calculateAverage(peers.map((p) => p.mean));
    const peerZScore = calculateZScore(matchedSubject.mean, peers.map((peer) => peer.mean));
    const report = analyzeSubjectWithAi(
      matchedSubject,
      {
        peers,
        levelAverage: avgLevel,
        rank,
        diffFromLevel: matchedSubject.mean - avgLevel,
        zScore: peerZScore,
      },
      threshold,
      lang
    );

    const courseName = tCourseName(matchedSubject.name, lang);
    const colName = getCollegeName(matchedSubject.college, lang);
    const lvlName = LEVELS_BY_LANG[lang][matchedSubject.level] ?? '';
    const instName = tInstructorName(matchedSubject.instructor, lang);
    const turnout = formatParticipationRate(matchedSubject.respondents, matchedSubject.enrolled);
    const approxNote =
      approxSimilarity > 0
        ? lang === 'en'
          ? `• _(Matched course name approximately: "${courseName}", ${Math.round(
              approxSimilarity * 100
            )}% similarity)_`
          : `• _(تمت مطابقة اسم المقرر تقريبًا: «${courseName}» بنسبة تشابه ${Math.round(
              approxSimilarity * 100
            )}%)_`
        : '';

    if (lang === 'en') {
      return [
        `📊 **Course Analysis: "${courseName}"** (${colName} · ${lvlName})`,
        approxNote,
        `• Overall Mean: **${formatScore(matchedSubject.mean)} / 5** | Instructor: ${instName}`,
        `• Turnout: **${turnout}** (${matchedSubject.respondents} of ${matchedSubject.enrolled ?? '—'})`,
        `• Academic Risk Score: **${report.riskLabel} (${report.riskScore}/100)**`,
        `• Peer Z-Score: **${peerZScore.toFixed(2)}**`,
        `• Diagnosis: ${report.executiveSummary}`,
        report.recommendedActions[0]
          ? `• Priority Action: ${report.recommendedActions[0].title}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      `📊 **تحليل مادة «${courseName}»** (${colName} · ${lvlName}):`,
      approxNote,
      `• المتوسط العام: **${formatScore(matchedSubject.mean)} / 5** | المحاضر: ${instName}`,
      `• نسبة المشاركة: **${turnout}** (${matchedSubject.respondents} من ${matchedSubject.enrolled ?? '—'})`,
      `• درجة المخاطرة الأكاديمية: **${report.riskLabel} (${report.riskScore}/100)**`,
      `• الدرجة المعيارية بين الأقران (Z): **${peerZScore.toFixed(2)}**`,
      `• التشخيص: ${report.executiveSummary}`,
      report.recommendedActions[0]
        ? `• التوصية الأساسية: ${report.recommendedActions[0].title}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  // 2) أضعف المواد / التنبيهات
  if (
    qNorm.includes('اضعف') ||
    qNorm.includes('تنبيه') ||
    qNorm.includes('منخفض') ||
    qNorm.includes('اسوا') ||
    qNorm.includes('خطر') ||
    qLower.includes('weak') ||
    qLower.includes('flagged') ||
    qLower.includes('alert') ||
    qLower.includes('lowest') ||
    qLower.includes('review')
  ) {
    if (insights.prioritySubjects.length === 0) {
      return lang === 'en'
        ? `✅ No courses currently fall below the alert threshold (${threshold.toFixed(2)}).`
        : `✅ لا توجد أي مواد أقل من حد التنبيه (${threshold.toFixed(2)}) ضمن البيانات الحالية.`;
    }
    const list = insights.prioritySubjects
      .map(
        (s, i) =>
          `${i + 1}. **${tCourseName(s.name, lang)}** (${getCollegeName(s.college, lang)}) — ${formatScore(
            s.mean
          )} | ${tInstructorName(s.instructor, lang)}`
      )
      .join('\n');

    return lang === 'en'
      ? `⚠️ **Flagged Courses Requiring Urgent Review (< ${threshold.toFixed(2)}):**\n${list}\n\nThe weakest systemic dimension overall is **"${
          insights.weakestSystemicSection?.name ?? 'N/A'
        }"**.`
      : `⚠️ **المواد الأكثر احتياجًا للمراجعة (أقل من ${threshold.toFixed(2)}):**\n${list}\n\nأكثر محور مسبب للانخفاض عمومًا هو **«${
          insights.weakestSystemicSection?.name ?? 'غير محدد'
        }»**.`;
  }

  // 3) أعلى المواد
  if (
    qNorm.includes('اعلي') ||
    qNorm.includes('افضل') ||
    qNorm.includes('ممتاز') ||
    qLower.includes('top') ||
    qLower.includes('best') ||
    qLower.includes('highest')
  ) {
    const top = topK(subjects, 5, (a, b) => b.mean - a.mean);
    const list = top
      .map(
        (s, i) =>
          `${i + 1}. **${tCourseName(s.name, lang)}** (${getCollegeName(s.college, lang)}) — **${formatScore(
            s.mean
          )} / 5**`
      )
      .join('\n');
    return lang === 'en'
      ? `🏆 **Top 5 Highest-Rated Courses:**\n${list}`
      : `🏆 **أعلى 5 مقررات تقييمًا حاليًا:**\n${list}`;
  }

  // 4) الشكاوى والموضوعات
  if (
    qNorm.includes('شكوي') ||
    qNorm.includes('شكاو') ||
    qNorm.includes('تعليق') ||
    qNorm.includes('مشكله') ||
    qNorm.includes('مشاكل') ||
    qNorm.includes('معمل') ||
    qNorm.includes('معامل') ||
    qNorm.includes('امتحان') ||
    qNorm.includes('كتاب') ||
    qLower.includes('complaint') ||
    qLower.includes('comment') ||
    qLower.includes('lab') ||
    qLower.includes('exam') ||
    qLower.includes('topic')
  ) {
    const topicLines = insights.topTopics
      .slice(0, 4)
      .map((t) =>
        lang === 'en'
          ? `• **${t.label}**: ${t.negativeCount} negative out of ${t.totalCount} total mentions${
              t.sampleComments[0] ? ` (e.g., "${t.sampleComments[0]}")` : ''
            }`
          : `• **${t.label}**: ${t.negativeCount} ملاحظة سلبية من أصل ${t.totalCount} إشارة${
              t.sampleComments[0] ? ` (مثال: «${t.sampleComments[0]}»)` : ''
            }`
      )
      .join('\n');

    return lang === 'en'
      ? `💬 **Open-Ended Comment Topic Analysis (${subjects.length} courses):**\n${
          topicLines || 'No recurring complaints detected.'
        }`
      : `💬 **تحليل موضوعات الردود المفتوحة عبر ${subjects.length} مقررًا:**\n${
          topicLines || 'لم تُرصد شكاوى متكررة.'
        }`;
  }

  // 5) خطط التحسين
  if (
    qNorm.includes('خطه') ||
    qNorm.includes('توصيه') ||
    qNorm.includes('توصيات') ||
    qNorm.includes('حل') ||
    qLower.includes('plan') ||
    qLower.includes('recommend') ||
    qLower.includes('improve')
  ) {
    if (lang === 'en') {
      const lines: string[] = ['🛠️ **Recommended Executive Action Plan:**'];
      if (insights.weakestSystemicSection) {
        const tpl = ACTION_TEMPLATE_BY_SECTION[insights.weakestSystemicSection.id];
        lines.push(
          `1. **University-Wide Priority**: Address "${insights.weakestSystemicSection.name}" (mean ${formatScore(
            insights.weakestSystemicSection.mean
          )}) — ${tpl?.titleEn ?? 'Comprehensive quality review'}.`
        );
      }
      if (insights.prioritySubjects[0]) {
        lines.push(
          `2. **Immediate Course Intervention**: Review "${tCourseName(
            insights.prioritySubjects[0].name,
            lang
          )}" and log corrective actions inside its course panel.`
        );
      }
      lines.push(
        '3. **Impact Tracking**: Monitor next semester progression in "Compare & Trends" to verify recovery above threshold.'
      );
      return lines.join('\n');
    }

    const lines: string[] = ['🛠️ **توصيات التحسين التنفيذية المقترحة:**'];
    if (insights.weakestSystemicSection) {
      const tpl = ACTION_TEMPLATE_BY_SECTION[insights.weakestSystemicSection.id];
      lines.push(
        `1. **أولوية على مستوى الجامعة**: معالجة محور «${insights.weakestSystemicSection.name}» (متوسط ${formatScore(
          insights.weakestSystemicSection.mean
        )}) عبر: ${tpl?.titleAr ?? 'خطة مراجعة شاملة'}.`
      );
    }
    if (insights.prioritySubjects[0]) {
      lines.push(
        `2. **تدخل فوري لمقرر «${insights.prioritySubjects[0].name}»**: مراجعة تقارير الأسئلة ذات التقييم المنخفض وبدء خطة متابعة من صفحة المادة.`
      );
    }
    lines.push(
      '3. **متابعة قياس الأثر**: مقارنة نتائج الفصل القادم عبر تبويب «مقارنة المواد» للتحقق من ارتفاع المتوسط فوق حد التنبيه.'
    );
    return lines.join('\n');
  }

  // 6) المشاركة والاستقطاب
  if (
    qNorm.includes('مشاركه') ||
    qNorm.includes('استقطاب') ||
    qNorm.includes('تباين') ||
    qNorm.includes('عينه') ||
    qLower.includes('turnout') ||
    qLower.includes('participation') ||
    qLower.includes('polar') ||
    qLower.includes('sample')
  ) {
    const lowParticipation = subjects.filter(
      (s) => (calcParticipationRate(s.respondents, s.enrolled) ?? 100) < 30
    );
    const highPolar = subjects.filter(
      (s) => calculatePolarizationIndex(calculateSubjectStdDev(s)) >= 55
    );

    if (lang === 'en') {
      return [
        '📈 **Statistical Reliability & Dispersion Metrics:**',
        `• Total Student Responses: **${insights.totalRespondents}**`,
        `• Low Turnout Courses (< 30%): **${lowParticipation.length}**${
          lowParticipation.length > 0
            ? ` (${lowParticipation.map((s) => tCourseName(s.name, lang)).join(', ')})`
            : ''
        }`,
        `• High Polarization Courses (≥ 55%): **${highPolar.length}**${
          highPolar.length > 0
            ? ` (${highPolar.map((s) => tCourseName(s.name, lang)).join(', ')})`
            : ''
        }`,
      ].join('\n');
    }

    return [
      `📈 **مؤشرات الموثوقية الإحصائية:**`,
      `• إجمالي الردود: **${insights.totalRespondents}** استجابة.`,
      `• مواد منخفضة المشاركة (< 30%): **${lowParticipation.length}**${
        lowParticipation.length > 0
          ? ` (${lowParticipation.map((s) => s.name).join('، ')})`
          : ''
      }.`,
      `• مواد ذات استقطاب حاد في الآراء (تباين ≥ 55%): **${highPolar.length}**${
        highPolar.length > 0 ? ` (${highPolar.map((s) => s.name).join('، ')})` : ''
      }.`,
    ].join('\n');
  }

  // 7) الملخص الافتراضي
  if (lang === 'en') {
    return [
      '🤖 **AI Executive Summary of Active Data:**',
      ...insights.executiveBullets.map((b) => `• ${b}`),
      '',
      'You can also ask about: "flagged courses", "top courses", "recurring complaints", "turnout & polarization", or mention any specific course title.',
    ].join('\n');
  }

  return [
    '🤖 **الملخص التنفيذي الذكي للبيانات الحالية:**',
    ...insights.executiveBullets.map((b) => `• ${b}`),
    '',
    'يمكنك أيضًا سؤالي عن: «أضعف المواد»، «أعلى المواد»، «أكثر الشكاوى تكرارًا»، «مؤشرات المشاركة والاستقطاب»، أو كتابة اسم مادة محددة.',
  ].join('\n');
}
