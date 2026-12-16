#include "../graph-adjacency-list/graph_common.hpp"
#include "../wasm_support.hpp"
#include <algorithm>
#include <limits>
#include <utility>
#include <vector>

namespace {
using algo_support::compare_count;
using algo_graph::Edge;
using algo_graph::add_undirected;
using algo_graph::read_edges;
struct DistanceEntry {
  int node;
  double distance;
};

void distance_heap_push(std::vector<DistanceEntry>& heap, DistanceEntry entry) {
  heap.push_back(entry);
  std::size_t index = heap.size() - 1;
  while (index > 0) {
    const std::size_t parent = (index - 1) / 2;
    if (heap[parent].distance <= heap[index].distance) break;
    std::swap(heap[parent], heap[index]);
    index = parent;
  }
}

DistanceEntry distance_heap_pop(std::vector<DistanceEntry>& heap) {
  const DistanceEntry result = heap.front();
  heap.front() = heap.back();
  heap.pop_back();
  std::size_t index = 0;
  while (index < heap.size()) {
    const std::size_t left = index * 2 + 1;
    const std::size_t right = left + 1;
    std::size_t best = index;
    if (left < heap.size() &&
        heap[left].distance < heap[best].distance) {
      best = left;
    }
    if (right < heap.size() &&
        heap[right].distance < heap[best].distance) {
      best = right;
    }
    if (best == index) break;
    std::swap(heap[index], heap[best]);
    index = best;
  }
  return result;
}
}

extern "C" {
int algo_dijkstra(int size, const double* edge_data, int edge_count, int source,
                  double* distances, int* previous, int* metrics) {
  if (size <= 0) return 0;
  std::fill(distances, distances + size,
            std::numeric_limits<double>::infinity());
  std::fill(previous, previous + size, -1);
  if (source < 0 || source >= size) return size;
  const auto edges = read_edges(edge_data, edge_count);
  std::vector<std::vector<std::pair<int, double>>> adjacency(size);
  for (const Edge& edge : edges) {
    if (edge.from >= 0 && edge.to >= 0 && edge.from < size && edge.to < size) {
      add_undirected(adjacency, edge);
    }
  }
  std::vector<DistanceEntry> frontier;
  distances[source] = 0;
  distance_heap_push(frontier, {source, 0});
  while (!frontier.empty()) {
    const DistanceEntry current = distance_heap_pop(frontier);
    if (current.distance > distances[current.node]) continue;
    for (const auto& neighbor : adjacency[current.node]) {
      if (metrics) ++metrics[0];
      const double candidate = current.distance + neighbor.second;
      if (candidate < distances[neighbor.first]) {
        distances[neighbor.first] = candidate;
        previous[neighbor.first] = current.node;
        distance_heap_push(frontier, {neighbor.first, candidate});
      }
    }
  }
  return size;
}
}
