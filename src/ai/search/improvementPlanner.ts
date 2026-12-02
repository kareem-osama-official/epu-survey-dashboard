import { BinaryHeap, lowerBound, measure } from '@/algorithms';
import type { Intervention, SectionTargetId } from '@/data/interventions';
import type { Subject } from '@/types/survey';

/**
 * ============================================================================
 * State-Space Search Formulation (AI Ch3 & Ch4 – Course Quality Improvement)
 * ============================================================================
 * - State: { sectionMeans: Record<SectionTargetId, number>; applied: string[] (sorted intervention ids) }
 * - Initial State: Subject section means mapped onto the 5 sections (any omitted section defaults to subject.mean so courseMean stays unchanged).
 * - Actions: Unapplied interventions i in Catalog where nextApplied = mergeSort([...applied, i.id]).
 * - Transition Model (Result): sectionMeans[i.targetSection] = min(5, sectionMeans[i.targetSection] + i.effect).
 * - Goal Test: courseMean(state) >= threshold, where courseMean(s) = average of the 5 sections.
 * - Step / Path Cost: g(n) = sum of costHours of applied interventions.
 *
 * Admissibility & Consistency Proofs for h(n) (AIP331 Ch3 p.85, Ch4 p.89 & p.107):
 * - Heuristic: h(n) = max(0, threshold - courseMean(n)) / bestRate
 *   where bestRate = max over remaining unapplied interventions of (effect / 5) / costHours.
 * - Admissibility — h(n) <= h*(n): Because each action increases at most one of the 5 sections
 *   by at most `effect` (capped at 5), its contribution to `courseMean` is at most `effect / 5`.
 *   Therefore no remaining intervention can raise `courseMean` faster than `bestRate` per hour,
 *   so reaching `threshold` requires at least `gap / bestRate` hours (never overestimates).
 * - Consistency (Monotonicity) for A* Graph Search — h(A) - h(B) <= g(A -> B):
 *   Stepping from state A to child B applies an action with cost c = g(A -> B), leaving a strictly
 *   smaller remaining set in B, so `bestRate(B) <= bestRate(A)`. Furthermore, the mean increase
 *   satisfies delta = courseMean(B) - courseMean(A) <= bestRate(A) * c. Because gap(A) - gap(B) <= delta
 *   and gap(B) / bestRate(B) >= gap(B) / bestRate(A), we obtain:
 *   h(A) - h(B) <= (gap(A) - gap(B)) / bestRate(A) <= delta / bestRate(A) <= c = g(A -> B).
 * ============================================================================
 */

export const SECTION_IDS: readonly SectionTargetId[] = [
  'course',
  'book',
  'teach',
  'lab',
  'exam',
];

export interface PlannerState {
  sectionMeans: Record<SectionTargetId, number>;
  applied: string[];
}

export type PlannerAlgorithmName =
  | 'bfs'
  | 'dfs'
  | 'ucs'
  | 'greedy'
  | 'astar';

export interface PlannerResult {
  algorithm: PlannerAlgorithmName;
  found: boolean;
  plan: Intervention[];
  totalCost: number;
  finalMean: number;
  nodesExpanded: number;
  maxFrontier: number;
  ms: number;
}

interface SearchNode {
  state: PlannerState;
  plan: Intervention[];
  cost: number;
  priority: number;
}

const compareStrings = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * @book AI Ch3 – Initial State Construction
 * @time O(1)
 * @space O(1)
 * تحويل بيانات المقرر إلى حالة بحث مبدئية تضم متوسطات المحاور الخمسة.
 */
export function createInitialPlannerState(subject: Subject): PlannerState {
  const sectionMeans: Record<SectionTargetId, number> = {
    course: subject.mean,
    book: subject.mean,
    teach: subject.mean,
    lab: subject.mean,
    exam: subject.mean,
  };

  for (const sec of subject.sections) {
    if (SECTION_IDS.includes(sec.id as SectionTargetId)) {
      sectionMeans[sec.id as SectionTargetId] = sec.mean;
    }
  }

  return { sectionMeans, applied: [] };
}

/**
 * @book AI Ch3 – Course Mean Evaluation Function
 * @time O(1)
 * @space O(1)
 * حساب المتوسط العام للحالة عبر متوسط المحاور الأكاديمية الخمسة.
 */
export function courseMean(state: PlannerState): number {
  let sum = 0;
  for (const id of SECTION_IDS) {
    sum += state.sectionMeans[id] ?? 0;
  }
  return sum / SECTION_IDS.length;
}

function stateKey(state: PlannerState): string {
  return state.applied.join(',');
}

function applyIntervention(
  state: PlannerState,
  intervention: Intervention
): PlannerState {
  const prev = state.sectionMeans[intervention.targetSection] ?? 0;
  const nextMeans: Record<SectionTargetId, number> = {
    ...state.sectionMeans,
    [intervention.targetSection]: Math.min(5, prev + intervention.effect),
  };

  // state.applied مرتبة بالفعل، لذا ندرج المعرف الجديد في موضعه الصحيح عبر lowerBound في O(log k)
  const insertAt = lowerBound(state.applied, intervention.id, compareStrings);
  const nextApplied = [
    ...state.applied.slice(0, insertAt),
    intervention.id,
    ...state.applied.slice(insertAt),
  ];

  return {
    sectionMeans: nextMeans,
    applied: nextApplied,
  };
}

function remainingInterventions(
  state: PlannerState,
  interventions: readonly Intervention[]
): Intervention[] {
  const used = new Set(state.applied);
  return interventions.filter((it) => !used.has(it.id));
}

/**
 * @book AI Ch4 – Admissible Heuristic for Improvement Planning
 * @time O(|Interventions|)
 * @space O(1)
 * حساب دالة الاستدلال المقبولة h(n) التي تقدر الحد الأدنى النظري للساعات اللازمة للوصول إلى الحد المستهدف.
 */
export function improvementHeuristic(
  state: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): number {
  const gap = Math.max(0, threshold - courseMean(state));
  if (gap === 0) return 0;

  const remaining = remainingInterventions(state, interventions);
  let bestRate = 0;

  for (const action of remaining) {
    if (action.costHours > 0 && action.effect > 0) {
      const rate = action.effect / SECTION_IDS.length / action.costHours;
      if (rate > bestRate) bestRate = rate;
    }
  }

  if (bestRate <= 0) return Infinity;
  return gap / bestRate;
}

function finalizeResult(
  algorithm: PlannerAlgorithmName,
  found: boolean,
  node: SearchNode,
  nodesExpanded: number,
  maxFrontier: number,
  ms: number
): PlannerResult {
  return {
    algorithm,
    found,
    plan: node.plan,
    totalCost: node.cost,
    finalMean: courseMean(node.state),
    nodesExpanded,
    maxFrontier,
    ms,
  };
}

/**
 * @book AI Ch3 – Breadth-First Graph Search (BFS)
 * @time O(2^n) worst-case across distinct intervention subsets
 * @space O(2^n)
 * البحث بالعرض أولاً لإيجاد أقصر خطة من حيث عدد التدخلات للوصول إلى حد الجودة المستهدف.
 */
export function bfs(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  const { result, ms } = measure(() => {
    const startNode: SearchNode = {
      state: initialState,
      plan: [],
      cost: 0,
      priority: 0,
    };

    if (courseMean(initialState) >= threshold) {
      return { found: true, node: startNode, nodesExpanded: 1, maxFrontier: 1 };
    }

    const queue: SearchNode[] = [startNode];
    const explored = new Set<string>([stateKey(initialState)]);
    let head = 0;
    let nodesExpanded = 0;
    let maxFrontier = 1;
    let bestFallback = startNode;
    let bestFallbackMean = courseMean(initialState);

    while (head < queue.length) {
      const frontierSize = queue.length - head;
      if (frontierSize > maxFrontier) maxFrontier = frontierSize;

      const current = queue[head++] as SearchNode;
      nodesExpanded += 1;

      const curMean = courseMean(current.state);
      if (curMean > bestFallbackMean) {
        bestFallbackMean = curMean;
        bestFallback = current;
      }

      for (const action of remainingInterventions(current.state, interventions)) {
        const nextState = applyIntervention(current.state, action);
        const key = stateKey(nextState);
        if (explored.has(key)) continue;

        explored.add(key);
        const nextNode: SearchNode = {
          state: nextState,
          plan: [...current.plan, action],
          cost: current.cost + action.costHours,
          priority: 0,
        };

        const nextMean = courseMean(nextState);
        if (nextMean >= threshold) {
          return {
            found: true,
            node: nextNode,
            nodesExpanded,
            maxFrontier: Math.max(maxFrontier, queue.length - head + 1),
          };
        }

        if (nextMean > bestFallbackMean) {
          bestFallbackMean = nextMean;
          bestFallback = nextNode;
        }

        queue.push(nextNode);
      }
    }

    return { found: false, node: bestFallback, nodesExpanded, maxFrontier };
  });

  return finalizeResult(
    'bfs',
    result.found,
    result.node,
    result.nodesExpanded,
    result.maxFrontier,
    ms
  );
}

/**
 * @book AI Ch3 – Depth-Limited Search (DFS)
 * @time O(2^n) worst-case, depth limited to catalog length
 * @space O(n) active stack + explored subset table
 * البحث بالعمق المحدود بعدد التدخلات مع مجموعة الحالات المستكشفة (Applied-ID Keyed).
 */
export function dfs(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  const maxDepth = interventions.length;
  const { result, ms } = measure(() => {
    const startNode: SearchNode = {
      state: initialState,
      plan: [],
      cost: 0,
      priority: 0,
    };

    if (courseMean(initialState) >= threshold) {
      return { found: true, node: startNode, nodesExpanded: 1, maxFrontier: 1 };
    }

    const stack: SearchNode[] = [startNode];
    const explored = new Set<string>([stateKey(initialState)]);
    let nodesExpanded = 0;
    let maxFrontier = 1;
    let bestFallback = startNode;
    let bestFallbackMean = courseMean(initialState);

    while (stack.length > 0) {
      if (stack.length > maxFrontier) maxFrontier = stack.length;

      const current = stack.pop() as SearchNode;
      nodesExpanded += 1;

      const curMean = courseMean(current.state);
      if (curMean > bestFallbackMean) {
        bestFallbackMean = curMean;
        bestFallback = current;
      }

      if (curMean >= threshold) {
        return { found: true, node: current, nodesExpanded, maxFrontier };
      }

      if (current.plan.length >= maxDepth) continue;

      const candidates = remainingInterventions(current.state, interventions);
      for (let i = candidates.length - 1; i >= 0; i--) {
        const action = candidates[i] as Intervention;
        const nextState = applyIntervention(current.state, action);
        const key = stateKey(nextState);
        if (explored.has(key)) continue;

        explored.add(key);
        const nextNode: SearchNode = {
          state: nextState,
          plan: [...current.plan, action],
          cost: current.cost + action.costHours,
          priority: 0,
        };
        stack.push(nextNode);
      }
    }

    return { found: false, node: bestFallback, nodesExpanded, maxFrontier };
  });

  return finalizeResult(
    'dfs',
    result.found,
    result.node,
    result.nodesExpanded,
    result.maxFrontier,
    ms
  );
}

function runPrioritySearch(
  algorithm: 'ucs' | 'greedy' | 'astar',
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  const scoreFn = (state: PlannerState, gCost: number): number => {
    if (algorithm === 'ucs') return gCost;
    const h = improvementHeuristic(state, interventions, threshold);
    if (algorithm === 'greedy') return h;
    return gCost + h;
  };

  const { result, ms } = measure(() => {
    const startNode: SearchNode = {
      state: initialState,
      plan: [],
      cost: 0,
      priority: scoreFn(initialState, 0),
    };

    if (courseMean(initialState) >= threshold) {
      return { found: true, node: startNode, nodesExpanded: 1, maxFrontier: 1 };
    }

    const frontier = new BinaryHeap<SearchNode>(
      (a, b) =>
        a.priority - b.priority ||
        (algorithm === 'astar'
          ? b.cost - a.cost
          : a.cost - b.cost)
    );
    frontier.push(startNode);

    const explored = new Set<string>();
    const bestCostSeen = new Map<string, number>([[stateKey(initialState), 0]]);

    let nodesExpanded = 0;
    let maxFrontier = 1;
    let bestFallback = startNode;
    let bestFallbackMean = courseMean(initialState);

    while (!frontier.isEmpty()) {
      if (frontier.size > maxFrontier) maxFrontier = frontier.size;

      const current = frontier.pop();
      if (!current) break;

      const curKey = stateKey(current.state);
      if (explored.has(curKey)) continue;
      explored.add(curKey);
      nodesExpanded += 1;

      const curMean = courseMean(current.state);
      if (curMean > bestFallbackMean) {
        bestFallbackMean = curMean;
        bestFallback = current;
      }

      if (curMean >= threshold) {
        return { found: true, node: current, nodesExpanded, maxFrontier };
      }

      for (const action of remainingInterventions(current.state, interventions)) {
        const nextState = applyIntervention(current.state, action);
        const key = stateKey(nextState);
        if (explored.has(key)) continue;

        const nextCost = current.cost + action.costHours;
        const prevCost = bestCostSeen.get(key);
        if (prevCost !== undefined && nextCost >= prevCost) continue;

        const priority = scoreFn(nextState, nextCost);
        if (priority === Infinity && algorithm !== 'ucs') {
          // حالة ميتة لم تصل للهدف رغم استنفاد كل التدخلات؛ نسجلها فقط كأفضل بديل إن تحسن المتوسط
          const deadMean = courseMean(nextState);
          if (deadMean > bestFallbackMean) {
            bestFallbackMean = deadMean;
            bestFallback = {
              state: nextState,
              plan: [...current.plan, action],
              cost: nextCost,
              priority,
            };
          }
          continue;
        }

        bestCostSeen.set(key, nextCost);
        frontier.push({
          state: nextState,
          plan: [...current.plan, action],
          cost: nextCost,
          priority,
        });
      }
    }

    return { found: false, node: bestFallback, nodesExpanded, maxFrontier };
  });

  return finalizeResult(
    algorithm,
    result.found,
    result.node,
    result.nodesExpanded,
    result.maxFrontier,
    ms
  );
}

/**
 * @book AI Ch3 – Uniform-Cost Search (UCS)
 * @time O(2^n log 2^n) worst-case, optimal w.r.t. g(n) = costHours
 * @space O(2^n)
 * البحث موحد التكلفة باستخدام BinaryHeap لإيجاد خطة التحسين الأقل تكلفة بالساعات (حل أمثل).
 */
export function uniformCostSearch(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPrioritySearch('ucs', initialState, interventions, threshold);
}

/**
 * @book AI Ch4 – Greedy Best-First Search
 * @time O(2^n log 2^n) worst-case, guided strictly by h(n)
 * @space O(2^n)
 * البحث الجشع بالأفضلية أولاً المعتمد على دالة الاستدلال h(n) فقط (سريع لكنه لا يضمن المثالية).
 */
export function greedyBestFirst(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPrioritySearch('greedy', initialState, interventions, threshold);
}

/**
 * @book AI Ch4 – A* Informed Heuristic Search
 * @time O(b^d) bounded tightly by admissible h(n), guarantees optimal cost
 * @space O(b^d)
 * خوارزمية A* المعتمدة على f(n) = g(n) + h(n) مع دالة استدلال مقبولة وكومة ثنائية لضمان الحل الأمثل بأقل توسع.
 */
export function aStar(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPrioritySearch('astar', initialState, interventions, threshold);
}

/**
 * @book AI Ch3 & Ch4 – Comparative Search Suite
 * @time Sum of 5 search algorithms
 * @space Sum of frontier/explored tables
 * تشغيل الخوارزميات الخمس (BFS, DFS, UCS, Greedy, A*) للمقارنة المعيارية على نفس المقرر.
 */
export function runAllPlanners(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult[] {
  return [
    bfs(initialState, interventions, threshold),
    dfs(initialState, interventions, threshold),
    uniformCostSearch(initialState, interventions, threshold),
    greedyBestFirst(initialState, interventions, threshold),
    aStar(initialState, interventions, threshold),
  ];
}
