#include "../wasm_support.hpp"
#include <algorithm>
#include <cstdlib>

namespace {
using algo_support::compare;
using algo_support::swap_count;
using algo_support::swap_values;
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
}

extern "C" {
int algo_quick_sort(int* values, int size, int* metrics) {
  if (size > 1) quick_sort_range(values, 0, size - 1, metrics);
  return size;
}
}
