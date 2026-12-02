import { countCompare, swapInPlace, type OpCounter } from './complexity';
import type { Comparator } from './sorting';

/**
 * @book Algorithms Ch3.4 – Randomized Quickselect
 * @time O(n) expected, O(n²) worst-case
 * @space O(n) for non-mutating copy
 * اختيار العنصر ذي الترتيب k (يبدأ من 0) دون ترتيب المصفوفة بالكامل ودون تعديل الأصل.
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

  const work = [...arr];
  let lo = 0;
  let hi = work.length - 1;

  while (lo <= hi) {
    if (lo === hi) return work[lo] as T;

    const pivotIdx = lo + Math.floor(Math.random() * (hi - lo + 1));
    const pivot = work[pivotIdx] as T;

    // تقسيم ثلاثي (Dutch National Flag) يضمن كفاءة خطية حتى مع كثرة القيم المتكررة
    let lt = lo;
    let i = lo;
    let gt = hi;

    while (i <= gt) {
      const diff = countCompare(cmp, work[i] as T, pivot, counter);
      if (diff < 0) {
        swapInPlace(work, lt, i, counter);
        lt += 1;
        i += 1;
      } else if (diff > 0) {
        swapInPlace(work, i, gt, counter);
        gt -= 1;
      } else {
        i += 1;
      }
    }

    if (k < lt) {
      hi = lt - 1;
    } else if (k > gt) {
      lo = gt + 1;
    } else {
      return work[k] as T;
    }
  }

  return work[k] as T;
}

const numberAscending = (a: number, b: number) => a - b;

/**
 * @book Algorithms Ch3.4 – Linear-Time Expected Median
 * @time O(n) expected via quickSelect
 * @space O(n)
 * حساب الوسيط الإحصائي لمجموعة أرقام باستخدام quickSelect لتفادي حساسية القيم المتطرفة.
 */
export function median(values: readonly number[], counter?: OpCounter): number {
  const n = values.length;
  if (n === 0) return 0;

  const mid = Math.floor(n / 2);
  if (n % 2 === 1) {
    return quickSelect(values, mid, numberAscending, counter);
  }

  const lowerMid = quickSelect(values, mid - 1, numberAscending, counter);
  const upperMid = quickSelect(values, mid, numberAscending, counter);
  return (lowerMid + upperMid) / 2;
}
