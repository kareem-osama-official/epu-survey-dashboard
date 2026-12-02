import { describe, expect, it } from 'vitest';
import { binarySearch, mergeSort } from '@/algorithms';
import {
  QA_AGENT_PEAS,
  QA_ENVIRONMENT_PROPERTIES,
  QualityAssuranceAgent,
} from '@/ai/agent';
import { analyzeSubjectWithAi, answerQuestionLocally } from '@/ai/analyticsEngine';
import {
  factKey,
  forwardChain,
  QUALITY_RULES,
  unify,
  type Fact,
  type Rule,
} from '@/ai/knowledgeBase';
import {
  aStar,
  bfs,
  courseMean,
  dfs,
  greedyBestFirst,
  improvementHeuristic,
  runAllPlanners,
  uniformCostSearch,
  type PlannerState,
} from '@/ai/search/improvementPlanner';
import { QUALITY_INTERVENTIONS } from '@/data/interventions';
import { DEMO_SUBJECTS } from '@/data/mockSubjects';
import {
  clusterCollegeCourses,
  countBelowThresholdViaBinarySearch,
  countExcellentCoursesViaBinarySearch,
  findNearestReferenceCourse,
  getCoursePercentileRank,
  getSubjectPeerStats,
} from '@/utils/surveyHelpers';

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Phase 2 — قاعدة المعرفة والتوحيد والاستنتاج الأمامي (KB & Modus Ponens)', () => {
  it('ينفذ unify التوحيد مع المتغيرات والثوابت ويرفض عدم التطابق', () => {
    expect(
      unify({ predicate: 'LowMean', args: ['?x'] }, { predicate: 'LowMean', args: ['s5'] })
    ).toEqual({ '?x': 's5' });

    expect(
      unify(
        { predicate: 'WeakSection', args: ['?x', 'teach'] },
        { predicate: 'WeakSection', args: ['s5', 'teach'] },
        { '?x': 's5' }
      )
    ).toEqual({ '?x': 's5' });

    expect(
      unify(
        { predicate: 'WeakSection', args: ['?x', 'teach'] },
        { predicate: 'WeakSection', args: ['s9', 'teach'] },
        { '?x': 's5' }
      )
    ).toBeNull();

    expect(
      unify({ predicate: 'LowMean', args: ['?x'] }, { predicate: 'Declining', args: ['s5'] })
    ).toBeNull();
  });

  it('يصل forwardChain لنقطة الثبات ويشتق حقيقة من العمق الثاني دون تكرار', () => {
    const initialFacts: Fact[] = [
      { predicate: 'LowMean', args: ['c1'] },
      { predicate: 'Declining', args: ['c1'] },
      { predicate: 'BelowPeers', args: ['c1'] },
      { predicate: 'WeakSection', args: ['c1', 'teach'] },
      // تكرار مقصود لاختبار منع التكرار
      { predicate: 'LowMean', args: ['c1'] },
    ];

    const res = forwardChain(initialFacts, QUALITY_RULES);
    const keys = res.facts.map(factKey);

    expect(new Set(keys).size).toBe(keys.length);
    // العمق 1
    expect(keys).toContain('HighRisk(c1)');
    // العمق 2 (يتطلب HighRisk المشتقة + WeakSection)
    expect(keys).toContain('Recommend(c1, teach)');

    const recommendStep = res.trace.find(
      (step) => factKey(step.derived) === 'Recommend(c1, teach)'
    );
    expect(recommendStep?.ruleId).toBe('R6');

    const customChain: Rule[] = [...QUALITY_RULES];
    const secondRun = forwardChain(res.facts, customChain);
    expect(secondRun.trace).toHaveLength(0);
  });
});

describe('Phase 2 — خوارزميات التخطيط والبحث الاستدلالي (BFS, DFS, UCS, Greedy, A*)', () => {
  it('تطابق تكلفة A* التكلفة المثلى لـ UCS في 30 مقررًا عشوائيًا وتكون دالة الاستدلال مقبولة دائمًا', () => {
    const rng = makeRng(202611);
    const threshold = 3.5;

    for (let trial = 0; trial < 30; trial++) {
      const state: PlannerState = {
        sectionMeans: {
          course: Number((2.95 + rng() * 0.5).toFixed(2)),
          book: Number((2.95 + rng() * 0.5).toFixed(2)),
          teach: Number((2.95 + rng() * 0.5).toFixed(2)),
          lab: Number((2.95 + rng() * 0.5).toFixed(2)),
          exam: Number((2.95 + rng() * 0.5).toFixed(2)),
        },
        applied: [],
      };

      expect(courseMean(state)).toBeLessThan(threshold);

      const ucsRes = uniformCostSearch(state, QUALITY_INTERVENTIONS, threshold);
      const aStarRes = aStar(state, QUALITY_INTERVENTIONS, threshold);
      const h0 = improvementHeuristic(state, QUALITY_INTERVENTIONS, threshold);

      expect(ucsRes.found).toBe(true);
      expect(aStarRes.found).toBe(true);
      expect(aStarRes.finalMean).toBeGreaterThanOrEqual(threshold);
      expect(aStarRes.totalCost).toBe(ucsRes.totalCost);
      expect(aStarRes.nodesExpanded).toBeLessThanOrEqual(ucsRes.nodesExpanded);
      expect(h0).toBeLessThanOrEqual(ucsRes.totalCost + 1e-9);

      // التحقق من شرط الاتساق Consistency لخوارزمية A* Graph Search: h(A) - h(B) <= g(A -> B)
      for (const action of QUALITY_INTERVENTIONS) {
        const nextMeanSec = Math.min(5, state.sectionMeans[action.targetSection] + action.effect);
        const childState: PlannerState = {
          sectionMeans: {
            ...state.sectionMeans,
            [action.targetSection]: nextMeanSec,
          },
          applied: [...state.applied, action.id].sort(),
        };
        const hChild = improvementHeuristic(childState, QUALITY_INTERVENTIONS, threshold);
        if (Number.isFinite(h0) && Number.isFinite(hChild)) {
          expect(h0 - hChild).toBeLessThanOrEqual(action.costHours + 1e-9);
        }
      }
    }
  });

  it('ترجع جميع الخوارزميات الخمس found:false عند استحالة بلوغ الهدف', () => {
    const impossibleState: PlannerState = {
      sectionMeans: {
        course: 1.0,
        book: 1.0,
        teach: 1.0,
        lab: 1.0,
        exam: 1.0,
      },
      applied: [],
    };

    const results = runAllPlanners(impossibleState, QUALITY_INTERVENTIONS, 4.9);
    expect(results).toHaveLength(5);
    results.forEach((res) => {
      expect(res.found).toBe(false);
      expect(res.finalMean).toBeLessThan(4.9);
    });

    expect(bfs(impossibleState, QUALITY_INTERVENTIONS, 4.9).found).toBe(false);
    expect(dfs(impossibleState, QUALITY_INTERVENTIONS, 4.9).found).toBe(false);
    expect(greedyBestFirst(impossibleState, QUALITY_INTERVENTIONS, 4.9).found).toBe(
      false
    );
  });

  it('يعمل QualityAssuranceAgent وفق PEAS والنموذج الداخلي ويخطط عبر A* للمقررات المنخفضة', () => {
    expect(QA_AGENT_PEAS.performance.ar.length).toBeGreaterThan(0);
    expect(QA_AGENT_PEAS.sensors.en.length).toBeGreaterThan(0);
    expect(QA_ENVIRONMENT_PROPERTIES).toHaveLength(7);

    const agent = new QualityAssuranceAgent();
    agent.perceive(DEMO_SUBJECTS);

    const weakCourse = DEMO_SUBJECTS.find((s) => s.mean < 3.5) ?? DEMO_SUBJECTS[0]!;
    const peers = getSubjectPeerStats(DEMO_SUBJECTS, weakCourse);
    const decision = agent.decide(weakCourse, peers, 3.5);

    expect(agent.getTrackedHistory(weakCourse.id).length).toBe(
      weakCourse.termHistory.length
    );
    expect(agent.getLearningState().observedTransitions).toBeGreaterThan(0);
    expect(decision.facts.length).toBeGreaterThan(0);
    expect(decision.utility).toBeGreaterThan(0);
    expect(decision.recommendedPlan).not.toBeNull();
    expect(decision.recommendedPlan?.algorithm).toBe('astar');
    expect(decision.learning.observedTransitions).toBeGreaterThan(0);
    expect(decision.learning.criticNoteAr.length).toBeGreaterThan(0);
    expect(decision.learning.exploratoryActionEn.length).toBeGreaterThan(0);
  });

  it('يدمج التحليل التفسيري و A* في SubjectAiReport ويطابق أسماء المقررات تقريبيًا بمسافة التحرير', () => {
    const weakCourse = DEMO_SUBJECTS.find((s) => s.mean < 3.5) ?? DEMO_SUBJECTS[0]!;
    const peers = getSubjectPeerStats(DEMO_SUBJECTS, weakCourse);
    const report = analyzeSubjectWithAi(weakCourse, peers, 3.5, 'ar');

    expect(Array.isArray(report.reasoning)).toBe(true);
    expect(report.plan?.algorithm).toBe('astar');
    expect(report.learning.observedTransitions).toBeGreaterThan(0);

    // مطابقة تقريبية باسم إنجليزي به خطأ إملائي بسيط (similarity >= 0.75)
    const fuzzyEn = answerQuestionLocally(
      'How is Artificail Inteligence doing?',
      DEMO_SUBJECTS,
      3.5,
      'en'
    );
    expect(fuzzyEn).toContain('Artificial Intelligence');
    expect(fuzzyEn.toLowerCase()).toContain('approximately');

    // عدد المقررات تحت الحد عبر lowerBound يتطابق مع filter
    expect(countBelowThresholdViaBinarySearch(DEMO_SUBJECTS, 3.5)).toBe(
      DEMO_SUBJECTS.filter((s) => s.mean < 3.5).length
    );

    // مؤشر المقررات المتميزة (>= 4.5) عبر quickSort + upperBound
    expect(countExcellentCoursesViaBinarySearch(DEMO_SUBJECTS, 4.5)).toBe(
      DEMO_SUBJECTS.filter((s) => s.mean >= 4.5).length
    );

    expect(getCoursePercentileRank([3.0, 3.5, 4.0, 4.5, 5.0], 5.0)).toBe(100);

    // البحث الثنائي بالمعرف
    const byIdSorted = mergeSort(DEMO_SUBJECTS, (a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    );
    const foundIdx = binarySearch(byIdSorted, { id: 's14' } as (typeof DEMO_SUBJECTS)[0], (a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    );
    expect(byIdSorted[foundIdx]?.id).toBe('s14');

    // عنقدة MST + المقرر المرجعي عبر ديكسترا لكلية الحاسبات
    const csCourses = DEMO_SUBJECTS.filter((s) => s.college === 'cs');
    const clusters = clusterCollegeCourses(csCourses, 3);
    expect(clusters).toHaveLength(3);
    expect(clusters.reduce((sum, c) => sum + c.members.length, 0)).toBe(
      csCourses.length
    );

    const refMatch = findNearestReferenceCourse(csCourses, 's14', 3.5);
    expect(refMatch).not.toBeNull();
    expect(refMatch!.subject.id).not.toBe('s14');
    expect(refMatch!.subject.mean).toBeGreaterThanOrEqual(3.8);
  });
});
