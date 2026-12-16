#pragma once
#include <algorithm>
#include <utility>
#include <vector>
namespace algo_graph {
struct Edge { int from; int to; double weight; int index; };
inline std::vector<Edge> read_edges(const double* edges, int count) {
  std::vector<Edge> result;
  result.reserve(std::max(0, count));
  for (int i = 0; i < count; ++i) {
    const double* edge = edges + i * 3;
    result.push_back({static_cast<int>(edge[0]), static_cast<int>(edge[1]), edge[2], i});
  }
  return result;
}
inline void add_undirected(std::vector<std::vector<std::pair<int, double>>>& adjacency,
                           const Edge& edge) {
  adjacency[edge.from].push_back({edge.to, edge.weight});
  if (edge.from != edge.to) adjacency[edge.to].push_back({edge.from, edge.weight});
}
}  // namespace algo_graph
