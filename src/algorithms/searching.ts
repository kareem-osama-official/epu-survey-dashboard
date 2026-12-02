import { countCompare, type OpCounter } from './complexity';
import type { Comparator } from './sorting';

/**
 * @book Algorithms Ch3.3 – Binary Search
 * @time O(log n)
 * @space O(1)
 * البحث الثنائي في مصفوفة مرتبة لإرجاع فهرس العنصر المطلوب أو -1 عند عدم وجوده.
 */
export function binarySearch<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  let lo = 0;
  let hi = sorted.length - 1;

  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const diff = countCompare(cmp, sorted[mid] as T, target, counter);
    if (diff === 0) return mid;
    if (diff < 0) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return -1;
}

/**
 * @book Algorithms Ch3.3 – Lower Bound
 * @time O(log n)
 * @space O(1)
 * إيجاد أول فهرس في مصفوفة مرتبة يحقق cmp(el, target) >= 0.
 */
export function lowerBound<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  let lo = 0;
  let hi = sorted.length;

  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (countCompare(cmp, sorted[mid] as T, target, counter) < 0) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  return lo;
}

/**
 * @book Algorithms Ch3.3 – Upper Bound
 * @time O(log n)
 * @space O(1)
 * إيجاد أول فهرس في مصفوفة مرتبة يحقق cmp(el, target) > 0.
 */
export function upperBound<T>(
  sorted: readonly T[],
  target: T,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  let lo = 0;
  let hi = sorted.length;

  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (countCompare(cmp, sorted[mid] as T, target, counter) <= 0) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  return lo;
}
