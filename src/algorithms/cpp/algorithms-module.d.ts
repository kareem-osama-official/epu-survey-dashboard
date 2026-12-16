declare module '*.mjs' {
  interface AlgorithmsWasmModule {
    HEAP32: Int32Array;
    HEAPF64: Float64Array;
    _malloc(size: number): number;
    _free(pointer: number): void;
    _algo_insertion_sort(values: number, size: number, metrics: number): number;
    _algo_merge_sort(values: number, size: number, metrics: number): number;
    _algo_quick_sort(values: number, size: number, metrics: number): number;
    _algo_binary_search(
      values: number,
      size: number,
      target: number,
      metrics: number
    ): number;
    _algo_bound(
      values: number,
      size: number,
      target: number,
      upper: number,
      metrics: number
    ): number;
    _algo_quick_select(
      values: number,
      size: number,
      k: number,
      metrics: number
    ): number;
    _algo_heap_create(): number;
    _algo_heap_push(handle: number, value: number, metrics: number): number;
    _algo_heap_pop(handle: number, metrics: number): number;
    _algo_heap_peek(handle: number): number;
    _algo_heap_size(handle: number): number;
    _algo_heap_get(handle: number, index: number): number;
    _algo_heap_destroy(handle: number): void;
    _algo_top_k(
      values: number,
      size: number,
      k: number,
      output: number,
      metrics: number
    ): number;
    _algo_uf_create(size: number): number;
    _algo_uf_find(handle: number, value: number): number;
    _algo_uf_union(handle: number, left: number, right: number): number;
    _algo_uf_connected(handle: number, left: number, right: number): number;
    _algo_uf_count(handle: number): number;
    _algo_uf_destroy(handle: number): void;
    _algo_kruskal(
      size: number,
      edges: number,
      edgeCount: number,
      output: number,
      metrics: number
    ): number;
    _algo_bfs(
      size: number,
      edges: number,
      edgeCount: number,
      start: number,
      output: number
    ): number;
    _algo_dfs_components(
      size: number,
      edges: number,
      edgeCount: number,
      flattened: number,
      offsets: number
    ): number;
    _algo_dijkstra(
      size: number,
      edges: number,
      edgeCount: number,
      source: number,
      distances: number,
      previous: number,
      metrics: number
    ): number;
    _algo_mst_clusters(
      size: number,
      edges: number,
      edgeCount: number,
      clusters: number,
      labels: number,
      metrics: number
    ): number;
    _algo_greedy_knapsack(
      size: number,
      weights: number,
      values: number,
      capacity: number,
      chosen: number,
      totals: number,
      metrics: number
    ): number;
    _algo_dp_knapsack(
      size: number,
      weights: number,
      values: number,
      capacity: number,
      chosen: number,
      table: number
    ): number;
    _algo_backtracking_knapsack(
      size: number,
      weights: number,
      values: number,
      capacity: number,
      chosen: number,
      totals: number,
      nodesVisited: number
    ): number;
    _algo_levenshtein(
      left: number,
      leftSize: number,
      right: number,
      rightSize: number
    ): number;
    _algo_levenshtein_table(
      left: number,
      leftSize: number,
      right: number,
      rightSize: number,
      table: number
    ): number;
    _algo_planner_heuristic(
      means: number,
      effects: number,
      costs: number,
      initialUsed: number,
      actionCount: number,
      threshold: number
    ): number;
    _algo_plan(
      algorithm: number,
      initialMeans: number,
      effects: number,
      costs: number,
      targets: number,
      initialUsed: number,
      actionCount: number,
      threshold: number,
      planOutput: number,
      resultOutput: number
    ): number;
  }

  const createAlgorithmsWasm: (options: {
    __compareItems: (left: number, right: number) => number;
  }) => Promise<AlgorithmsWasmModule>;

  export default createAlgorithmsWasm;
}
