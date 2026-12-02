import { countCompare, swapInPlace, type OpCounter } from './complexity';
import type { Comparator } from './sorting';

/**
 * @book Algorithms Ch2.2 – Binary Heap Priority Queue
 * @time O(log n) push/pop, O(1) peek/size
 * @space O(n)
 * بنية كومة ثنائية (Binary Heap) لإدارة طابور الأولوية حسب دالة المقارنة المعطاة.
 */
export class BinaryHeap<T> {
  private data: T[] = [];
  private readonly cmp: Comparator<T>;
  private readonly counter?: OpCounter;

  constructor(cmp: Comparator<T>, counter?: OpCounter) {
    this.cmp = cmp;
    this.counter = counter;
  }

  /**
   * @book Algorithms Ch2.2 – Heap Size
   * @time O(1)
   * @space O(1)
   * إرجاع عدد العناصر المخزنة حاليًا داخل الكومة.
   */
  get size(): number {
    return this.data.length;
  }

  /**
   * @book Algorithms Ch2.2 – Is Heap Empty
   * @time O(1)
   * @space O(1)
   * التحقق مما إذا كانت الكومة فارغة.
   */
  isEmpty(): boolean {
    return this.data.length === 0;
  }

  /**
   * @book Algorithms Ch2.2 – Peek Minimum
   * @time O(1)
   * @space O(1)
   * قراءة العنصر الأعلى أولوية في جذر الكومة دون حذفه.
   */
  peek(): T | undefined {
    return this.data[0];
  }

  /**
   * @book Algorithms Ch2.2 – Heap Push & SiftUp
   * @time O(log n)
   * @space O(1) amortized
   * إدراج عنصر جديد ثم رفعه لأعلى حتى تتحقق خاصية الكومة.
   */
  push(item: T): void {
    this.data.push(item);
    this.siftUp(this.data.length - 1);
  }

  /**
   * @book Algorithms Ch2.2 – Heap Pop & SiftDown
   * @time O(log n)
   * @space O(1)
   * استخراج العنصر الأعلى أولوية وإعادة موازنة الكومة من الجذر للأسفل.
   */
  pop(): T | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0] as T;
    const last = this.data.pop() as T;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  /**
   * @book Algorithms Ch2.2 – Heap Snapshot
   * @time O(n)
   * @space O(n)
   * إرجاع نسخة من المصفوفة الداخلية للكومة دون السماح بتعديلها من الخارج.
   */
  toArray(): T[] {
    return [...this.data];
  }

  private siftUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (
        countCompare(
          this.cmp,
          this.data[idx] as T,
          this.data[parent] as T,
          this.counter
        ) < 0
      ) {
        swapInPlace(this.data, idx, parent, this.counter);
        idx = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number): void {
    let idx = index;
    const n = this.data.length;

    while (true) {
      const left = idx * 2 + 1;
      const right = idx * 2 + 2;
      let best = idx;

      if (
        left < n &&
        countCompare(
          this.cmp,
          this.data[left] as T,
          this.data[best] as T,
          this.counter
        ) < 0
      ) {
        best = left;
      }

      if (
        right < n &&
        countCompare(
          this.cmp,
          this.data[right] as T,
          this.data[best] as T,
          this.counter
        ) < 0
      ) {
        best = right;
      }

      if (best === idx) break;
      swapInPlace(this.data, idx, best, this.counter);
      idx = best;
    }
  }
}

/**
 * @book Algorithms Ch2.2 – Top-K via Bounded Heap
 * @time O(n log k)
 * @space O(k)
 * استخراج أفضل k عناصر بكومة محدودة الحجم k مع إرجاعها مرتبة من الأفضل إلى الأقل.
 */
export function topK<T>(
  items: Iterable<T>,
  k: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  if (k <= 0) return [];

  // نرتب الكومة بحيث يكون أسوأ عنصر بين أفضل k عند الجذر لاستبداله فور وجود عنصر أفضل
  const worstFirstHeap = new BinaryHeap<T>((a, b) => cmp(b, a), counter);

  for (const item of items) {
    if (worstFirstHeap.size < k) {
      worstFirstHeap.push(item);
    } else {
      const worstKept = worstFirstHeap.peek();
      if (
        worstKept !== undefined &&
        countCompare(cmp, item, worstKept, counter) < 0
      ) {
        worstFirstHeap.pop();
        worstFirstHeap.push(item);
      }
    }
  }

  const popped: T[] = [];
  while (!worstFirstHeap.isEmpty()) {
    const val = worstFirstHeap.pop();
    if (val !== undefined) popped.push(val);
  }
  return popped.reverse();
}
