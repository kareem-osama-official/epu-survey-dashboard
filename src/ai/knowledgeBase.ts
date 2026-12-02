import { mergeSort } from '@/algorithms';
import type { Subject, SubjectPeerStats } from '@/types/survey';
import {
  calculatePolarizationIndex,
  calculateSubjectStdDev,
  calculateTrendDelta,
  getSampleReliability,
  isHighPolarization,
} from '@/utils/statistics';
import { analyzeCommentsTopics } from './arabicNlp';

/**
 * @book AI Ch2 – First-Order Predicate Calculus Knowledge Base
 * @time O(|Rules| · |Facts|^p) per forward-chaining pass
 * @space O(|Facts| + |Trace|)
 *
 * قاعدة المعرفة وقواعد الاستنتاج المنطقي (First-Order Definite Clauses):
 * R1:  LowMean(?x) ∧ Declining(?x)                  → HighRisk(?x)
 * R2:  LowMean(?x) ∧ BelowPeers(?x)                 → HighRisk(?x)
 * R3:  LowMean(?x) ∧ Polarized(?x)                  → HighRisk(?x)
 * R4:  NearThreshold(?x) ∧ Declining(?x)            → Watch(?x)
 * R5:  Polarized(?x) ∧ LowParticipation(?x)         → Unreliable(?x)
 * R6:  HighRisk(?x) ∧ WeakSection(?x, teach)        → Recommend(?x, teach)
 * R7:  HighRisk(?x) ∧ WeakSection(?x, lab)          → Recommend(?x, lab)
 * R8:  HighRisk(?x) ∧ WeakSection(?x, exam)         → Recommend(?x, exam)
 * R9:  HighRisk(?x) ∧ WeakSection(?x, book)         → Recommend(?x, book)
 * R10: HighRisk(?x) ∧ WeakSection(?x, course)       → Recommend(?x, course)
 * R11: Unreliable(?x)                               → Recommend(?x, increase_participation)
 * R12: Watch(?x) ∧ NegativeTopic(?x, ?topic)        → EscalateTopic(?x, ?topic)
 */

export interface Fact {
  predicate: string;
  args: string[];
}

export interface Rule {
  id: string;
  descriptionAr: string;
  descriptionEn: string;
  premises: Fact[];
  conclusion: Fact;
}

export type Bindings = Record<string, string>;

export interface InferenceTraceStep {
  ruleId: string;
  bindings: Bindings;
  derived: Fact;
}

export const QUALITY_RULES: readonly Rule[] = [
  {
    id: 'R1',
    descriptionAr: 'متوسط منخفض مع مسار تراجع عن الترم السابق يشير إلى مخاطرة أكاديمية عالية.',
    descriptionEn: 'Low mean combined with a declining trend triggers a HighRisk classification.',
    premises: [
      { predicate: 'LowMean', args: ['?x'] },
      { predicate: 'Declining', args: ['?x'] },
    ],
    conclusion: { predicate: 'HighRisk', args: ['?x'] },
  },
  {
    id: 'R2',
    descriptionAr: 'متوسط منخفض مع تأخر واضح عن أقران نفس المستوى (Z ≤ -1) يشير إلى مخاطرة عالية.',
    descriptionEn: 'Low mean combined with falling significantly below peer courses triggers HighRisk.',
    premises: [
      { predicate: 'LowMean', args: ['?x'] },
      { predicate: 'BelowPeers', args: ['?x'] },
    ],
    conclusion: { predicate: 'HighRisk', args: ['?x'] },
  },
  {
    id: 'R3',
    descriptionAr: 'متوسط منخفض مصحوب باستقطاب حاد في آراء الطلاب يصنف المقرر عالي المخاطرة.',
    descriptionEn: 'Low mean alongside high student opinion polarization triggers HighRisk.',
    premises: [
      { predicate: 'LowMean', args: ['?x'] },
      { predicate: 'Polarized', args: ['?x'] },
    ],
    conclusion: { predicate: 'HighRisk', args: ['?x'] },
  },
  {
    id: 'R4',
    descriptionAr: 'اقتراب المتوسط من حد التنبيه مع اتجاه متراجع يضع المقرر تحت المراقبة المبكرة.',
    descriptionEn: 'A mean near threshold with a declining trajectory places the course under Watch.',
    premises: [
      { predicate: 'NearThreshold', args: ['?x'] },
      { predicate: 'Declining', args: ['?x'] },
    ],
    conclusion: { predicate: 'Watch', args: ['?x'] },
  },
  {
    id: 'R5',
    descriptionAr: 'اجتماع التباين العالي مع انخفاض المشاركة يجعل العينة غير موثوقة إحصائيًا.',
    descriptionEn: 'High polarization paired with low turnout marks the survey sample Unreliable.',
    premises: [
      { predicate: 'Polarized', args: ['?x'] },
      { predicate: 'LowParticipation', args: ['?x'] },
    ],
    conclusion: { predicate: 'Unreliable', args: ['?x'] },
  },
  {
    id: 'R6',
    descriptionAr: 'مقرر عالي المخاطرة وضعفه الرئيسي في أداء المحاضر يتطلب تدخلاً تعليميًا مباشرًا.',
    descriptionEn: 'HighRisk course with weak instructor section recommends targeted teaching intervention.',
    premises: [
      { predicate: 'HighRisk', args: ['?x'] },
      { predicate: 'WeakSection', args: ['?x', 'teach'] },
    ],
    conclusion: { predicate: 'Recommend', args: ['?x', 'teach'] },
  },
  {
    id: 'R7',
    descriptionAr: 'مقرر عالي المخاطرة مع ضعف المعامل يستوجب دعم التطبيق العملي وتجهيز المعمل.',
    descriptionEn: 'HighRisk course with weak lab section recommends laboratory improvement actions.',
    premises: [
      { predicate: 'HighRisk', args: ['?x'] },
      { predicate: 'WeakSection', args: ['?x', 'lab'] },
    ],
    conclusion: { predicate: 'Recommend', args: ['?x', 'lab'] },
  },
  {
    id: 'R8',
    descriptionAr: 'مقرر عالي المخاطرة مع ضعف التقييم والامتحانات يستوجب مراجعة نماذج الاختبار والتغذية الراجعة.',
    descriptionEn: 'HighRisk course with weak exam section recommends assessment & rubric intervention.',
    premises: [
      { predicate: 'HighRisk', args: ['?x'] },
      { predicate: 'WeakSection', args: ['?x', 'exam'] },
    ],
    conclusion: { predicate: 'Recommend', args: ['?x', 'exam'] },
  },
  {
    id: 'R9',
    descriptionAr: 'مقرر عالي المخاطرة مع ضعف الكتاب والمراجع يستوجب تحديث المراجع وإتاحة ملخصات معتمدة.',
    descriptionEn: 'HighRisk course with weak textbook section recommends updating course references.',
    premises: [
      { predicate: 'HighRisk', args: ['?x'] },
      { predicate: 'WeakSection', args: ['?x', 'book'] },
    ],
    conclusion: { predicate: 'Recommend', args: ['?x', 'book'] },
  },
  {
    id: 'R10',
    descriptionAr: 'مقرر عالي المخاطرة مع ضعف المحتوى يستوجب تحديث التوصيف وربط المادة بسوق العمل.',
    descriptionEn: 'HighRisk course with weak content section recommends syllabus alignment updates.',
    premises: [
      { predicate: 'HighRisk', args: ['?x'] },
      { predicate: 'WeakSection', args: ['?x', 'course'] },
    ],
    conclusion: { predicate: 'Recommend', args: ['?x', 'course'] },
  },
  {
    id: 'R11',
    descriptionAr: 'ضعف موثوقية العينة يستدعي توصية مباشرة برفع نسبة مشاركة الطلاب في الاستبيان.',
    descriptionEn: 'Unreliable sample triggers a direct recommendation to boost student turnout.',
    premises: [{ predicate: 'Unreliable', args: ['?x'] }],
    conclusion: { predicate: 'Recommend', args: ['?x', 'increase_participation'] },
  },
  {
    id: 'R12',
    descriptionAr: 'مقرر تحت المراقبة مع تكرار شكاوى سلبية في موضوع محدد يستدعي تصعيد المتابعة.',
    descriptionEn: 'Course on Watch with repeated negative complaints triggers topic escalation.',
    premises: [
      { predicate: 'Watch', args: ['?x'] },
      { predicate: 'NegativeTopic', args: ['?x', '?topic'] },
    ],
    conclusion: { predicate: 'EscalateTopic', args: ['?x', '?topic'] },
  },
];

function isVariable(token: string): boolean {
  return token.startsWith('?');
}

export function factKey(fact: Fact): string {
  return `${fact.predicate}(${fact.args.join(', ')})`;
}

function substituteFact(fact: Fact, bindings: Bindings): Fact {
  return {
    predicate: fact.predicate,
    args: fact.args.map((arg) => (isVariable(arg) ? (bindings[arg] ?? arg) : arg)),
  };
}

/**
 * @book AI Ch2 – First-Order Unification
 * @time O(|args|)
 * @space O(|bindings|)
 * توحيد نمط منطقي يحتوي متغيرات (?x) مع حقيقة أرضية وفق الارتباطات الحالية.
 */
export function unify(
  pattern: Fact,
  fact: Fact,
  bindings: Bindings = {}
): Bindings | null {
  if (pattern.predicate !== fact.predicate) return null;
  if (pattern.args.length !== fact.args.length) return null;

  const next: Bindings = { ...bindings };

  for (let i = 0; i < pattern.args.length; i++) {
    const pArg = pattern.args[i] as string;
    const fArg = fact.args[i] as string;

    if (isVariable(pArg)) {
      const bound = next[pArg];
      if (bound !== undefined) {
        if (bound !== fArg) return null;
      } else {
        next[pArg] = fArg;
      }
    } else if (isVariable(fArg)) {
      const bound = next[fArg];
      if (bound !== undefined) {
        if (bound !== pArg) return null;
      } else {
        next[fArg] = pArg;
      }
    } else if (pArg !== fArg) {
      return null;
    }
  }

  return next;
}

function matchPremises(
  premises: readonly Fact[],
  facts: readonly Fact[],
  index: number,
  bindings: Bindings,
  results: Bindings[]
): void {
  if (index >= premises.length) {
    results.push(bindings);
    return;
  }

  const pattern = premises[index] as Fact;
  for (const fact of facts) {
    const unified = unify(pattern, fact, bindings);
    if (unified !== null) {
      matchPremises(premises, facts, index + 1, unified, results);
    }
  }
}

/**
 * @book AI Ch2 – Forward Chaining (Modus Ponens)
 * @time O(|Rules| · |Facts|^k) until fixed point
 * @space O(|Facts| + |Trace|)
 * محرك استدلال أمامي يطبق قاعدة Modus Ponens تكراريًا حتى الوصول لنقطة الثبات دون تكرار الحقائق.
 */
export function forwardChain(
  initialFacts: readonly Fact[],
  rules: readonly Rule[]
): { facts: Fact[]; trace: InferenceTraceStep[] } {
  const known: Fact[] = [];
  const seen = new Set<string>();
  const trace: InferenceTraceStep[] = [];

  for (const fact of initialFacts) {
    const key = factKey(fact);
    if (!seen.has(key)) {
      seen.add(key);
      known.push(fact);
    }
  }

  let added = true;
  while (added) {
    added = false;
    const snapshot = [...known];

    for (const rule of rules) {
      const allBindings: Bindings[] = [];
      matchPremises(rule.premises, snapshot, 0, {}, allBindings);

      for (const bindings of allBindings) {
        const derived = substituteFact(rule.conclusion, bindings);
        const key = factKey(derived);
        if (!seen.has(key)) {
          seen.add(key);
          known.push(derived);
          trace.push({
            ruleId: rule.id,
            bindings,
            derived,
          });
          added = true;
        }
      }
    }
  }

  return { facts: known, trace };
}

/**
 * @book AI Ch2 – Ground Fact Extraction from Survey Statistics
 * @time O(S log S + C) for section sorting and comment topic scan
 * @space O(S + T)
 * تحويل المؤشرات الإحصائية ونصوص تعليقات المقرر إلى حقائق منطقية أولية لقاعدة المعرفة.
 */
export function extractFacts(
  subject: Subject,
  peers: SubjectPeerStats,
  threshold: number
): Fact[] {
  const facts: Fact[] = [];
  const x = subject.id;
  const trendDelta = calculateTrendDelta(subject.termHistory);
  const stdDev = calculateSubjectStdDev(subject);
  const polarization = calculatePolarizationIndex(stdDev);
  const reliability = getSampleReliability(subject.respondents, subject.enrolled);
  const topics = analyzeCommentsTopics(subject.comments);

  if (subject.mean < threshold) {
    facts.push({ predicate: 'LowMean', args: [x] });
  } else if (subject.mean <= threshold + 0.2) {
    facts.push({ predicate: 'NearThreshold', args: [x] });
  }

  if (trendDelta <= -0.2) {
    facts.push({ predicate: 'Declining', args: [x] });
  } else if (trendDelta >= 0.15) {
    facts.push({ predicate: 'Improving', args: [x] });
  }

  if (isHighPolarization(polarization)) {
    facts.push({ predicate: 'Polarized', args: [x] });
  }

  if (reliability.level === 'low') {
    facts.push({ predicate: 'LowParticipation', args: [x] });
  }

  if (peers.zScore <= -1) {
    facts.push({ predicate: 'BelowPeers', args: [x] });
  }

  const weakSectionIds = new Set<string>();
  const sortedSections = mergeSort(subject.sections, (a, b) => a.mean - b.mean);
  const lowestSection = sortedSections[0];
  if (lowestSection) {
    weakSectionIds.add(lowestSection.id);
  }
  for (const sec of subject.sections) {
    if (sec.mean < threshold) {
      weakSectionIds.add(sec.id);
    }
  }
  for (const sectionId of weakSectionIds) {
    facts.push({ predicate: 'WeakSection', args: [x, sectionId] });
  }

  for (const topic of topics) {
    if (topic.negativeCount >= 2) {
      facts.push({ predicate: 'NegativeTopic', args: [x, topic.id] });
    }
  }

  return facts;
}
