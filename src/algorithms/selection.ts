import {
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  withComparator,
  withMetrics,
} from './wasmRuntime';
import type { OpCounter } from './complexity';
import type { Comparator } from './sorting';

/**
 * Selects the element with zero-based rank k without mutating the input.
 */
export function quickSelect<T>(
  arr: readonly T[],
  k: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): T {
  if (arr.length === 0) {
    throw new RangeError('quickSelect requires a non-empty array');
  }
  if (k < 0 || k >= arr.length) {
    throw new RangeError(`Index k=${k} is out of bounds for length ${arr.length}`);
  }

  const module = getAlgorithmsWasm();
  const values = allocateInt32(arr.map((_, index) => index));
  try {
    const selected = withComparator(
      (left, right) => cmp(arr[left] as T, arr[right] as T),
      () =>
        withMetrics(counter, (metrics) =>
          module._algo_quick_select(values, arr.length, k, metrics)
        )
    );
    if (selected < 0 || selected >= arr.length) {
      throw new Error('The C++ selection algorithm returned an invalid index.');
    }
    return arr[selected] as T;
  } finally {
    freePointers(values);
  }
}

const numberAscending = (a: number, b: number) => a - b;

/**
 * Computes the median using C++ quickselect.
 */
export function median(values: readonly number[], counter?: OpCounter): number {
  if (values.length === 0) return 0;
  const middle = Math.floor(values.length / 2);
  if (values.length % 2 === 1) {
    return quickSelect(values, middle, numberAscending, counter);
  }
  const lower = quickSelect(values, middle - 1, numberAscending, counter);
  const upper = quickSelect(values, middle, numberAscending, counter);
  return (lower + upper) / 2;
}
