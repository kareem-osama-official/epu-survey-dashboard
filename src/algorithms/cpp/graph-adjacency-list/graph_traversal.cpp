#include "graph_common.hpp"
#include <utility>
#include <vector>

namespace {
using algo_graph::Edge;
using algo_graph::add_undirected;
using algo_graph::read_edges;
}

extern "C" {
int algo_bfs(int size, const double* edge_data, int edge_count, int start,
             int* output) {
  if (start < 0 || start >= size) return 0;
  const auto edges = read_edges(edge_data, edge_count);
  std::vector<std::vector<std::pair<int, double>>> adjacency(size);
  for (const Edge& edge : edges) {
    if (edge.from >= 0 && edge.to >= 0 && edge.from < size && edge.to < size) {
      add_undirected(adjacency, edge);
    }
  }
  std::vector<unsigned char> visited(size, 0);
  std::vector<int> queue;
  queue.reserve(size);
  queue.push_back(start);
  visited[start] = 1;
  int count = 0;
  for (std::size_t head = 0; head < queue.size(); ++head) {
    const int node = queue[head];
    output[count++] = node;
    for (const auto& neighbor : adjacency[node]) {
      if (!visited[neighbor.first]) {
        visited[neighbor.first] = 1;
        queue.push_back(neighbor.first);
      }
    }
  }
  return count;
}

int algo_dfs_components(int size, const double* edge_data, int edge_count,
                        int* flattened, int* offsets) {
  const auto edges = read_edges(edge_data, edge_count);
  std::vector<std::vector<std::pair<int, double>>> adjacency(size);
  for (const Edge& edge : edges) {
    if (edge.from >= 0 && edge.to >= 0 && edge.from < size && edge.to < size) {
      add_undirected(adjacency, edge);
    }
  }
  std::vector<unsigned char> visited(size, 0);
  int count = 0;
  int components = 0;
  offsets[0] = 0;
  for (int start = 0; start < size; ++start) {
    if (visited[start]) continue;
    std::vector<int> stack{start};
    visited[start] = 1;
    while (!stack.empty()) {
      const int node = stack.back();
      stack.pop_back();
      flattened[count++] = node;
      for (const auto& neighbor : adjacency[node]) {
        if (!visited[neighbor.first]) {
          visited[neighbor.first] = 1;
          stack.push_back(neighbor.first);
        }
      }
    }
    offsets[++components] = count;
  }
  return components;
}
}
