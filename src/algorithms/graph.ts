import type { OpCounter } from './complexity';
import { BinaryHeap } from './heap';
import { mergeSort } from './sorting';
import { UnionFind } from './unionFind';

export interface WeightedEdge {
  u: number;
  v: number;
  w: number;
}

export interface NeighborEdge {
  to: number;
  weight: number;
}

/**
 * @book Algorithms Ch2.4 – Weighted Undirected Graph (Adjacency List)
 * @time O(1) per edge insertion
 * @space O(V + E)
 * تمثيل بيان غير موجّه وموزون باستخدام قوائم التجاور (Adjacency List).
 */
export class Graph {
  readonly size: number;
  private readonly adj: NeighborEdge[][];

  constructor(size: number) {
    this.size = Math.max(0, Math.floor(size));
    this.adj = Array.from({ length: this.size }, () => []);
  }

  /**
   * @book Algorithms Ch2.4 – Add Undirected Weighted Edge
   * @time O(1)
   * @space O(1)
   * إضافة حافة غير موجهة بوزن w بين العقدتين u و v.
   */
  addEdge(u: number, v: number, w = 1): void {
    if (u < 0 || v < 0 || u >= this.size || v >= this.size) return;
    this.adj[u]?.push({ to: v, weight: w });
    if (u !== v) {
      this.adj[v]?.push({ to: u, weight: w });
    }
  }

  /**
   * @book Algorithms Ch2.4 – Adjacency Lookup
   * @time O(1)
   * @space O(1)
   * إرجاع قائمة الجيران المرتبطين بالعقدة u مع أوزانهم.
   */
  neighbors(u: number): readonly NeighborEdge[] {
    return this.adj[u] ?? [];
  }
}

/**
 * @book Algorithms Ch4.3 – Kruskal's Minimum Spanning Tree
 * @time O(E log E)
 * @space O(V + E)
 * إيجاد الشجرة الممتدة الصغرى (MST) بترتيب الحواف عبر Merge Sort ودمجها عبر Union-Find.
 */
export function kruskalMST(
  n: number,
  edges: readonly WeightedEdge[],
  counter?: OpCounter
): WeightedEdge[] {
  if (n <= 1) return [];
  const sortedEdges = mergeSort(edges, (a, b) => a.w - b.w, counter);
  const uf = new UnionFind(n);
  const mst: WeightedEdge[] = [];

  for (const edge of sortedEdges) {
    if (edge.u < 0 || edge.v < 0 || edge.u >= n || edge.v >= n) continue;
    if (uf.union(edge.u, edge.v)) {
      mst.push(edge);
      if (mst.length === n - 1) break;
    }
  }

  return mst;
}

/**
 * @book Algorithms Ch2.4 / DFS – Connected Components
 * @time O(V + E)
 * @space O(V)
 * استخراج المكونات المتصلة داخل البيان باستخدام البحث بالعمق (DFS).
 */
export function dfsComponents(graph: Graph): number[][] {
  const visited = new Array<boolean>(graph.size).fill(false);
  const components: number[][] = [];

  for (let start = 0; start < graph.size; start++) {
    if (visited[start]) continue;
    const comp: number[] = [];
    const stack: number[] = [start];
    visited[start] = true;

    while (stack.length > 0) {
      const node = stack.pop() as number;
      comp.push(node);
      for (const edge of graph.neighbors(node)) {
        if (!visited[edge.to]) {
          visited[edge.to] = true;
          stack.push(edge.to);
        }
      }
    }

    components.push(comp);
  }

  return components;
}

/**
 * @book Algorithms Ch2.4 / BFS – Breadth-First Traversal
 * @time O(V + E)
 * @space O(V)
 * اجتياز البيان بالعرض أولاً (BFS) ابتداءً من العقدة المحددة.
 */
export function bfsOrder(graph: Graph, start: number): number[] {
  if (start < 0 || start >= graph.size) return [];
  const visited = new Array<boolean>(graph.size).fill(false);
  const queue: number[] = [start];
  const order: number[] = [];
  visited[start] = true;

  let head = 0;
  while (head < queue.length) {
    const node = queue[head++] as number;
    order.push(node);
    for (const edge of graph.neighbors(node)) {
      if (!visited[edge.to]) {
        visited[edge.to] = true;
        queue.push(edge.to);
      }
    }
  }

  return order;
}

/**
 * @book Algorithms Ch4.3 – Single-Linkage Clustering via MST
 * @time O(E log E + V)
 * @space O(V + E)
 * عنقدة العقد إلى k مجموعات ببناء الـ MST وحذف أثقل (k - 1) حواف ثم استخراج المكونات بـ DFS.
 */
export function mstClusters(
  n: number,
  edges: readonly WeightedEdge[],
  k: number,
  counter?: OpCounter
): number[][] {
  if (n <= 0) return [];
  const targetClusters = Math.max(1, Math.min(n, Math.floor(k)));
  const mstEdges = kruskalMST(n, edges, counter);

  // kruskalMST يعيد الحواف مرتبة تصاعديًا حسب الوزن، لذا حذف النهاية يحذف أثقل الحواف
  const cuts = Math.min(targetClusters - 1, mstEdges.length);
  const keptEdges = mstEdges.slice(0, mstEdges.length - cuts);

  const clusterGraph = new Graph(n);
  for (const edge of keptEdges) {
    clusterGraph.addEdge(edge.u, edge.v, edge.w);
  }

  return dfsComponents(clusterGraph);
}

/**
 * @book Algorithms Ch4.5 – Dijkstra's Shortest Path
 * @time O((V + E) log V)
 * @space O(V + E)
 * إيجاد أقصر المسارات من عقدة المصدر في بيان بأوزان غير سالبة باستخدام الكومة الثنائية.
 */
export function dijkstra(
  graph: Graph,
  source: number,
  counter?: OpCounter
): { dist: number[]; prev: (number | null)[] } {
  const dist = new Array<number>(graph.size).fill(Infinity);
  const prev = new Array<number | null>(graph.size).fill(null);

  if (source < 0 || source >= graph.size) {
    return { dist, prev };
  }

  dist[source] = 0;
  const heap = new BinaryHeap<{ node: number; dist: number }>(
    (a, b) => a.dist - b.dist,
    counter
  );
  heap.push({ node: source, dist: 0 });

  while (!heap.isEmpty()) {
    const current = heap.pop();
    if (!current) break;
    if (current.dist > (dist[current.node] ?? Infinity)) continue;

    for (const edge of graph.neighbors(current.node)) {
      const candidate = current.dist + edge.weight;
      if (candidate < (dist[edge.to] ?? Infinity)) {
        dist[edge.to] = candidate;
        prev[edge.to] = current.node;
        heap.push({ node: edge.to, dist: candidate });
      }
    }
  }

  return { dist, prev };
}
