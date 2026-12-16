import {
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  withComparator,
  withMetrics,
} from './wasmRuntime';
import type { OpCounter } from './complexity';
import type { Comparator } from './sorting';

function bound<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  upper: boolean,
  counter?: OpCounter
): number {
  const module = getAlgorithmsWasm();
  const values = allocateInt32(sorted.map((_, index) => index));
  try {
    return withComparator(
      (left, right) =>
        cmp(
          sorted[left] as T,
          right === sorted.length ? target : (sorted[right] as T)
        ),
      () =>
        withMetrics(counter, (metrics) =>
          module._algo_bound(values, sorted.length, sorted.length, Number(upper), metrics)
        )
    );
  } finally {
    freePointers(values);
  }
}

/**
 * Binary search over a sorted array, implemented in C++.
 */
export function binarySearch<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  const module = getAlgorithmsWasm();
  const values = allocateInt32(sorted.map((_, index) => index));
  try {
    return withComparator(
      (left, right) =>
        cmp(
          sorted[left] as T,
          right === sorted.length ? target : (sorted[right] as T)
        ),
      () =>
        withMetrics(counter, (metrics) =>
          module._algo_binary_search(values, sorted.length, sorted.length, metrics)
        )
    );
  } finally {
    freePointers(values);
  }
}

/**
 * First position whose element compares greater than or equal to the target.
 */
export function lowerBound<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  return bound(sorted, target, cmp, false, counter);
}

/**
 * First position whose element compares greater than the target.
 */
export function upperBound<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  return bound(sorted, target, cmp, true, counter);
}
