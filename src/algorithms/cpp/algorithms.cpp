#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <limits>
#include <queue>
#include <emscripten.h>
#include <numeric>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

EM_JS(int, compare_items, (int left, int right), {
  return Module.__compareItems(left, right) | 0;
});

namespace {

void compare_count(int* metrics) {
  if (metrics) ++metrics[0];
}

void swap_count(int* metrics) {
  if (metrics) ++metrics[1];
}

int compare(int left, int right, int* metrics) {
  compare_count(metrics);
  return compare_items(left, right);
}

void swap_values(int* values, int left, int right, int* metrics) {
  if (left == right) return;
  std::swap(values[left], values[right]);
  swap_count(metrics);
}

void insertion_range(int* values, int low, int high, int* metrics) {
  for (int i = low + 1; i <= high; ++i) {
    const int key = values[i];
    int j = i - 1;
    while (j >= low && compare(values[j], key, metrics) > 0) {
      values[j + 1] = values[j];
      swap_count(metrics);
      --j;
    }
    values[j + 1] = key;
  }
}

void merge_ranges(int* values, int* auxiliary, int low, int middle, int high,
                  int* metrics) {
  for (int i = low; i <= high; ++i) auxiliary[i] = values[i];
  int left = low;
  int right = middle + 1;
  for (int out = low; out <= high; ++out) {
    if (left > middle) {
      values[out] = auxiliary[right++];
    } else if (right > high) {
      values[out] = auxiliary[left++];
    } else if (compare(auxiliary[left], auxiliary[right], metrics) <= 0) {
      values[out] = auxiliary[left++];
    } else {
      values[out] = auxiliary[right++];
      swap_count(metrics);
    }
  }
}

void merge_sort_range(int* values, int* auxiliary, int low, int high,
                      int* metrics) {
  if (low >= high) return;
  const int middle = low + (high - low) / 2;
  merge_sort_range(values, auxiliary, low, middle, metrics);
  merge_sort_range(values, auxiliary, middle + 1, high, metrics);
  merge_ranges(values, auxiliary, low, middle, high, metrics);
}

int hoare_partition(int* values, int low, int high, int* metrics) {
  const int pivot = values[low + std::rand() % (high - low + 1)];
  int left = low - 1;
  int right = high + 1;
  while (true) {
    do {
      ++left;
    } while (compare(values[left], pivot, metrics) < 0);
    do {
      --right;
    } while (compare(values[right], pivot, metrics) > 0);
    if (left >= right) return right;
    swap_values(values, left, right, metrics);
  }
}

void quick_sort_range(int* values, int low, int high, int* metrics) {
  constexpr int insertion_cutoff = 10;
  if (high <= low) return;
  if (high - low + 1 <= insertion_cutoff) {
    insertion_range(values, low, high, metrics);
    return;
  }
  const int split = hoare_partition(values, low, high, metrics);
  quick_sort_range(values, low, split, metrics);
  quick_sort_range(values, split + 1, high, metrics);
}

int quick_select_range(int* values, int low, int high, int k, int* metrics) {
  while (low <= high) {
    if (low == high) return values[low];
    const int pivot = values[low + std::rand() % (high - low + 1)];
    int less = low;
    int current = low;
    int greater = high;
    while (current <= greater) {
      const int order = compare(values[current], pivot, metrics);
      if (order < 0) {
        swap_values(values, less++, current++, metrics);
      } else if (order > 0) {
        swap_values(values, current, greater--, metrics);
      } else {
        ++current;
      }
    }
    if (k < less) {
      high = less - 1;
    } else if (k > greater) {
      low = greater + 1;
    } else {
      return values[k];
    }
  }
  return -1;
}

struct Heap {
  std::vector<int> values;
};

void heap_sift_up(Heap* heap, int index, int* metrics) {
  while (index > 0) {
    const int parent = (index - 1) / 2;
    if (compare(heap->values[index], heap->values[parent], metrics) >= 0) break;
    std::swap(heap->values[index], heap->values[parent]);
    swap_count(metrics);
    index = parent;
  }
}

void heap_sift_down(Heap* heap, int index, int* metrics) {
  const int size = static_cast<int>(heap->values.size());
  while (true) {
    const int left = index * 2 + 1;
    const int right = left + 1;
    int best = index;
    if (left < size &&
        compare(heap->values[left], heap->values[best], metrics) < 0) {
      best = left;
    }
    if (right < size &&
        compare(heap->values[right], heap->values[best], metrics) < 0) {
      best = right;
    }
    if (best == index) return;
    std::swap(heap->values[index], heap->values[best]);
    swap_count(metrics);
    index = best;
  }
}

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

struct Edge {
  int from;
  int to;
  double weight;
  int index;
};

std::vector<Edge> read_edges(const double* edges, int count) {
  std::vector<Edge> result;
  result.reserve(std::max(0, count));
  for (int i = 0; i < count; ++i) {
    const double* edge = edges + i * 3;
    result.push_back({static_cast<int>(edge[0]), static_cast<int>(edge[1]),
                      edge[2], i});
  }
  return result;
}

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

double item_ratio(int index, const double* weights, const double* values) {
  if (weights[index] <= 0) return values[index] > 0 ? INFINITY : 0;
  return values[index] / weights[index];
}

void stable_sort_by_ratio(std::vector<int>& indices, const double* weights,
                          const double* values, int* metrics) {
  std::vector<int> auxiliary(indices.size());
  for (std::size_t width = 1; width < indices.size(); width *= 2) {
    for (std::size_t low = 0; low < indices.size(); low += width * 2) {
      const std::size_t middle = std::min(low + width, indices.size());
      const std::size_t high = std::min(low + width * 2, indices.size());
      std::size_t left = low;
      std::size_t right = middle;
      for (std::size_t out = low; out < high; ++out) {
        if (left == middle) {
          auxiliary[out] = indices[right++];
        } else if (right == high) {
          auxiliary[out] = indices[left++];
        } else {
          compare_count(metrics);
          auxiliary[out] =
              item_ratio(indices[left], weights, values) >=
                      item_ratio(indices[right], weights, values)
                  ? indices[left++]
                  : indices[right++];
        }
      }
    }
    indices.swap(auxiliary);
  }
}

struct DistanceEntry {
  int node;
  double distance;
};

struct PlannerAction {
  int target;
  double effect;
  double cost;
};

struct PlannerNode {
  double means[5];
  std::vector<unsigned char> used;
  std::vector<int> plan;
  double cost;
  double priority;
  std::uint64_t sequence;
};

double planner_mean(const double* means) {
  double sum = 0;
  for (int section = 0; section < 5; ++section) sum += means[section];
  return sum / 5;
}

double planner_heuristic(const double* means, const unsigned char* used,
                         const double* effects, const double* costs,
                         int action_count, double threshold) {
  const double gap = std::max(0.0, threshold - planner_mean(means));
  if (gap == 0) return 0;
  double best_rate = 0;
  for (int i = 0; i < action_count; ++i) {
    if (!used[i] && costs[i] > 0 && effects[i] > 0) {
      best_rate = std::max(best_rate, effects[i] / 5 / costs[i]);
    }
  }
  return best_rate <= 0 ? INFINITY : gap / best_rate;
}

double planner_heuristic_actions(const PlannerNode& node,
                                 const PlannerAction* actions,
                                 int action_count, double threshold) {
  const double gap = std::max(0.0, threshold - planner_mean(node.means));
  if (gap == 0) return 0;
  double best_rate = 0;
  for (int i = 0; i < action_count; ++i) {
    if (!node.used[i] && actions[i].cost > 0 && actions[i].effect > 0) {
      best_rate =
          std::max(best_rate, actions[i].effect / 5 / actions[i].cost);
    }
  }
  return best_rate <= 0 ? INFINITY : gap / best_rate;
}

std::string planner_key(const std::vector<unsigned char>& used) {
  if (used.empty()) return {};
  return std::string(reinterpret_cast<const char*>(used.data()), used.size());
}

struct PlannerNodeWorse {
  int algorithm;
  bool operator()(const PlannerNode& left, const PlannerNode& right) const {
    if (left.priority != right.priority) {
      return left.priority > right.priority;
    }
    if (left.cost != right.cost) {
      return algorithm == 4 ? left.cost < right.cost : left.cost > right.cost;
    }
    return left.sequence > right.sequence;
  }
};

struct PlannerResult {
  bool found;
  PlannerNode node;
  std::uint32_t expanded;
  std::uint32_t max_frontier;
};

PlannerNode make_planner_child(const PlannerNode& current, int action_index,
                               const PlannerAction* actions) {
  PlannerNode next = current;
  const PlannerAction& action = actions[action_index];
  next.means[action.target] =
      std::min(5.0, next.means[action.target] + action.effect);
  next.used[action_index] = 1;
  next.plan.push_back(action_index);
  next.cost += action.cost;
  return next;
}

PlannerResult run_planner(int algorithm, const double* initial_means,
                          const unsigned char* initial_used,
                          const PlannerAction* actions, int action_count,
                          double threshold) {
  PlannerNode start{};
  std::copy(initial_means, initial_means + 5, start.means);
  start.used.assign(action_count, 0);
  for (int i = 0; i < action_count; ++i) {
    start.used[i] = initial_used[i];
  }
  start.cost = 0;
  start.priority = 0;
  start.sequence = 0;
  const auto priority_for = [&](const PlannerNode& node) {
    if (algorithm == 2) return node.cost;
    const double h =
        planner_heuristic_actions(node, actions, action_count, threshold);
    return algorithm == 3 ? h : node.cost + h;
  };
  const double start_mean = planner_mean(start.means);
  if (start_mean >= threshold) return {true, start, 1, 1};

  PlannerNode best = start;
  double best_mean = start_mean;
  std::uint32_t expanded = 0;
  std::uint32_t max_frontier = 1;
  std::uint64_t next_sequence = 1;

  if (algorithm == 0 || algorithm == 1) {
    std::vector<PlannerNode> frontier{start};
    std::size_t head = 0;
    std::unordered_set<std::string> explored;
    explored.insert(planner_key(start.used));

    while (algorithm == 0 ? head < frontier.size() : !frontier.empty()) {
      const std::size_t frontier_size =
          algorithm == 0 ? frontier.size() - head : frontier.size();
      max_frontier =
          std::max(max_frontier, static_cast<std::uint32_t>(frontier_size));
      PlannerNode current;
      if (algorithm == 0) {
        current = frontier[head++];
      } else {
        current = std::move(frontier.back());
        frontier.pop_back();
      }
      ++expanded;
      const double current_mean = planner_mean(current.means);
      if (current_mean > best_mean) {
        best_mean = current_mean;
        best = current;
      }
      if (algorithm == 1 && current_mean >= threshold) {
        return {true, std::move(current), expanded, max_frontier};
      }

      for (int action_index = algorithm == 0 ? 0 : action_count - 1;
           algorithm == 0 ? action_index < action_count : action_index >= 0;
           algorithm == 0 ? ++action_index : --action_index) {
        if (current.used[action_index]) continue;
        PlannerNode next =
            make_planner_child(current, action_index, actions);
        const std::string key = planner_key(next.used);
        if (!explored.insert(key).second) continue;

        const double next_mean = planner_mean(next.means);
        if (algorithm == 0 && next_mean >= threshold) {
          const std::size_t pending = frontier.size() - head;
          max_frontier = std::max(
              max_frontier, static_cast<std::uint32_t>(pending + 1));
          return {true, std::move(next), expanded, max_frontier};
        }
        if (next_mean > best_mean) {
          best_mean = next_mean;
          best = next;
        }
        next.sequence = next_sequence++;
        frontier.push_back(std::move(next));
      }
    }
    return {false, std::move(best), expanded, max_frontier};
  }

  std::priority_queue<PlannerNode, std::vector<PlannerNode>, PlannerNodeWorse>
      frontier(PlannerNodeWorse{algorithm});
  start.priority = priority_for(start);
  frontier.push(start);
  std::unordered_set<std::string> explored;
  std::unordered_map<std::string, double> best_cost_seen;
  best_cost_seen.emplace(planner_key(start.used), 0);

  while (!frontier.empty()) {
    max_frontier = std::max(
        max_frontier, static_cast<std::uint32_t>(frontier.size()));
    PlannerNode current = frontier.top();
    frontier.pop();
    const std::string current_key = planner_key(current.used);
    if (!explored.insert(current_key).second) continue;
    ++expanded;

    const double current_mean = planner_mean(current.means);
    if (current_mean > best_mean) {
      best_mean = current_mean;
      best = current;
    }
    if (current_mean >= threshold) {
      return {true, std::move(current), expanded, max_frontier};
    }

    for (int action_index = 0; action_index < action_count; ++action_index) {
      if (current.used[action_index]) continue;
      PlannerNode next = make_planner_child(current, action_index, actions);
      const std::string key = planner_key(next.used);
      if (explored.find(key) != explored.end()) continue;
      const auto previous_cost = best_cost_seen.find(key);
      if (previous_cost != best_cost_seen.end() &&
          next.cost >= previous_cost->second) {
        continue;
      }

      next.priority = priority_for(next);
      if (std::isinf(next.priority) && algorithm != 2) {
        const double next_mean = planner_mean(next.means);
        if (next_mean > best_mean) {
          best_mean = next_mean;
          best = next;
        }
        continue;
      }

      best_cost_seen[key] = next.cost;
      next.sequence = next_sequence++;
      frontier.push(std::move(next));
    }
  }
  return {false, std::move(best), expanded, max_frontier};
}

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

void add_undirected(std::vector<std::vector<std::pair<int, double>>>& adjacency,
                    const Edge& edge) {
  adjacency[edge.from].push_back({edge.to, edge.weight});
  if (edge.from != edge.to) {
    adjacency[edge.to].push_back({edge.from, edge.weight});
  }
}

}  // namespace

extern "C" {

int algo_insertion_sort(int* values, int size, int* metrics) {
  if (size > 1) insertion_range(values, 0, size - 1, metrics);
  return size;
}

int algo_merge_sort(int* values, int size, int* metrics) {
  if (size <= 1) return size;
  int* auxiliary = static_cast<int*>(std::malloc(sizeof(int) * size));
  if (!auxiliary) return -1;
  merge_sort_range(values, auxiliary, 0, size - 1, metrics);
  std::free(auxiliary);
  return size;
}

int algo_quick_sort(int* values, int size, int* metrics) {
  if (size > 1) quick_sort_range(values, 0, size - 1, metrics);
  return size;
}

int algo_binary_search(const int* values, int size, int target, int* metrics) {
  int low = 0;
  int high = size - 1;
  while (low <= high) {
    const int middle = low + (high - low) / 2;
    const int order = compare(values[middle], target, metrics);
    if (order == 0) return middle;
    if (order < 0) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return -1;
}

int algo_bound(const int* values, int size, int target, int upper,
               int* metrics) {
  int low = 0;
  int high = size;
  while (low < high) {
    const int middle = low + (high - low) / 2;
    const int order = compare(values[middle], target, metrics);
    if (upper ? order <= 0 : order < 0) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

int algo_quick_select(int* values, int size, int k, int* metrics) {
  if (size <= 0 || k < 0 || k >= size) return -1;
  return quick_select_range(values, 0, size - 1, k, metrics);
}

void* algo_heap_create() { return new Heap(); }

int algo_heap_push(void* handle, int value, int* metrics) {
  if (!handle) return -1;
  auto* heap = static_cast<Heap*>(handle);
  heap->values.push_back(value);
  heap_sift_up(heap, static_cast<int>(heap->values.size()) - 1, metrics);
  return static_cast<int>(heap->values.size());
}

int algo_heap_pop(void* handle, int* metrics) {
  if (!handle) return -1;
  auto* heap = static_cast<Heap*>(handle);
  if (heap->values.empty()) return -1;
  const int top = heap->values.front();
  if (heap->values.size() == 1) {
    heap->values.pop_back();
    return top;
  }
  heap->values.front() = heap->values.back();
  heap->values.pop_back();
  heap_sift_down(heap, 0, metrics);
  return top;
}

int algo_heap_peek(void* handle) {
  if (!handle) return -1;
  const auto* heap = static_cast<Heap*>(handle);
  return heap->values.empty() ? -1 : heap->values.front();
}

int algo_heap_size(void* handle) {
  if (!handle) return 0;
  return static_cast<int>(static_cast<Heap*>(handle)->values.size());
}

int algo_heap_get(void* handle, int index) {
  if (!handle) return -1;
  const auto* heap = static_cast<Heap*>(handle);
  if (index < 0 || index >= static_cast<int>(heap->values.size())) return -1;
  return heap->values[index];
}

void algo_heap_destroy(void* handle) { delete static_cast<Heap*>(handle); }

int algo_top_k(const int* values, int size, int k, int* output, int* metrics) {
  if (k <= 0 || size <= 0) return 0;
  const int limit = std::min(size, k);
  Heap heap;
  heap.values.reserve(limit);
  for (int i = 0; i < size; ++i) {
    if (static_cast<int>(heap.values.size()) < limit) {
      heap.values.push_back(values[i]);
      heap_sift_up(&heap, static_cast<int>(heap.values.size()) - 1, metrics);
    } else if (compare(heap.values.front(), values[i], metrics) < 0) {
      heap.values.front() = values[i];
      heap_sift_down(&heap, 0, metrics);
    }
  }
  int count = 0;
  while (!heap.values.empty()) {
    output[count++] = heap.values.front();
    if (heap.values.size() == 1) {
      heap.values.pop_back();
    } else {
      heap.values.front() = heap.values.back();
      heap.values.pop_back();
      heap_sift_down(&heap, 0, metrics);
    }
  }
  std::reverse(output, output + count);
  return count;
}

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

int algo_greedy_knapsack(int size, const double* weights, const double* values,
                         int capacity, int* chosen, double* totals,
                         int* metrics) {
  std::vector<int> order(size);
  std::iota(order.begin(), order.end(), 0);
  stable_sort_by_ratio(order, weights, values, metrics);
  double remaining = std::max(0, capacity);
  totals[0] = 0;
  totals[1] = 0;
  int count = 0;
  for (int index : order) {
    if (weights[index] < 0 || weights[index] > remaining) continue;
    chosen[count++] = index;
    remaining -= weights[index];
    totals[0] += values[index];
    totals[1] += weights[index];
  }
  return count;
}

int algo_dp_knapsack(int size, const double* weights, const double* values,
                     int capacity, int* chosen, double* table) {
  const int cap = std::max(0, capacity);
  const int columns = cap + 1;
  std::fill(chosen, chosen + size, 0);
  std::fill(table, table + static_cast<std::size_t>(size + 1) * columns, 0);
  for (int i = 1; i <= size; ++i) {
    for (int w = 0; w <= cap; ++w) {
      const double skip = table[(i - 1) * columns + w];
      const double weight = weights[i - 1];
      if (weight >= 0 && weight <= w) {
        const double take = table[(i - 1) * columns +
                                  (w - static_cast<int>(weight))] +
                            values[i - 1];
        table[i * columns + w] = std::max(skip, take);
      } else {
        table[i * columns + w] = skip;
      }
    }
  }
  int remaining = cap;
  for (int i = size; i > 0; --i) {
    if (table[i * columns + remaining] !=
        table[(i - 1) * columns + remaining]) {
      chosen[i - 1] = 1;
      remaining -= static_cast<int>(weights[i - 1]);
    }
  }
  return columns;
}

namespace {
void knapsack_dfs(int index, int size, int capacity, const double* weights,
                  const double* values, const std::vector<int>& order,
                  double current_weight, double current_value,
                  std::vector<int>& current, std::vector<int>& best,
                  double& best_weight, double& best_value,
                  std::uint32_t& visited) {
  ++visited;
  if (current_weight > capacity) return;
  if (current_value > best_value) {
    best_value = current_value;
    best_weight = current_weight;
    best = current;
  }
  if (index >= size) return;
  double bound = current_value;
  double total_weight = current_weight;
  for (int j = index; j < size; ++j) {
    const int item = order[j];
    if (weights[item] < 0) continue;
    if (total_weight + weights[item] <= capacity) {
      total_weight += weights[item];
      bound += values[item];
    } else {
      const double available = capacity - total_weight;
      if (weights[item] > 0) {
        bound += (values[item] / weights[item]) * available;
      }
      break;
    }
  }
  if (bound <= best_value) return;
  const int item = order[index];
  if (weights[item] >= 0 && current_weight + weights[item] <= capacity) {
    current.push_back(item);
    knapsack_dfs(index + 1, size, capacity, weights, values, order,
                 current_weight + weights[item], current_value + values[item],
                 current, best, best_weight, best_value, visited);
    current.pop_back();
  }
  knapsack_dfs(index + 1, size, capacity, weights, values, order, current_weight,
               current_value, current, best, best_weight, best_value, visited);
}
}  // namespace

int algo_backtracking_knapsack(int size, const double* weights,
                               const double* values, int capacity, int* chosen,
                               double* totals, std::uint32_t* nodes_visited) {
  std::vector<int> order(size);
  std::iota(order.begin(), order.end(), 0);
  stable_sort_by_ratio(order, weights, values, nullptr);
  std::vector<int> current;
  std::vector<int> best;
  double best_weight = 0;
  double best_value = 0;
  std::uint32_t visited = 0;
  knapsack_dfs(0, size, std::max(0, capacity), weights, values, order, 0, 0,
               current, best, best_weight, best_value, visited);
  for (int i = 0; i < static_cast<int>(best.size()); ++i) chosen[i] = best[i];
  totals[0] = best_value;
  totals[1] = best_weight;
  *nodes_visited = visited;
  return static_cast<int>(best.size());
}

int algo_levenshtein(const int* left, int left_size, const int* right,
                     int right_size) {
  std::vector<int> previous(right_size + 1);
  std::vector<int> current(right_size + 1);
  std::iota(previous.begin(), previous.end(), 0);
  for (int i = 1; i <= left_size; ++i) {
    current[0] = i;
    for (int j = 1; j <= right_size; ++j) {
      current[j] =
          left[i - 1] == right[j - 1]
              ? previous[j - 1]
              : 1 + std::min({previous[j], current[j - 1], previous[j - 1]});
    }
    previous.swap(current);
  }
  return previous[right_size];
}

int algo_levenshtein_table(const int* left, int left_size, const int* right,
                           int right_size, int* table) {
  const int columns = right_size + 1;
  for (int i = 0; i <= left_size; ++i) table[i * columns] = i;
  for (int j = 0; j <= right_size; ++j) table[j] = j;
  for (int i = 1; i <= left_size; ++i) {
    for (int j = 1; j <= right_size; ++j) {
      const int previous = table[(i - 1) * columns + j - 1];
      table[i * columns + j] =
          left[i - 1] == right[j - 1]
              ? previous
              : 1 + std::min({table[(i - 1) * columns + j],
                              table[i * columns + j - 1], previous});
    }
  }
  return (left_size + 1) * columns;
}

double algo_planner_heuristic(const double* means, const double* effects,
                              const double* costs, const int* initial_used,
                              int action_count, double threshold) {
  std::vector<unsigned char> used(action_count, 0);
  for (int i = 0; i < action_count; ++i) {
    used[i] = initial_used[i] != 0;
  }
  return planner_heuristic(means, used.data(), effects, costs, action_count,
                           threshold);
}

int algo_plan(int algorithm, const double* initial_means,
              const double* effects, const double* costs, const int* targets,
              const int* initial_used, int action_count, double threshold,
              int* plan_output, double* result_output) {
  if (algorithm < 0 || algorithm > 4) return -1;
  std::vector<PlannerAction> actions(action_count);
  std::vector<unsigned char> used(action_count, 0);
  for (int i = 0; i < action_count; ++i) {
    if (targets[i] < 0 || targets[i] >= 5) return -1;
    actions[i] = {targets[i], effects[i], costs[i]};
    used[i] = initial_used[i] != 0;
  }
  const PlannerResult result =
      run_planner(algorithm, initial_means, used.data(), actions.data(),
                  action_count, threshold);
  for (std::size_t i = 0; i < result.node.plan.size(); ++i) {
    plan_output[i] = result.node.plan[i];
  }
  result_output[0] = result.found ? 1 : 0;
  result_output[1] = result.node.cost;
  result_output[2] = planner_mean(result.node.means);
  result_output[3] = result.expanded;
  result_output[4] = result.max_frontier;
  return static_cast<int>(result.node.plan.size());
}

}  // extern "C"
