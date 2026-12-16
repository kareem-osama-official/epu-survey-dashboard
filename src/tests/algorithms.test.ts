import { describe, expect, it } from 'vitest';
import {
  backtrackingKnapsack,
  bfsOrder,
  BinaryHeap,
  binarySearch,
  createCounter,
  dfsComponents,
  dijkstra,
  dpKnapsack,
  Graph,
  greedyKnapsack,
  insertionSort,
  kruskalMST,
  levenshtein,
  levenshteinTable,
  lowerBound,
  measure,
  median,
  mergeSort,
  mstClusters,
  quickSelect,
  quickSort,
  similarity,
  topK,
  UnionFind,
  upperBound,
  type KnapItem,
  type WeightedEdge,
} from '@/algorithms';

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const numCmp = (a: number, b: number) => a - b;
const descCmp = (a: number, b: number) => b - a;

describe('Phase 1 — خوارزميات الترتيب والتعقيد (Sorting & Instrumentation)', () => {
  it('تطابق mergeSort و quickSort و insertionSort الترتيب المرجعي في 200 مصفوفة عشوائية وحالات حدية', () => {
    const rng = makeRng(42);
    const edgeCases: number[][] = [
      [],
      [7],
      [2, 2, 2, 2, 2],
      [1, 2, 3, 4, 5, 6],
      [9, 8, 7, 6, 5, 4, 3, 2, 1],
    ];

    for (const arr of edgeCases) {
      const expected = [...arr].sort(numCmp);
      expect(mergeSort(arr, numCmp)).toEqual(expected);
      expect(quickSort(arr, numCmp)).toEqual(expected);
      expect(insertionSort(arr, numCmp)).toEqual(expected);
    }

    for (let trial = 0; trial < 200; trial++) {
      const len = Math.floor(rng() * 65);
      const arr = Array.from({ length: len }, () => Math.floor(rng() * 30) - 10);
      const snapshot = [...arr];
      const expected = [...arr].sort(numCmp);

      expect(mergeSort(arr, numCmp)).toEqual(expected);
      expect(quickSort(arr, numCmp)).toEqual(expected);
      expect(insertionSort(arr, numCmp)).toEqual(expected);
      expect(arr).toEqual(snapshot);
    }
  });

  it('تحافظ mergeSort و insertionSort على الاستقرار (Stability) وتسجل OpCounter و measure', () => {
    const items = [
      { key: 3, seq: 0 },
      { key: 1, seq: 1 },
      { key: 3, seq: 2 },
      { key: 2, seq: 3 },
      { key: 1, seq: 4 },
      { key: 3, seq: 5 },
    ];
    const byKey = (a: { key: number }, b: { key: number }) => a.key - b.key;

    const cMerge = createCounter();
    const { result: merged, ms } = measure(() => mergeSort(items, byKey, cMerge));
    expect(merged.map((x) => `${x.key}:${x.seq}`)).toEqual([
      '1:1',
      '1:4',
      '2:3',
      '3:0',
      '3:2',
      '3:5',
    ]);
    expect(cMerge.comparisons).toBeGreaterThan(0);
    expect(ms).toBeGreaterThanOrEqual(0);

    const inserted = insertionSort(items, byKey);
    expect(inserted.map((x) => x.seq)).toEqual([1, 4, 3, 0, 2, 5]);
  });

  it('تحافظ مقارنة C++ على إشارة المقارنات الكسرية في المصفوفات الكائنية', () => {
    const items = [{ score: 2 }, { score: 1 }, { score: 3 }];
    const result = mergeSort(items, (a, b) => (a.score - b.score) / 10);
    expect(result.map((item) => item.score)).toEqual([1, 2, 3]);
  });
});

describe('Phase 1 — البحث الثنائي والاختيار السريع والكومة (Search, Selection, Heap)', () => {
  it('تعمل binarySearch و lowerBound و upperBound بدقة على الحالات الحدية والمكررات', () => {
    expect(binarySearch([], 5, numCmp)).toBe(-1);
    expect(lowerBound([], 5, numCmp)).toBe(0);
    expect(upperBound([], 5, numCmp)).toBe(0);

    const arr = [1, 2, 2, 2, 5, 8, 8, 12];
    const idx = binarySearch(arr, 2, numCmp);
    expect(idx).toBeGreaterThanOrEqual(1);
    expect(idx).toBeLessThanOrEqual(3);
    expect(binarySearch(arr, 6, numCmp)).toBe(-1);
    expect(binarySearch(arr, 0, numCmp)).toBe(-1);
    expect(binarySearch(arr, 99, numCmp)).toBe(-1);

    expect(lowerBound(arr, 2, numCmp)).toBe(1);
    expect(upperBound(arr, 2, numCmp)).toBe(4);
    expect(lowerBound(arr, 0, numCmp)).toBe(0);
    expect(upperBound(arr, 0, numCmp)).toBe(0);
    expect(lowerBound(arr, 15, numCmp)).toBe(arr.length);
    expect(upperBound(arr, 15, numCmp)).toBe(arr.length);
  });

  it('تطابق quickSelect العنصر sorted[k] لكل k وتحسب median بدقة للفردي والزوجي والفارغ', () => {
    const arr = [14, 3, 9, 3, 21, 7, 9, 1];
    const sorted = [...arr].sort(numCmp);
    for (let k = 0; k < arr.length; k++) {
      expect(quickSelect(arr, k, numCmp)).toBe(sorted[k]);
    }
    expect(arr).toEqual([14, 3, 9, 3, 21, 7, 9, 1]);

    expect(median([])).toBe(0);
    expect(median([5])).toBe(5);
    expect(median([10, 2, 6])).toBe(6);
    expect(median([10, 2, 4, 8])).toBe(6);
  });

  it('تُخرج BinaryHeap العناصر مرتبة وتطابق topK نتائج sort+slice', () => {
    const data = [42, 7, 19, 3, 7, 88, 15, 23, 1];
    const heap = new BinaryHeap<number>(numCmp);
    data.forEach((v) => heap.push(v));

    expect(heap.size).toBe(data.length);
    expect(heap.toArray()).toHaveLength(data.length);
    const popped: number[] = [];
    while (!heap.isEmpty()) {
      const val = heap.pop();
      if (val !== undefined) popped.push(val);
    }
    expect(popped).toEqual([...data].sort(numCmp));

    expect(topK(data, 0, descCmp)).toEqual([]);
    expect(topK(data, 4, descCmp)).toEqual([...data].sort(descCmp).slice(0, 4));
    expect(topK(data, 20, descCmp)).toEqual([...data].sort(descCmp).slice(0, 20));
  });
});

describe('Phase 1 — الاتحاد المنفصل والبيانات والشجرة الممتدة وأقصر مسار (UF & Graphs)', () => {
  it('تحسب kruskalMST الوزن الكلي الأدنى وتقسم mstClusters مجموعتين واضحتين عند k=2', () => {
    // مجموعتان متقاربتان: {0,1,2} بأوزان 1..2 و {3,4,5} بأوزان 1..2 مع جسر ثقيل وزنه 50
    const edges: WeightedEdge[] = [
      { u: 0, v: 1, w: 1 },
      { u: 1, v: 2, w: 2 },
      { u: 0, v: 2, w: 3 },
      { u: 3, v: 4, w: 1 },
      { u: 4, v: 5, w: 2 },
      { u: 3, v: 5, w: 4 },
      { u: 2, v: 3, w: 50 },
    ];

    const uf = new UnionFind(6);
    expect(uf.componentCount).toBe(6);
    uf.union(0, 1);
    expect(uf.connected(0, 1)).toBe(true);
    expect(uf.componentCount).toBe(5);

    const mst = kruskalMST(6, edges);
    expect(mst).toHaveLength(5);
    const totalWeight = mst.reduce((acc, e) => acc + e.w, 0);
    expect(totalWeight).toBe(1 + 2 + 1 + 2 + 50);

    const clusters = mstClusters(6, edges, 2).map((c) => [...c].sort(numCmp));
    clusters.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
    expect(clusters).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
  });

  it('تحسب dijkstra و dfsComponents و bfsOrder بشكل صحيح على بيان موزون معلوم', () => {
    const g = new Graph(6);
    g.addEdge(0, 1, 4);
    g.addEdge(0, 2, 1);
    g.addEdge(2, 1, 2);
    g.addEdge(1, 3, 1);
    g.addEdge(2, 3, 5);
    g.addEdge(3, 4, 3);
    // العقدة 5 منفصلة

    const { dist, prev } = dijkstra(g, 0);
    expect(dist).toEqual([0, 3, 1, 4, 7, Infinity]);
    expect(prev[2]).toBe(0);
    expect(prev[1]).toBe(2);
    expect(prev[3]).toBe(1);
    expect(prev[5]).toBeNull();

    const comps = dfsComponents(g);
    expect(comps).toHaveLength(2);
    const bfs = bfsOrder(g, 0);
    expect(bfs[0]).toBe(0);
    expect(bfs).toHaveLength(5);
  });
});

describe('Phase 1 — حقيبة 0/1 ومسافة التحرير (Knapsack & Edit Distance)', () => {
  it('يتطابق dpKnapsack و backtrackingKnapsack على 50 حالة عشوائية ويُظهر حالة يتفوق فيها DP على الجشع', () => {
    const explicit: KnapItem[] = [
      { id: 'a', weight: 6, value: 30 },
      { id: 'b', weight: 5, value: 20 },
      { id: 'c', weight: 5, value: 20 },
    ];
    const gRes = greedyKnapsack(explicit, 10);
    const dpRes = dpKnapsack(explicit, 10);
    const btRes = backtrackingKnapsack(explicit, 10);

    expect(gRes.totalValue).toBe(30);
    expect(dpRes.totalValue).toBe(40);
    expect(btRes.totalValue).toBe(40);
    expect(gRes.chosen.map((item) => item.id)).toEqual(['a']);
    expect(dpRes.chosen.map((item) => item.id)).toEqual(['b', 'c']);
    expect(btRes.chosen.map((item) => item.id)).toEqual(['b', 'c']);
    expect(dpRes.table).toHaveLength(4);

    const rng = makeRng(2026);
    for (let trial = 0; trial < 50; trial++) {
      const n = 1 + Math.floor(rng() * 11);
      const items: KnapItem[] = Array.from({ length: n }, (_, i) => ({
        id: `it-${i}`,
        weight: 1 + Math.floor(rng() * 12),
        value: 5 + Math.floor(rng() * 80),
      }));
      const capacity = 5 + Math.floor(rng() * 30);
      const dp = dpKnapsack(items, capacity);
      const bt = backtrackingKnapsack(items, capacity);
      expect(dp.totalValue).toBe(bt.totalValue);
      expect(dp.totalWeight).toBeLessThanOrEqual(capacity);
      expect(bt.totalWeight).toBeLessThanOrEqual(capacity);
      expect(bt.nodesVisited).toBeGreaterThan(0);
    }
  });

  it('تحسب levenshtein و levenshteinTable و similarity النصوص الإنجليزية والفارغة والعربية بدقة', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', '')).toBe(0);
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('نظم', '')).toBe(3);
    expect(levenshtein('قواعد البيانات', 'قواعد بيانات')).toBe(2);
    expect(levenshtein('😀', '😃')).toBe(1);

    const table = levenshteinTable('kitten', 'sitting');
    expect(table.length).toBe(7);
    expect(table[6]?.[7]).toBe(3);

    expect(similarity('', '')).toBe(1);
    expect(similarity('الذكاء الاصطناعي', 'الذكاء الاصطناعي')).toBe(1);
    expect(similarity('kitten', 'sitting')).toBeCloseTo(1 - 3 / 7, 5);
  });
});
