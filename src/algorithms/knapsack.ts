import {
  allocateFloat64,
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  readFloat64,
  readInt32,
  withMetrics,
} from './wasmRuntime';
import type { OpCounter } from './complexity';

export interface KnapItem {
  id: string;
  weight: number;
  value: number;
}

export interface KnapsackResult {
  chosen: KnapItem[];
  totalValue: number;
  totalWeight: number;
}

function packItems(items: readonly KnapItem[]): {
  weights: number;
  values: number;
} {
  return {
    weights: allocateFloat64(items.map((item) => item.weight)),
    values: allocateFloat64(items.map((item) => item.value)),
  };
}

/**
 * Greedy value-density heuristic for 0/1 knapsack, implemented in C++.
 */
export function greedyKnapsack(
  items: readonly KnapItem[],
  capacity: number,
  counter?: OpCounter
): KnapsackResult {
  const module = getAlgorithmsWasm();
  const { weights, values } = packItems(items);
  const chosen = allocateInt32(new Int32Array(items.length));
  const totals = allocateFloat64(new Float64Array(2));
  try {
    const count = withMetrics(counter, (metrics) =>
      module._algo_greedy_knapsack(
        items.length,
        weights,
        values,
        Math.max(0, Math.floor(capacity)),
        chosen,
        totals,
        metrics
      )
    );
    const total = readFloat64(totals, 2);
    return {
      chosen: readInt32(chosen, count).map((index) => items[index] as KnapItem),
      totalValue: total[0] ?? 0,
      totalWeight: total[1] ?? 0,
    };
  } finally {
    freePointers(weights, values, chosen, totals);
  }
}

/**
 * Bottom-up 0/1 knapsack dynamic programming implemented in C++.
 */
export function dpKnapsack(
  items: readonly KnapItem[],
  capacity: number
): KnapsackResult & { table: number[][] } {
  const module = getAlgorithmsWasm();
  const cap = Math.max(0, Math.floor(capacity));
  const columns = cap + 1;
  const { weights, values } = packItems(items);
  const chosen = allocateInt32(new Int32Array(items.length));
  const table = allocateFloat64(new Float64Array((items.length + 1) * columns));
  try {
    module._algo_dp_knapsack(
      items.length,
      weights,
      values,
      cap,
      chosen,
      table
    );
    const flatTable = readFloat64(table, (items.length + 1) * columns);
    const selections = readInt32(chosen, items.length);
    const rows = Array.from({ length: items.length + 1 }, (_, row) =>
      flatTable.slice(row * columns, (row + 1) * columns)
    );
    return {
      chosen: selections.flatMap((take, index) =>
        take ? [items[index] as KnapItem] : []
      ),
      totalValue: rows[items.length]?.[cap] ?? 0,
      totalWeight: items.reduce(
        (sum, item, index) =>
          sum + (selections[index] ? item.weight : 0),
        0
      ),
      table: rows,
    };
  } finally {
    freePointers(weights, values, chosen, table);
  }
}

/**
 * Branch-and-bound 0/1 knapsack search implemented in C++.
 */
export function backtrackingKnapsack(
  items: readonly KnapItem[],
  capacity: number
): KnapsackResult & { nodesVisited: number } {
  const module = getAlgorithmsWasm();
  const { weights, values } = packItems(items);
  const chosen = allocateInt32(new Int32Array(items.length));
  const totals = allocateFloat64(new Float64Array(2));
  const nodesVisited = allocateInt32(new Int32Array(1));
  try {
    const count = module._algo_backtracking_knapsack(
      items.length,
      weights,
      values,
      Math.max(0, Math.floor(capacity)),
      chosen,
      totals,
      nodesVisited
    );
    const total = readFloat64(totals, 2);
    return {
      chosen: readInt32(chosen, count).map((index) => items[index] as KnapItem),
      totalValue: total[0] ?? 0,
      totalWeight: total[1] ?? 0,
      nodesVisited: readInt32(nodesVisited, 1)[0] ?? 0,
    };
  } finally {
    freePointers(weights, values, chosen, totals, nodesVisited);
  }
}
