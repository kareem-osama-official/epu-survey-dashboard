#include <algorithm>
#include <cmath>
#include <cstdint>
#include <limits>
#include <numeric>
#include <queue>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace {
void compare_count(int* metrics) { if (metrics) ++metrics[0]; }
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
}

extern "C" {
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
}
