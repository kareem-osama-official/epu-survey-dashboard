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

export interface WeightedEdge {
  u: number;
  v: number;
  w: number;
}

export interface NeighborEdge {
  to: number;
  weight: number;
}

const graphEdges = new WeakMap<Graph, WeightedEdge[]>();

/**
 * Weighted undirected graph represented by adjacency lists.
 */
export class Graph {
  readonly size: number;
  private readonly adj: NeighborEdge[][];

  constructor(size: number) {
    this.size = Math.max(0, Math.floor(size));
    this.adj = Array.from({ length: this.size }, () => []);
    graphEdges.set(this, []);
  }

  addEdge(u: number, v: number, w = 1): void {
    if (u < 0 || v < 0 || u >= this.size || v >= this.size) return;
    this.adj[u]?.push({ to: v, weight: w });
    if (u !== v) this.adj[v]?.push({ to: u, weight: w });
    graphEdges.get(this)?.push({ u, v, w });
  }

  neighbors(u: number): readonly NeighborEdge[] {
    return this.adj[u] ?? [];
  }
}

function packEdges(edges: readonly WeightedEdge[]): number[] {
  const packed = new Array<number>(edges.length * 3);
  edges.forEach((edge, index) => {
    packed[index * 3] = edge.u;
    packed[index * 3 + 1] = edge.v;
    packed[index * 3 + 2] = edge.w;
  });
  return packed;
}

function getGraphEdges(graph: Graph): WeightedEdge[] {
  return graphEdges.get(graph) ?? [];
}

/**
 * Finds a minimum spanning tree using C++ Kruskal and disjoint-set union.
 */
export function kruskalMST(
  n: number,
  edges: readonly WeightedEdge[],
  counter?: OpCounter
): WeightedEdge[] {
  if (n <= 1) return [];
  const module = getAlgorithmsWasm();
  const input = allocateFloat64(packEdges(edges));
  const output = allocateInt32(new Int32Array(edges.length));
  try {
    const count = withMetrics(counter, (metrics) =>
      module._algo_kruskal(n, input, edges.length, output, metrics)
    );
    return readInt32(output, count).map((index) => edges[index] as WeightedEdge);
  } finally {
    freePointers(input, output);
  }
}

/**
 * Finds connected components with C++ depth-first search.
 */
export function dfsComponents(graph: Graph): number[][] {
  const module = getAlgorithmsWasm();
  const edges = getGraphEdges(graph);
  const input = allocateFloat64(packEdges(edges));
  const flattened = allocateInt32(new Int32Array(graph.size));
  const offsets = allocateInt32(new Int32Array(graph.size + 1));
  try {
    const components = module._algo_dfs_components(
      graph.size,
      input,
      edges.length,
      flattened,
      offsets
    );
    const nodes = readInt32(flattened, graph.size);
    const starts = readInt32(offsets, components + 1);
    return Array.from({ length: components }, (_, index) =>
      nodes.slice(starts[index] ?? 0, starts[index + 1] ?? 0)
    );
  } finally {
    freePointers(input, flattened, offsets);
  }
}

/**
 * Traverses a graph in breadth-first order using C++.
 */
export function bfsOrder(graph: Graph, start: number): number[] {
  if (start < 0 || start >= graph.size) return [];
  const module = getAlgorithmsWasm();
  const edges = getGraphEdges(graph);
  const input = allocateFloat64(packEdges(edges));
  const output = allocateInt32(new Int32Array(graph.size));
  try {
    const count = module._algo_bfs(
      graph.size,
      input,
      edges.length,
      start,
      output
    );
    return readInt32(output, count);
  } finally {
    freePointers(input, output);
  }
}

/**
 * Clusters graph nodes by cutting the largest edges from a C++ Kruskal MST.
 */
export function mstClusters(
  n: number,
  edges: readonly WeightedEdge[],
  k: number,
  counter?: OpCounter
): number[][] {
  if (n <= 0) return [];
  const module = getAlgorithmsWasm();
  const input = allocateFloat64(packEdges(edges));
  const labels = allocateInt32(new Int32Array(n));
  try {
    const count = withMetrics(counter, (metrics) =>
      module._algo_mst_clusters(n, input, edges.length, k, labels, metrics)
    );
    const groups = Array.from({ length: count }, () => [] as number[]);
    readInt32(labels, n).forEach((label, node) => groups[label]?.push(node));
    return groups;
  } finally {
    freePointers(input, labels);
  }
}

/**
 * Computes non-negative weighted shortest paths with C++ Dijkstra.
 */
export function dijkstra(
  graph: Graph,
  source: number,
  counter?: OpCounter
): { dist: number[]; prev: (number | null)[] } {
  const module = getAlgorithmsWasm();
  const edges = getGraphEdges(graph);
  const input = allocateFloat64(packEdges(edges));
  const distances = allocateFloat64(new Float64Array(graph.size).fill(Infinity));
  const previous = allocateInt32(new Int32Array(graph.size));
  try {
    withMetrics(counter, (metrics) =>
      module._algo_dijkstra(
        graph.size,
        input,
        edges.length,
        source,
        distances,
        previous,
        metrics
      )
    );
    return {
      dist: readFloat64(distances, graph.size),
      prev: readInt32(previous, graph.size).map((node) =>
        node < 0 ? null : node
      ),
    };
  } finally {
    freePointers(input, distances, previous);
  }
}
