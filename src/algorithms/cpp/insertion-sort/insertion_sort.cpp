#include "../wasm_support.hpp"
#include <algorithm>
#include <cstdlib>

namespace {
using algo_support::compare;
using algo_support::swap_count;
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
}

extern "C" {
int algo_insertion_sort(int* values, int size, int* metrics) {
  if (size > 1) insertion_range(values, 0, size - 1, metrics);
  return size;
}
}
