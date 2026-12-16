import createAlgorithmsWasm from './cpp/algorithms.mjs';
import type { OpCounter } from './complexity';

type AlgorithmsWasm = Awaited<ReturnType<typeof createAlgorithmsWasm>>;
type ComparatorCallback = (left: number, right: number) => number;

let wasmPromise: Promise<AlgorithmsWasm> | undefined;
let wasmModule: AlgorithmsWasm | undefined;
let activeComparator: ComparatorCallback | undefined;

export function initializeAlgorithms(): Promise<AlgorithmsWasm> {
  if (!wasmPromise) {
    wasmPromise = createAlgorithmsWasm({
      __compareItems(left, right) {
        if (!activeComparator) {
          throw new Error('C++ algorithm requested a comparator outside a call.');
        }
        const result = activeComparator(left, right);
        return result < 0 ? -1 : result > 0 ? 1 : 0;
      },
    })
      .then((module) => {
        wasmModule = module;
        return module;
      })
      .catch((error: unknown) => {
        wasmPromise = undefined;
        throw error;
      });
  }
  return wasmPromise;
}

export function getAlgorithmsWasm(): AlgorithmsWasm {
  if (!wasmModule) {
    throw new Error(
      'C++ algorithms are not initialized. Call initializeAlgorithms() before use.'
    );
  }
  return wasmModule;
}

export function withComparator<T>(
  compare: ComparatorCallback,
  run: () => T
): T {
  const previous = activeComparator;
  activeComparator = compare;
  try {
    return run();
  } finally {
    activeComparator = previous;
  }
}

export function withMetrics<T>(
  counter: OpCounter | undefined,
  run: (metricsPointer: number) => T
): T {
  const module = getAlgorithmsWasm();
  const pointer = module._malloc(Int32Array.BYTES_PER_ELEMENT * 2);
  if (!pointer) throw new Error('Unable to allocate C++ operation counters.');
  module.HEAP32.fill(0, pointer >> 2, (pointer >> 2) + 2);
  try {
    const result = run(pointer);
    if (counter) {
      counter.comparisons += module.HEAP32[pointer >> 2] ?? 0;
      counter.swaps += module.HEAP32[(pointer >> 2) + 1] ?? 0;
    }
    return result;
  } finally {
    module._free(pointer);
  }
}

export function allocateInt32(values: ArrayLike<number>): number {
  const module = getAlgorithmsWasm();
  const allocationSize = Math.max(1, values.length) * Int32Array.BYTES_PER_ELEMENT;
  const pointer = module._malloc(allocationSize);
  if (!pointer) {
    throw new Error('Unable to allocate C++ integer input.');
  }
  if (values.length > 0) {
    module.HEAP32.set(
      Array.from(values),
      pointer >> 2
    );
  }
  return pointer;
}

export function allocateFloat64(values: ArrayLike<number>): number {
  const module = getAlgorithmsWasm();
  const allocationSize =
    Math.max(1, values.length) * Float64Array.BYTES_PER_ELEMENT;
  const pointer = module._malloc(allocationSize);
  if (!pointer) {
    throw new Error('Unable to allocate C++ numeric input.');
  }
  if (values.length > 0) {
    module.HEAPF64.set(
      Array.from(values),
      pointer >> 3
    );
  }
  return pointer;
}

export function readInt32(pointer: number, length: number): number[] {
  const module = getAlgorithmsWasm();
  return Array.from(module.HEAP32.slice(pointer >> 2, (pointer >> 2) + length));
}

export function readFloat64(pointer: number, length: number): number[] {
  const module = getAlgorithmsWasm();
  return Array.from(module.HEAPF64.slice(pointer >> 3, (pointer >> 3) + length));
}

export function freePointers(...pointers: number[]): void {
  const module = getAlgorithmsWasm();
  for (const pointer of pointers) {
    if (pointer) module._free(pointer);
  }
}
