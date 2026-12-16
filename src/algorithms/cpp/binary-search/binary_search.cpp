#include "../wasm_support.hpp"

namespace {
using algo_support::compare;
}

extern "C" {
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
}
