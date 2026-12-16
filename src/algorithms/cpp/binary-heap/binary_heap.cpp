#include "../wasm_support.hpp"
#include <algorithm>
#include <vector>

namespace {
using algo_support::compare;
using algo_support::swap_count;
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
}

extern "C" {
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
}
