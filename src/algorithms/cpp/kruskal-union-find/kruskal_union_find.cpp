#include "../wasm_support.hpp"
#include "../graph-adjacency-list/graph_common.hpp"
#include <algorithm>
#include <numeric>
#include <vector>

namespace {
using algo_support::compare_count;
using algo_graph::Edge;
using algo_graph::add_undirected;
using algo_graph::read_edges;
class DisjointSet {
 public:
  explicit DisjointSet(int size)
      : parent_(std::max(0, size)), rank_(std::max(0, size), 0),
        components_(std::max(0, size)) {
    std::iota(parent_.begin(), parent_.end(), 0);
  }

  int find(int value) {
    int root = value;
    while (parent_[root] != root) root = parent_[root];
    while (value != root) {
      const int next = parent_[value];
      parent_[value] = root;
      value = next;
    }
    return root;
  }

  bool unite(int left, int right) {
    int a = find(left);
    int b = find(right);
    if (a == b) return false;
    if (rank_[a] < rank_[b]) {
      parent_[a] = b;
    } else if (rank_[a] > rank_[b]) {
      parent_[b] = a;
    } else {
      parent_[b] = a;
      ++rank_[a];
    }
    --components_;
    return true;
  }

  int count() const { return components_; }

 private:
  std::vector<int> parent_;
  std::vector<int> rank_;
  int components_;
};

std::vector<Edge> sorted_valid_edges(int size, const double* edges, int count,
                                     int* metrics) {
  const auto input = read_edges(edges, count);
  std::vector<Edge> result;
  result.reserve(input.size());
  for (const Edge& edge : input) {
    if (edge.from >= 0 && edge.to >= 0 && edge.from < size && edge.to < size) {
      result.push_back(edge);
    }
  }
  std::vector<Edge> auxiliary(result.size());
  for (std::size_t width = 1; width < result.size(); width *= 2) {
    for (std::size_t low = 0; low < result.size(); low += width * 2) {
      const std::size_t middle = std::min(low + width, result.size());
      const std::size_t high = std::min(low + width * 2, result.size());
      std::size_t left = low;
      std::size_t right = middle;
      for (std::size_t out = low; out < high; ++out) {
        if (left == middle) {
          auxiliary[out] = result[right++];
        } else if (right == high) {
          auxiliary[out] = result[left++];
        } else {
          compare_count(metrics);
          auxiliary[out] = result[left].weight <= result[right].weight
                               ? result[left++]
                               : result[right++];
        }
      }
    }
    result.swap(auxiliary);
  }
  return result;
}
}

extern "C" {
void* algo_uf_create(int size) { return new DisjointSet(size); }

int algo_uf_find(void* handle, int value) {
  if (!handle) return -1;
  return static_cast<DisjointSet*>(handle)->find(value);
}

int algo_uf_union(void* handle, int left, int right) {
  if (!handle) return 0;
  return static_cast<DisjointSet*>(handle)->unite(left, right) ? 1 : 0;
}

int algo_uf_connected(void* handle, int left, int right) {
  if (!handle) return 0;
  auto* set = static_cast<DisjointSet*>(handle);
  return set->find(left) == set->find(right) ? 1 : 0;
}

int algo_uf_count(void* handle) {
  if (!handle) return 0;
  return static_cast<DisjointSet*>(handle)->count();
}

void algo_uf_destroy(void* handle) { delete static_cast<DisjointSet*>(handle); }

int algo_kruskal(int size, const double* edge_data, int edge_count,
                 int* output, int* metrics) {
  if (size <= 1) return 0;
  const auto edges = sorted_valid_edges(size, edge_data, edge_count, metrics);
  DisjointSet set(size);
  int count = 0;
  for (const Edge& edge : edges) {
    if (set.unite(edge.from, edge.to)) {
      output[count++] = edge.index;
      if (count == size - 1) break;
    }
  }
  return count;
}

int algo_mst_clusters(int size, const double* edge_data, int edge_count,
                      int clusters, int* labels, int* metrics) {
  if (size <= 0) return 0;
  const int target = std::max(1, std::min(size, clusters));
  const auto edges = sorted_valid_edges(size, edge_data, edge_count, metrics);
  DisjointSet set(size);
  std::vector<Edge> tree;
  for (const Edge& edge : edges) {
    if (set.unite(edge.from, edge.to)) {
      tree.push_back(edge);
      if (static_cast<int>(tree.size()) == size - 1) break;
    }
  }
  const int cuts = std::min(target - 1, static_cast<int>(tree.size()));
  std::vector<std::vector<int>> adjacency(size);
  for (int i = 0; i < static_cast<int>(tree.size()) - cuts; ++i) {
    const Edge& edge = tree[i];
    adjacency[edge.from].push_back(edge.to);
    if (edge.from != edge.to) adjacency[edge.to].push_back(edge.from);
  }
  std::fill(labels, labels + size, -1);
  int label = 0;
  for (int start = 0; start < size; ++start) {
    if (labels[start] >= 0) continue;
    std::vector<int> stack{start};
    labels[start] = label;
    while (!stack.empty()) {
      const int node = stack.back();
      stack.pop_back();
      for (int neighbor : adjacency[node]) {
        if (labels[neighbor] < 0) {
          labels[neighbor] = label;
          stack.push_back(neighbor);
        }
      }
    }
    ++label;
  }
  return label;
}
}
