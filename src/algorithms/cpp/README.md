# C++ algorithm modules

The nine groups requested for the discussion guide have their own named folders.
The WebAssembly build compiles these modules together, so the existing TypeScript
adapters and application continue to call the same exported C++ functions.

| Group | Source |
| --- | --- |
| Merge Sort | `merge-sort/merge_sort.cpp` |
| Quick Sort | `quick-sort/quick_sort.cpp` |
| Insertion Sort | `insertion-sort/insertion_sort.cpp` |
| Binary Search and bounds | `binary-search/binary_search.cpp` |
| Quickselect and Median | `quickselect/quickselect.cpp` |
| Binary Heap and Top-K | `binary-heap/binary_heap.cpp` |
| Graph, adjacency list, BFS and DFS | `graph-adjacency-list/graph_traversal.cpp` |
| Kruskal and Union-Find | `kruskal-union-find/kruskal_union_find.cpp` |
| Dijkstra | `dijkstra/dijkstra.cpp` |

`wasm_support.cpp` and `wasm_support.hpp` provide shared comparison and metrics
helpers. `graph-adjacency-list/graph_common.hpp` shares the weighted-edge format
between graph traversal, Kruskal, and Dijkstra. `algorithms.cpp` retains the
other C++ implementations used by the app, including knapsack, edit distance,
and improvement planning; those are not part of the nine groups above.

From the repository root, run `npm run build:wasm` after editing C++ sources.
This builds all modules into `algorithms.mjs`, which the existing TypeScript
wrappers load for the website.
