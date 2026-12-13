import {
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  withComparator,
  withMetrics,
} from './wasmRuntime';
import type { OpCounter } from './complexity';
import type { Comparator } from './sorting';

const heapFinalizer =
  typeof FinalizationRegistry === 'undefined'
    ? undefined
    : new FinalizationRegistry<number>((handle) => {
        getAlgorithmsWasm()._algo_heap_destroy(handle);
      });

/**
 * Binary heap whose ordering and sift operations run in C++.
 */
export class BinaryHeap<T> {
  private readonly module = getAlgorithmsWasm();
  private readonly values = new Map<number, T>();
  private readonly cmp: Comparator<T>;
  private readonly counter?: OpCounter;
  private handle: number;
  private nextId = 0;

  constructor(cmp: Comparator<T>, counter?: OpCounter) {
    this.cmp = cmp;
    this.counter = counter;
    this.handle = this.module._algo_heap_create();
    if (!this.handle) throw new Error('Unable to allocate a C++ binary heap.');
    heapFinalizer?.register(this, this.handle, this);
  }

  get size(): number {
    return this.module._algo_heap_size(this.handle);
  }

  isEmpty(): boolean {
    return this.size === 0;
  }

  peek(): T | undefined {
    const id = this.module._algo_heap_peek(this.handle);
    return id < 0 ? undefined : this.values.get(id);
  }

  push(item: T): void {
    const id = this.nextId++;
    this.values.set(id, item);
    try {
      this.compareCall(() =>
        withMetrics(this.counter, (metrics) =>
          this.module._algo_heap_push(this.handle, id, metrics)
        )
      );
    } catch (error) {
      this.values.delete(id);
      throw error;
    }
  }

  pop(): T | undefined {
    const id = this.compareCall(() =>
      withMetrics(this.counter, (metrics) =>
        this.module._algo_heap_pop(this.handle, metrics)
      )
    );
    if (id < 0) return undefined;
    const item = this.values.get(id);
    this.values.delete(id);
    return item;
  }

  toArray(): T[] {
    const size = this.size;
    return Array.from({ length: size }, (_, index) => {
      const id = this.module._algo_heap_get(this.handle, index);
      const item = this.values.get(id);
      if (item === undefined && !this.values.has(id)) {
        throw new Error('The C++ binary heap returned an unknown item index.');
      }
      return item as T;
    });
  }

  dispose(): void {
    if (!this.handle) return;
    heapFinalizer?.unregister(this);
    this.module._algo_heap_destroy(this.handle);
    this.handle = 0;
    this.values.clear();
  }

  private compareCall<R>(run: () => R): R {
    return withComparator(
      (left, right) => {
        const leftValue = this.values.get(left);
        const rightValue = this.values.get(right);
        if (
          (leftValue === undefined && !this.values.has(left)) ||
          (rightValue === undefined && !this.values.has(right))
        ) {
          throw new Error('The C++ binary heap compared an unknown item index.');
        }
        return this.cmp(leftValue as T, rightValue as T);
      },
      run
    );
  }
}

/**
 * Returns the best k items, ordered from best to worst.
 */
export function topK<T>(
  items: Iterable<T>,
  k: number,
  cmp: Comparator<T>,
  counter?: OpCounter
): T[] {
  if (k <= 0) return [];
  const values = Array.from(items);
  const module = getAlgorithmsWasm();
  const input = allocateInt32(values.map((_, index) => index));
  const output = allocateInt32(new Int32Array(values.length));
  try {
    const count = withComparator(
      (left, right) => cmp(values[right] as T, values[left] as T),
      () =>
        withMetrics(counter, (metrics) =>
          module._algo_top_k(input, values.length, k, output, metrics)
        )
    );
    return readHeapIndices(output, count).map((index) => values[index] as T);
  } finally {
    freePointers(input, output);
  }
}

function readHeapIndices(pointer: number, length: number): number[] {
  const module = getAlgorithmsWasm();
  return Array.from(module.HEAP32.slice(pointer >> 2, (pointer >> 2) + length));
}
