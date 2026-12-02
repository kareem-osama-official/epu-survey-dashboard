import type { OpCounter } from './complexity';
import { mergeSort } from './sorting';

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

function itemRatio(item: KnapItem): number {
  if (item.weight <= 0) return item.value > 0 ? Infinity : 0;
  return item.value / item.weight;
}

/**
 * @book Algorithms Ch4.1 – Greedy Fractional Heuristic for 0/1 Knapsack
 * @time O(n log n) via Merge Sort
 * @space O(n)
 * خوارزمية جشعة ترتب العناصر حسب القيمة لكل ساعة وتأخذ الأعلى أولاً (لا تضمن المثالية في 0/1).
 */
export function greedyKnapsack(
  items: readonly KnapItem[],
  capacity: number,
  counter?: OpCounter
): KnapsackResult {
  const cap = Math.max(0, Math.floor(capacity));
  const sorted = mergeSort(
    items,
    (a, b) => itemRatio(b) - itemRatio(a),
    counter
  );

  const chosen: KnapItem[] = [];
  let remaining = cap;
  let totalValue = 0;
  let totalWeight = 0;

  for (const item of sorted) {
    if (item.weight < 0) continue;
    if (item.weight <= remaining) {
      chosen.push(item);
      remaining -= item.weight;
      totalWeight += item.weight;
      totalValue += item.value;
    }
  }

  return { chosen, totalValue, totalWeight };
}

/**
 * @book Algorithms Ch5 – 0/1 Knapsack Dynamic Programming
 * @time O(n · W) pseudo-polynomial (0/1 Knapsack is NP-complete)
 * @space O(n · W) for DP table and reconstruction
 * البرمجة الديناميكية من أسفل لأعلى لحل مسألة الحقيبة 0/1 مع إرجاع جدول DP وإعادة بناء الحل الأمثل.
 */
export function dpKnapsack(
  items: readonly KnapItem[],
  capacity: number
): KnapsackResult & { table: number[][] } {
  const n = items.length;
  const cap = Math.max(0, Math.floor(capacity));
  const table: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(cap + 1).fill(0)
  );

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1] as KnapItem;
    const prevRow = table[i - 1] as number[];
    const curRow = table[i] as number[];

    for (let w = 0; w <= cap; w++) {
      const skip = prevRow[w] ?? 0;
      if (item.weight >= 0 && item.weight <= w) {
        const take = (prevRow[w - item.weight] ?? 0) + item.value;
        curRow[w] = take > skip ? take : skip;
      } else {
        curRow[w] = skip;
      }
    }
  }

  const chosen: KnapItem[] = [];
  let rem = cap;
  let totalWeight = 0;

  for (let i = n; i >= 1; i--) {
    const curVal = table[i]?.[rem] ?? 0;
    const prevVal = table[i - 1]?.[rem] ?? 0;
    if (curVal !== prevVal) {
      const item = items[i - 1] as KnapItem;
      chosen.push(item);
      rem -= item.weight;
      totalWeight += item.weight;
    }
  }

  chosen.reverse();

  return {
    chosen,
    totalValue: table[n]?.[cap] ?? 0,
    totalWeight,
    table,
  };
}

/**
 * @book Algorithms Ch6 / Ch7 – Branch-and-Bound Backtracking Knapsack
 * @time O(2^n) worst-case exponential (NP-complete), pruned in practice via fractional upper bound
 * @space O(n) recursion depth
 * خوارزمية التراجع مع التقليم (تجاوز السعة + الحد الأعلى الكسري) لإيجاد الحل الأمثل بدقة.
 */
export function backtrackingKnapsack(
  items: readonly KnapItem[],
  capacity: number
): KnapsackResult & { nodesVisited: number } {
  const cap = Math.max(0, Math.floor(capacity));
  const ordered = mergeSort(items, (a, b) => itemRatio(b) - itemRatio(a));
  const n = ordered.length;

  let bestValue = 0;
  let bestWeight = 0;
  let bestIndices: number[] = [];
  let nodesVisited = 0;

  const upperBound = (idx: number, curWeight: number, curValue: number): number => {
    if (curWeight > cap) return 0;
    let bound = curValue;
    let totalW = curWeight;

    for (let j = idx; j < n; j++) {
      const item = ordered[j] as KnapItem;
      if (item.weight < 0) continue;
      if (totalW + item.weight <= cap) {
        totalW += item.weight;
        bound += item.value;
      } else {
        const avail = cap - totalW;
        if (item.weight > 0) {
          bound += (item.value / item.weight) * avail;
        }
        break;
      }
    }

    return bound;
  };

  const currentIndices: number[] = [];

  const dfs = (idx: number, curWeight: number, curValue: number): void => {
    nodesVisited += 1;

    if (curWeight > cap) return;

    if (curValue > bestValue) {
      bestValue = curValue;
      bestWeight = curWeight;
      bestIndices = [...currentIndices];
    }

    if (idx >= n) return;
    if (upperBound(idx, curWeight, curValue) <= bestValue) return;

    const item = ordered[idx] as KnapItem;
    if (item.weight >= 0 && curWeight + item.weight <= cap) {
      currentIndices.push(idx);
      dfs(idx + 1, curWeight + item.weight, curValue + item.value);
      currentIndices.pop();
    }

    dfs(idx + 1, curWeight, curValue);
  };

  dfs(0, 0, 0);

  return {
    chosen: bestIndices.map((idx) => ordered[idx] as KnapItem),
    totalValue: bestValue,
    totalWeight: bestWeight,
    nodesVisited,
  };
}
