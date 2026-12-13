import {
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  readInt32,
  withComparator,
  withMetrics,
} from './wasmRuntime';
import type { OpCounter } from './complexity';

export type Comparator<T> = (a: T, b: T) => number;

type SortEntryPoint = (
  values: number,
  size: number,
  metrics: number
) => number;

function sort<T>(
  items: readonly T[],
  compare: Comparator<T>,
  counter: OpCounter | undefined,
  run: SortEntryPoint
): T[] {
  getAlgorithmsWasm();
  const pointer = allocateInt32(items.map((_, index) => index));
  try {
    return withComparator(
      (left, right) => compare(items[left] as T, items[right] as T),
      () =>
        withMetrics(counter, (metrics) => {
          if (run(pointer, items.length, metrics) < 0) {
            throw new Error('The C++ sorting algorithm could not allocate memory.');
          }
          return readInt32(pointer, items.length).map((index) => items[index] as T);
        })
    );
  } finally {
    freePointers(pointer);
  }
}

/**
 * Stable insertion sort implemented in C++ and returned as a new array.
 */
export function insertionSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  return sort(arr, cmp, counter, getAlgorithmsWasm()._algo_insertion_sort);
}

/**
 * Stable merge sort implemented in C++ and returned as a new array.
 */
export function mergeSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  return sort(arr, cmp, counter, getAlgorithmsWasm()._algo_merge_sort);
}

/**
 * Randomized quick sort implemented in C++ and returned as a new array.
 */
export function quickSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  return sort(arr, cmp, counter, getAlgorithmsWasm()._algo_quick_sort);
}
