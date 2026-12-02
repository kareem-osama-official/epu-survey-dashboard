import { mergeSort } from '@/algorithms';
import { QUALITY_INTERVENTIONS, type SectionTargetId } from '@/data/interventions';
import type { Subject, SubjectPeerStats, TermScore } from '@/types/survey';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
  isHighPolarization,
} from '@/utils/statistics';
import {
  extractFacts,
  forwardChain,
  QUALITY_RULES,
  type Fact,
  type InferenceTraceStep,
} from './knowledgeBase';
import {
  aStar,
  createInitialPlannerState,
  SECTION_IDS,
  type PlannerResult,
} from './search/improvementPlanner';

export interface EnvironmentPropertySpec {
  id: string;
  dimensionAr: string;
  dimensionEn: string;
  classificationAr: string;
  classificationEn: string;
  reasonAr: string;
  reasonEn: string;
}

/**
 * @book AI Ch1 (AIP331 pp. 21–25) – Seven Task Environment Properties
 * @time O(1) specification constant
 * @space O(1)
 * تصنيف بيئة مهمة وكيل ضمان الجودة عبر الأبعاد السبعة المقررة في الفصل الأول.
 */
export const QA_ENVIRONMENT_PROPERTIES: readonly EnvironmentPropertySpec[] = [
  {
    id: 'observability',
    dimensionAr: 'قابلية الملاحظة',
    dimensionEn: 'Observability',
    classificationAr: 'مرئية جزئيًا (Partially Observable)',
    classificationEn: 'Partially Observable',
    reasonAr: 'مشاركة الطلاب جزئية وقد توجد عوامل صفّية غير مرصودة في الاستبيان.',
    reasonEn: 'Student turnout is partial and classroom nuances are not fully captured.',
  },
  {
    id: 'agents',
    dimensionAr: 'عدد الوكلاء',
    dimensionEn: 'Agent Count',
    classificationAr: 'وكيل منفرد (Single Agent)',
    classificationEn: 'Single Agent',
    reasonAr: 'وكيل جودة مركزي واحد يشخّص المقررات ويخطط للتدخلات داخل اللوحة.',
    reasonEn: 'One centralized QA agent evaluates courses and plans interventions.',
  },
  {
    id: 'determinism',
    dimensionAr: 'الحتمية',
    dimensionEn: 'Determinism',
    classificationAr: 'عشوائية / احتمالية (Stochastic)',
    classificationEn: 'Stochastic',
    reasonAr: 'درجات الطلاب وتعليقاتهم تتسم بالتباين والاستقطاب وعدم اليقين.',
    reasonEn: 'Student survey ratings and open feedback exhibit variance and uncertainty.',
  },
  {
    id: 'episodic',
    dimensionAr: 'الاعتمادية الزمنية',
    dimensionEn: 'Episodic vs Sequential',
    classificationAr: 'تسلسلية (Sequential)',
    classificationEn: 'Sequential',
    reasonAr: 'تدخلات الفصل الحالي تؤثر على تقييمات المقرر في الفصول القادمة (termHistory).',
    reasonEn: 'Current-term interventions impact student outcomes in future semesters.',
  },
  {
    id: 'dynamic',
    dimensionAr: 'ديناميكية البيئة',
    dimensionEn: 'Static vs Dynamic',
    classificationAr: 'شبه ديناميكية / ديناميكية (Semidynamic)',
    classificationEn: 'Semidynamic / Dynamic',
    reasonAr: 'الردود الحية من Google Forms وتتبع الفصول تتجدد أثناء تشغيل النظام.',
    reasonEn: 'Live Google Forms responses and thresholds can update over time.',
  },
  {
    id: 'discrete',
    dimensionAr: 'تقطّع الفضاء',
    dimensionEn: 'Discrete vs Continuous',
    classificationAr: 'متقطعة (Discrete)',
    classificationEn: 'Discrete',
    reasonAr: 'فضاء خطط التحسين يتكون من قائمة محددة من 12 تدخلاً و5 محاور تقييمية.',
    reasonEn: 'Planning operates over a finite catalog of 12 interventions and 5 sections.',
  },
  {
    id: 'known',
    dimensionAr: 'معرفة القوانين',
    dimensionEn: 'Known vs Unknown',
    classificationAr: 'معروفة القواعد (Known)',
    classificationEn: 'Known',
    reasonAr: 'تأثير كل تدخل وتكلفته بالساعات محددان سلفًا في نموذج الانتقال.',
    reasonEn: 'Action effects and hour costs are explicitly defined in the transition model.',
  },
] as const;

export interface LearningAgentFeedback {
  observedTransitions: number;
  criticVerdict: 'above_standard' | 'lagging_recovery' | 'stable' | 'baseline';
  criticNoteAr: string;
  criticNoteEn: string;
  topLearnedSection: SectionTargetId;
  learnedMultiplier: number;
  learningNoteAr: string;
  learningNoteEn: string;
  exploratoryActionAr: string;
  exploratoryActionEn: string;
}

export interface AgentDecision {
  facts: Fact[];
  derived: Fact[];
  trace: InferenceTraceStep[];
  utility: number;
  recommendedPlan: PlannerResult | null;
  learning: LearningAgentFeedback;
}

const SECTION_LABEL_AR: Record<SectionTargetId, string> = {
  course: 'محتوى المقرر',
  book: 'المرجع والكتاب',
  teach: 'أداء المحاضر',
  lab: 'المعامل والتطبيق',
  exam: 'الاختبارات والتقييم',
};

const SECTION_LABEL_EN: Record<SectionTargetId, string> = {
  course: 'Course Content',
  book: 'Textbook',
  teach: 'Instructor Delivery',
  lab: 'Labs & Practice',
  exam: 'Exams & Grading',
};

/**
 * @book AI Ch1 (AIP331 pp. 19–20) – Intelligent Agent PEAS Specification
 * @time O(1) specification constant
 * @space O(1)
 * مواصفات وكيل ضمان الجودة الذكي وفق إطار PEAS (الأداء، البيئة، المشغّلات، المستشعرات).
 */
export const QA_AGENT_PEAS = {
  performance: {
    ar: [
      'دقة رصد المقررات المتعثرة تحت حد الجودة',
      'تقليل ساعات التدخل اللازمة للوصول إلى الهدف (خطة A* المثلى)',
      'تفسير شفاف لسبب الخطورة عبر قواعد استنتاج قابلة للتتبع',
    ],
    en: [
      'Accuracy in flagging below-threshold courses',
      'Minimizing intervention hours required to meet threshold (optimal A* plan)',
      'Transparent rule-based reasoning trace explaining why a course is at risk',
    ],
  },
  environment: {
    ar: [
      'استبيانات التقييم الطلابية للكليات الخمس على مقياس ليكرت (1..5)',
      'التاريخ الزمني لتقييم كل مقرر عبر الفصول الدراسية',
      'تعليقات الطلاب المفتوحة وأداء أقران نفس المستوى',
    ],
    en: [
      'Student course-evaluation Likert surveys across 5 faculties (1..5 scale)',
      'Multi-term course rating trajectories across academic semesters',
      'Open-ended student comments and same-level peer statistics',
    ],
  },
  actuators: {
    ar: [
      'تنبيهات أولوية الجودة واستنتاج توصيات التدخل المناسبة',
      'توليد خطة تحسين زمنية مثلى بالساعات عبر A*',
      'تحديث لوحة المتابعة وتقارير PDF و Excel وخطط العمل',
    ],
    en: [
      'Quality alert flags and logical intervention recommendations',
      'Optimal time-budgeted improvement plan generated via A*',
      'Updating dashboard insights, PDF/Excel reports, and action plans',
    ],
  },
  sensors: {
    ar: [
      'ملفات Excel / CSV ونماذج Google Forms المربوطة حيًا',
      'نسبة المشاركة ودرجة التباين (StdDev) و Z-Score',
      'نصوص التعليقات المُحللة عبر محرك العربية والإنجليزية',
    ],
    en: [
      'Imported Excel / CSV sheets and live-synced Google Forms feeds',
      'Participation rate, standard deviation, polarization, and peer Z-Score',
      'Student comment corpus parsed by bilingual Arabic/EN NLP',
    ],
  },
} as const;

/**
 * @book AI Ch1 – Utility Function for Academic Risk
 * @time O(|Questions| + |Comments|)
 * @space O(1)
 * حساب درجة المخاطرة الكمية (Utility Score 5..98) لترتيب أولوية التدخل.
 */
export function computeCourseRiskUtility(
  subject: Subject,
  threshold: number
): number {
  const stdDev = calculateSubjectStdDev(subject);
  const polarization = calculatePolarizationIndex(stdDev);
  const reliability = getSampleReliability(subject.respondents, subject.enrolled);
  const trendDelta = calculateTrendDelta(subject.termHistory);

  let riskScore = 15;
  if (subject.mean < threshold) {
    riskScore += 35 + Math.round((threshold - subject.mean) * 25);
  }
  if (trendDelta <= -0.2) riskScore += 15;
  if (isHighPolarization(polarization)) riskScore += 15;
  if (reliability.level === 'low') riskScore += 10;

  const negRatio =
    subject.comments.length > 0
      ? subject.comments.filter((c) => c.tone === 'neg').length /
        subject.comments.length
      : 0;
  riskScore += Math.round(negRatio * 20);

  return Math.min(98, Math.max(5, riskScore));
}

/**
 * @book AI Ch1 (AIP331 pp. 8 & 30–39) – Model-Based + Goal-Based + Utility-Based + Learning Agent
 * @time O(|Rules| · |Facts|^k + A* search when below threshold)
 * @space O(|Courses| + |Facts| + search frontier)
 *
 * وكيل ضمان الجودة الذكي المتكامل (يجمع المستويات الأربعة بعد المنعكس البسيط):
 * - Model-based: يحتفظ بنموذج داخلي لتاريخ التقييم الفصلي لكل مقرر عبر الدورات.
 * - Goal-based: يخطط عبر خوارزمية A* لبلوغ حد الجودة المستهدف (threshold).
 * - Utility-based: يقيس درجة المنفعة/المخاطرة (riskScore) ويختار أقل خطة تكلفةً بالساعات.
 * - Learning Agent (Fig. 11 p.37): يضم الناقد (Critic) وعنصر التعلّم (Learning Element)
 *   ومولّد الاستكشاف (Problem Generator) لضبط أوزان فاعلية المحاور من سجل التحسن الفعلي.
 */
export class QualityAssuranceAgent {
  private readonly termHistoryModel = new Map<string, TermScore[]>();
  private readonly learnedMultipliers: Record<SectionTargetId, number> = {
    course: 1,
    book: 1,
    teach: 1,
    lab: 1,
    exam: 1,
  };
  private observedTransitions = 0;

  private learnFromSubjectHistory(subject: Subject): void {
    const history = subject.termHistory;
    if (history.length < 2) return;

    const weakestSec = subject.sections.reduce<SectionTargetId>((weakest, sec) => {
      if (!SECTION_IDS.includes(sec.id as SectionTargetId)) return weakest;
      const curWeak = subject.sections.find((s) => s.id === weakest);
      return !curWeak || sec.mean < curWeak.mean ? (sec.id as SectionTargetId) : weakest;
    }, 'teach');

    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1]!;
      const curr = history[i]!;
      const actualDelta = curr.mean - prev.mean;
      const expectedGain = prev.mean < 3.6 ? 0.15 : 0.0;
      const criticError = actualDelta - expectedGain;

      // Learning Element updates empirical leverage multiplier bounded in [0.80, 1.25]
      const updated = Math.min(
        1.25,
        Math.max(0.8, Number((this.learnedMultipliers[weakestSec] + criticError * 0.18).toFixed(3)))
      );
      this.learnedMultipliers[weakestSec] = updated;
      this.observedTransitions += 1;
    }
  }

  /**
   * @book AI Ch1 (AIP331 pp. 37–39) – Learning Element Weights Inspection
   * @time O(1)
   * @space O(1)
   * إرجاع مضاعفات الاستجابة المتعلّمة للمحاور الخمسة وعدد التحولات التاريخية المُلاحظة.
   */
  getLearningState(): {
    observedTransitions: number;
    sectionMultipliers: Record<SectionTargetId, number>;
  } {
    return {
      observedTransitions: this.observedTransitions,
      sectionMultipliers: { ...this.learnedMultipliers },
    };
  }

  /**
   * @book AI Ch1 – Agent Perception & Learning Step
   * @time O(|Subjects| · |Terms|)
   * @space O(|Subjects|)
   * تحديث النموذج الداخلي للوكيل بالسجل الفصلي لكل مقرر وتغذية عنصر التعلّم.
   */
  perceive(subjects: readonly Subject[]): void {
    this.observedTransitions = 0;
    for (const sec of SECTION_IDS) {
      this.learnedMultipliers[sec] = 1;
    }
    for (const subject of subjects) {
      this.termHistoryModel.set(subject.id, [...subject.termHistory]);
      this.learnFromSubjectHistory(subject);
    }
  }

  /**
   * @book AI Ch1 – Internal State Inspection
   * @time O(1)
   * @space O(1)
   * استرجاع التاريخ الزمني المحفوظ لمقرر معين من ذاكرة الوكيل الداخلية.
   */
  getTrackedHistory(subjectId: string): readonly TermScore[] {
    return this.termHistoryModel.get(subjectId) ?? [];
  }

  private evaluateLearningCycle(
    subject: Subject,
    threshold: number
  ): LearningAgentFeedback {
    const history = subject.termHistory;
    const latestDelta = calculateTrendDelta(history);
    const reliability = getSampleReliability(subject.respondents, subject.enrolled);

    let criticVerdict: LearningAgentFeedback['criticVerdict'] = 'baseline';
    let criticNoteAr = 'فصل تقييمي واحد فقط؛ يحتفظ الناقد بقراءة الأساس لقياس الأثر لاحقًا.';
    let criticNoteEn =
      'Single-term baseline recorded; Critic awaits next term to benchmark progress.';

    if (history.length >= 2) {
      const prevMean = history[history.length - 2]!.mean;
      const expectedStep = prevMean < threshold ? 0.15 : 0;
      if (latestDelta >= expectedStep + 0.05) {
        criticVerdict = 'above_standard';
        criticNoteAr = `الناقد (Critic): التحسن الفعلي (${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)}) يتجاوز معيار الأداء المتوقع (${expectedStep.toFixed(2)}).`;
        criticNoteEn = `Critic: Actual gain (${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)}) exceeds the target standard (${expectedStep.toFixed(2)}).`;
      } else if (prevMean < threshold && latestDelta < 0.05) {
        criticVerdict = 'lagging_recovery';
        criticNoteAr = `الناقد (Critic): تعافي المقرر أبطأ من المعيار المطلوب (${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)})، مما يستدعي تعديل أولوية التدخلات.`;
        criticNoteEn = `Critic: Recovery (${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)}) lags below benchmark; intervention leverage weights adjusted.`;
      } else {
        criticVerdict = 'stable';
        criticNoteAr = `الناقد (Critic): المسار متسق مع المعيار الفصلي بفارق ${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)}.`;
        criticNoteEn = `Critic: Trajectory aligns with term benchmark (${latestDelta >= 0 ? '+' : ''}${latestDelta.toFixed(2)}).`;
      }
    }

    let topSec: SectionTargetId = 'teach';
    let bestMult = -1;
    for (const sec of SECTION_IDS) {
      if (this.learnedMultipliers[sec] > bestMult) {
        bestMult = this.learnedMultipliers[sec];
        topSec = sec;
      }
    }

    const learningNoteAr = `عنصر التعلّم: استقرّ من ${this.observedTransitions} انتقال فصلي على أعلى معامل استجابة في محور «${SECTION_LABEL_AR[topSec]}» (×${bestMult.toFixed(2)}).`;
    const learningNoteEn = `Learning Element: Adapted across ${this.observedTransitions} term transition(s); highest empirical responsiveness in "${SECTION_LABEL_EN[topSec]}" (×${bestMult.toFixed(2)}).`;

    let exploratoryActionAr: string;
    let exploratoryActionEn: string;
    if (reliability.level === 'low') {
      exploratoryActionAr =
        'مولّد الاستكشاف: إطلاق تذكير تجريبي قبل المحاضرة لرفع المشاركة وكشف الفجوات غير المرصودة (معالجة الجزئية البيئية).';
      exploratoryActionEn =
        'Problem Generator: Run an in-class survey pilot to boost turnout and reduce partial observability.';
    } else {
      const sortedSecs = mergeSort(subject.sections, (a, b) => a.mean - b.mean);
      const secondWeakest = sortedSecs[1]?.id as SectionTargetId | undefined;
      const exploreTarget =
        secondWeakest && SECTION_IDS.includes(secondWeakest) ? secondWeakest : 'lab';
      exploratoryActionAr = `مولّد الاستكشاف: اختبار تدخل استكشافي مصغّر في محور «${SECTION_LABEL_AR[exploreTarget]}» بدل الاكتفاء بأضعف محور لجمع خبرة جديدة.`;
      exploratoryActionEn = `Problem Generator: Pilot an exploratory micro-intervention on "${SECTION_LABEL_EN[exploreTarget]}" beyond pure greedy exploitation to gather fresh evidence.`;
    }

    return {
      observedTransitions: this.observedTransitions,
      criticVerdict,
      criticNoteAr,
      criticNoteEn,
      topLearnedSection: topSec,
      learnedMultiplier: Number(bestMult.toFixed(2)),
      learningNoteAr,
      learningNoteEn,
      exploratoryActionAr,
      exploratoryActionEn,
    };
  }

  /**
   * @book AI Ch1, Ch2, Ch4 – Agent Decision Cycle (Extract → Forward Chain → Utility → A* Plan → Learning Feedback)
   * @time O(|Rules| · |Facts|^k + A*)
   * @space O(|Facts| + A* frontier)
   * تنفيذ دورة قرار الوكيل الكاملة: استخراج الحقائق، الاستنتاج الأمامي، حساب المخاطرة، التخطيط عبر A*، وتغذية وكيل التعلّم.
   */
  decide(
    subject: Subject,
    peers: SubjectPeerStats,
    threshold: number
  ): AgentDecision {
    const remembered = this.termHistoryModel.get(subject.id);
    const enrichedSubject: Subject =
      subject.termHistory.length > 0 || !remembered
        ? subject
        : { ...subject, termHistory: [...remembered] };

    if (!this.termHistoryModel.has(subject.id)) {
      this.termHistoryModel.set(subject.id, [...enrichedSubject.termHistory]);
      this.learnFromSubjectHistory(enrichedSubject);
    }

    const facts = extractFacts(enrichedSubject, peers, threshold);
    const { trace } = forwardChain(facts, QUALITY_RULES);
    const derived = trace.map((step) => step.derived);
    const utility = computeCourseRiskUtility(enrichedSubject, threshold);

    const recommendedPlan =
      enrichedSubject.mean < threshold
        ? aStar(
            createInitialPlannerState(enrichedSubject),
            QUALITY_INTERVENTIONS,
            threshold
          )
        : null;

    const learning = this.evaluateLearningCycle(enrichedSubject, threshold);

    return {
      facts,
      derived,
      trace,
      utility,
      recommendedPlan,
      learning,
    };
  }
}
