import {
  allocateFloat64,
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  readFloat64,
  readInt32,
} from '@/algorithms/wasmRuntime';
import type { Intervention, SectionTargetId } from '@/data/interventions';
import type { Subject } from '@/types/survey';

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

const algorithmCodes: Record<PlannerAlgorithmName, number> = {
  bfs: 0,
  dfs: 1,
  ucs: 2,
  greedy: 3,
  astar: 4,
};

const sectionIndices: Record<SectionTargetId, number> = {
  course: 0,
  book: 1,
  teach: 2,
  lab: 3,
  exam: 4,
};

export function createInitialPlannerState(subject: Subject): PlannerState {
  const sectionMeans: Record<SectionTargetId, number> = {
    course: subject.mean,
    book: subject.mean,
    teach: subject.mean,
    lab: subject.mean,
    exam: subject.mean,
  };

  for (const section of subject.sections) {
    if (SECTION_IDS.includes(section.id as SectionTargetId)) {
      sectionMeans[section.id as SectionTargetId] = section.mean;
    }
  }

  return { sectionMeans, applied: [] };
}

export function courseMean(state: PlannerState): number {
  return (
    SECTION_IDS.reduce((sum, id) => sum + (state.sectionMeans[id] ?? 0), 0) /
    SECTION_IDS.length
  );
}

function makePlannerInputs(
  initialState: PlannerState,
  interventions: readonly Intervention[]
): {
  means: number;
  effects: number;
  costs: number;
  targets: number;
  used: number;
} {
  const applied = new Set(initialState.applied);
  return {
    means: allocateFloat64(
      SECTION_IDS.map((section) => initialState.sectionMeans[section] ?? 0)
    ),
    effects: allocateFloat64(interventions.map((item) => item.effect)),
    costs: allocateFloat64(interventions.map((item) => item.costHours)),
    targets: allocateInt32(
      interventions.map((item) => sectionIndices[item.targetSection])
    ),
    used: allocateInt32(
      interventions.map((item) => Number(applied.has(item.id)))
    ),
  };
}

export function improvementHeuristic(
  state: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): number {
  const inputs = makePlannerInputs(state, interventions);
  try {
    return getAlgorithmsWasm()._algo_planner_heuristic(
      inputs.means,
      inputs.effects,
      inputs.costs,
      inputs.used,
      interventions.length,
      threshold
    );
  } finally {
    freePointers(
      inputs.means,
      inputs.effects,
      inputs.costs,
      inputs.targets,
      inputs.used
    );
  }
}

function runPlanner(
  algorithm: PlannerAlgorithmName,
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  const module = getAlgorithmsWasm();
  const inputs = makePlannerInputs(initialState, interventions);
  const planOutput = allocateInt32(new Int32Array(interventions.length));
  const resultOutput = allocateFloat64(new Float64Array(5));
  const start = performance.now();
  try {
    const planLength = module._algo_plan(
      algorithmCodes[algorithm],
      inputs.means,
      inputs.effects,
      inputs.costs,
      inputs.targets,
      inputs.used,
      interventions.length,
      threshold,
      planOutput,
      resultOutput
    );
    if (planLength < 0) {
      throw new Error(`The C++ ${algorithm} planner rejected its input.`);
    }
    const [found, totalCost, finalMean, nodesExpanded, maxFrontier] =
      readFloat64(resultOutput, 5);
    return {
      algorithm,
      found: found === 1,
      plan: readInt32(planOutput, planLength).map(
        (index) => interventions[index] as Intervention
      ),
      totalCost: totalCost ?? 0,
      finalMean: finalMean ?? courseMean(initialState),
      nodesExpanded: nodesExpanded ?? 0,
      maxFrontier: maxFrontier ?? 0,
      ms: performance.now() - start,
    };
  } finally {
    freePointers(
      inputs.means,
      inputs.effects,
      inputs.costs,
      inputs.targets,
      inputs.used,
      planOutput,
      resultOutput
    );
  }
}

export function bfs(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPlanner('bfs', initialState, interventions, threshold);
}

export function dfs(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPlanner('dfs', initialState, interventions, threshold);
}

export function uniformCostSearch(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPlanner('ucs', initialState, interventions, threshold);
}

export function greedyBestFirst(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPlanner('greedy', initialState, interventions, threshold);
}

export function aStar(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult {
  return runPlanner('astar', initialState, interventions, threshold);
}

export function runAllPlanners(
  initialState: PlannerState,
  interventions: readonly Intervention[],
  threshold: number
): PlannerResult[] {
  return (['bfs', 'dfs', 'ucs', 'greedy', 'astar'] as const).map((algorithm) =>
    runPlanner(algorithm, initialState, interventions, threshold)
  );
}
