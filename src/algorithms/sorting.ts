import { countCompare, swapInPlace, type OpCounter } from './complexity';

export type Comparator<T> = (a: T, b: T) => number;

const INSERTION_CUTOFF = 10;

function insertionSortRange<T>(
  arr: T[],
  lo: number,
  hi: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): void {
  for (let i = lo + 1; i <= hi; i++) {
    const key = arr[i] as T;
    let j = i - 1;
    while (j >= lo && countCompare(cmp, arr[j] as T, key, counter) > 0) {
      arr[j + 1] = arr[j] as T;
      if (counter) counter.swaps += 1;
      j -= 1;
    }
    arr[j + 1] = key;
  }
}

/**
 * @book Algorithms Ch2.1 / Ch3 – Insertion Sort
 * @time O(n²) worst/average, O(n) best (already sorted)
 * @space O(n) for the returned copy (O(1) extra work space)
 * خوارزمية الترتيب بالإدراج المستقرة كمرجع للبيانات الصغيرة دون تعديل المصفوفة الأصلية.
 */
export function insertionSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  const result = [...arr];
  if (result.length <= 1) return result;
  insertionSortRange(result, 0, result.length - 1, cmp, counter);
  return result;
}

function mergeRanges<T>(
  arr: T[],
  aux: T[],
  lo: number,
  mid: number,
  hi: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): void {
  for (let k = lo; k <= hi; k++) {
    aux[k] = arr[k] as T;
  }

  let i = lo;
  let j = mid + 1;
  for (let k = lo; k <= hi; k++) {
    if (i > mid) {
      arr[k] = aux[j++] as T;
    } else if (j > hi) {
      arr[k] = aux[i++] as T;
    } else if (countCompare(cmp, aux[i] as T, aux[j] as T, counter) <= 0) {
      // استخدام <= يحافظ على استقرار الترتيب عند تساوي العناصر
      arr[k] = aux[i++] as T;
    } else {
      arr[k] = aux[j++] as T;
      if (counter) counter.swaps += 1;
    }
  }
}

function mergeSortRec<T>(
  arr: T[],
  aux: T[],
  lo: number,
  hi: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): void {
  if (lo >= hi) return;
  const mid = lo + Math.floor((hi - lo) / 2);
  mergeSortRec(arr, aux, lo, mid, cmp, counter);
  mergeSortRec(arr, aux, mid + 1, hi, cmp, counter);
  mergeRanges(arr, aux, lo, mid, hi, cmp, counter);
}

/**
 * @book Algorithms Ch3.1 – Merge Sort (Top-Down)
 * @time O(n log n) worst, average, and best
 * @space O(n)
 * خوارزمية الترتيب بالدمج المستقرة بأسلوب فرق تسد (Top-Down) دون تعديل المدخلات.
 */
export function mergeSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  const result = [...arr];
  if (result.length <= 1) return result;
  const aux = new Array<T>(result.length);
  mergeSortRec(result, aux, 0, result.length - 1, cmp, counter);
  return result;
}

function hoarePartition<T>(
  arr: T[],
  lo: number,
  hi: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): number {
  const randomIdx = lo + Math.floor(Math.random() * (hi - lo + 1));
  const pivot = arr[randomIdx] as T;

  let i = lo - 1;
  let j = hi + 1;
  while (true) {
    do {
      i += 1;
    } while (countCompare(cmp, arr[i] as T, pivot, counter) < 0);

    do {
      j -= 1;
    } while (countCompare(cmp, arr[j] as T, pivot, counter) > 0);

    if (i >= j) return j;
    swapInPlace(arr, i, j, counter);
  }
}

function quickSortRec<T>(
  arr: T[],
  lo: number,
  hi: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): void {
  if (hi <= lo) return;
  if (hi - lo + 1 <= INSERTION_CUTOFF) {
    insertionSortRange(arr, lo, hi, cmp, counter);
    return;
  }
  const split = hoarePartition(arr, lo, hi, cmp, counter);
  quickSortRec(arr, lo, split, cmp, counter);
  quickSortRec(arr, split + 1, hi, cmp, counter);
}

/**
 * @book Algorithms Ch3.2 – Randomized Quick Sort
 * @time O(n log n) expected, O(n²) worst-case
 * @space O(n) output copy + O(log n) recursion stack
 * خوارزمية الترتيب السريع بمحور عشوائي وتقسيم Hoare مع التحويل للترتيب بالإدراج للمقاطع ≤ 10.
 */
export function quickSort<T>(
  arr: readonly T[],
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  const result = [...arr];
  if (result.length <= 1) return result;
  quickSortRec(result, 0, result.length - 1, cmp, counter);
  return result;
}
