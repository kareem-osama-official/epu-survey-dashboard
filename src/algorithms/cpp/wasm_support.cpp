#include "wasm_support.hpp"
#include <emscripten.h>
#include <utility>
EM_JS(int, compare_items, (int left, int right), {
  return Module.__compareItems(left, right) | 0;
});
namespace algo_support {
void compare_count(int* metrics) { if (metrics) ++metrics[0]; }
void swap_count(int* metrics) { if (metrics) ++metrics[1]; }
int compare(int left, int right, int* metrics) { compare_count(metrics); return compare_items(left, right); }
void swap_values(int* values, int left, int right, int* metrics) {
  if (left == right) return;
  std::swap(values[left], values[right]);
  swap_count(metrics);
}
}  // namespace algo_support
