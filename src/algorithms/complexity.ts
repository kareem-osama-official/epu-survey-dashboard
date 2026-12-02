/**
 * @book Algorithms Ch1 / Instrumentation
 * @time O(1) per helper call
 * @space O(1)
 * عدّاد عمليات المقارنة والتبديل وأداة قياس زمن التنفيذ بالمللي ثانية للخوارزميات.
 */

export interface OpCounter {
  comparisons: number;
  swaps: number;
}

/**
 * @book Algorithms Ch1 – Complexity Measurement
 * @time O(1)
 * @space O(1)
 * إنشاء كائن عدّاد صفري لتسجيل عدد المقارنات وعمليات التبديل.
 */
export function createCounter(): OpCounter {
  return { comparisons: 0, swaps: 0 };
}

/**
 * @book Algorithms Ch1 – Empirical Time Analysis
 * @time O(T(fn))
 * @space O(S(fn))
 * قياس الزمن الفعلي لتنفيذ دالة بالمللي ثانية باستخدام performance.now().
 */
export function measure<T>(fn: () => T): { result: T; ms: number } {
  const start = performance.now();
  const result = fn();
  const ms = performance.now() - start;
  return { result, ms };
}

/**
 * @book Algorithms Ch1 – Instrumented Comparison
 * @time O(1)
 * @space O(1)
 * مقارنة عنصرين مع تحديث عدّاد المقارنات عند تمريره.
 */
export function countCompare<T>(
  cmp: (a: T, b: T) => number,
  a: T,
  b: T,
  counter?: OpCounter
): number {
  if (counter) {
    counter.comparisons += 1;
  }
  return cmp(a, b);
}

/**
 * @book Algorithms Ch1 – Instrumented Swap
 * @time O(1)
 * @space O(1)
 * تبديل عنصرين داخل مصفوفة مع تحديث عدّاد التبديلات عند تمريره.
 */
export function swapInPlace<T>(
  arr: T[],
  i: number,
  j: number,
  counter?: OpCounter
): void {
  if (i === j) return;
  const temp = arr[i] as T;
  arr[i] = arr[j] as T;
  arr[j] = temp;
  if (counter) {
    counter.swaps += 1;
  }
}
