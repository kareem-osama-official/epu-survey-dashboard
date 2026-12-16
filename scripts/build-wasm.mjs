import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sdkRoot = process.env.EMSDK;
const compiler =
  process.env.EMXX ??
  (sdkRoot
    ? path.join(
        sdkRoot,
        'upstream',
        'emscripten',
        process.platform === 'win32' ? 'em++.exe' : 'em++'
      )
    : 'em++');
const cppRoot = path.join(root, 'src', 'algorithms', 'cpp');
const sources = [
  path.join(cppRoot, 'wasm_support.cpp'),
  path.join(cppRoot, 'insertion-sort', 'insertion_sort.cpp'),
  path.join(cppRoot, 'merge-sort', 'merge_sort.cpp'),
  path.join(cppRoot, 'quick-sort', 'quick_sort.cpp'),
  path.join(cppRoot, 'binary-search', 'binary_search.cpp'),
  path.join(cppRoot, 'quickselect', 'quickselect.cpp'),
  path.join(cppRoot, 'binary-heap', 'binary_heap.cpp'),
  path.join(cppRoot, 'graph-adjacency-list', 'graph_traversal.cpp'),
  path.join(cppRoot, 'kruskal-union-find', 'kruskal_union_find.cpp'),
  path.join(cppRoot, 'dijkstra', 'dijkstra.cpp'),
  path.join(cppRoot, 'algorithms.cpp'),
];
const output = path.join(root, 'src', 'algorithms', 'cpp', 'algorithms.mjs');
const exportedFunctions = [
  'malloc',
  'free',
  'algo_insertion_sort',
  'algo_merge_sort',
  'algo_quick_sort',
  'algo_binary_search',
  'algo_bound',
  'algo_quick_select',
  'algo_heap_create',
  'algo_heap_push',
  'algo_heap_pop',
  'algo_heap_peek',
  'algo_heap_size',
  'algo_heap_get',
  'algo_heap_destroy',
  'algo_top_k',
  'algo_uf_create',
  'algo_uf_find',
  'algo_uf_union',
  'algo_uf_connected',
  'algo_uf_count',
  'algo_uf_destroy',
  'algo_kruskal',
  'algo_bfs',
  'algo_dfs_components',
  'algo_dijkstra',
  'algo_mst_clusters',
  'algo_greedy_knapsack',
  'algo_dp_knapsack',
  'algo_backtracking_knapsack',
  'algo_levenshtein',
  'algo_levenshtein_table',
  'algo_planner_heuristic',
  'algo_plan',
].map((name) => `'_${name}'`);

const args = [
  ...sources,
  '-O2',
  '-std=c++20',
  '-sMODULARIZE=1',
  '-sEXPORT_ES6=1',
  '-sSINGLE_FILE=1',
  '-sWASM_ASYNC_COMPILATION=1',
  '-sENVIRONMENT=web',
  '-sFILESYSTEM=0',
  '-sALLOW_MEMORY_GROWTH=1',
  `-sEXPORTED_FUNCTIONS=[${exportedFunctions.join(',')}]`,
  "-sEXPORTED_RUNTIME_METHODS=['HEAP32','HEAPF64']",
  '--no-entry',
  '-o',
  output,
];

const result = spawnSync(compiler, args, { cwd: root, stdio: 'inherit' });
if (result.error) {
  throw new Error(
    `Could not run ${compiler}. Install Emscripten or set the EMSDK/EMXX environment variable.`,
    { cause: result.error }
  );
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
