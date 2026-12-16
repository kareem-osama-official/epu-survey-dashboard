#include "../wasm_support.hpp"
#include <cstdlib>

namespace {
using algo_support::compare;
using algo_support::swap_values;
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
}

extern "C" {
int algo_quick_select(int* values, int size, int k, int* metrics) {
  if (size <= 0 || k < 0 || k >= size) return -1;
  return quick_select_range(values, 0, size - 1, k, metrics);
}
}
