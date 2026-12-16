#include "../wasm_support.hpp"
#include <algorithm>
#include <cstdlib>

namespace {
using algo_support::compare;
using algo_support::swap_count;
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
}

extern "C" {
int algo_merge_sort(int* values, int size, int* metrics) {
  if (size <= 1) return size;
  int* auxiliary = static_cast<int*>(std::malloc(sizeof(int) * size));
  if (!auxiliary) return -1;
  merge_sort_range(values, auxiliary, 0, size - 1, metrics);
  std::free(auxiliary);
  return size;
}
}
