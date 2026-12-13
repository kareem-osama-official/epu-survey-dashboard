import { getAlgorithmsWasm } from './wasmRuntime';

const unionFindFinalizer =
  typeof FinalizationRegistry === 'undefined'
    ? undefined
    : new FinalizationRegistry<number>((handle) => {
        getAlgorithmsWasm()._algo_uf_destroy(handle);
      });

/**
 * Disjoint-set union with path compression and union by rank, implemented in C++.
 */
export class UnionFind {
  private readonly module = getAlgorithmsWasm();
  private handle: number;

  constructor(n: number) {
    this.handle = this.module._algo_uf_create(Math.max(0, Math.floor(n)));
    if (!this.handle) throw new Error('Unable to allocate a C++ disjoint set.');
    unionFindFinalizer?.register(this, this.handle, this);
  }

  find(x: number): number {
    return this.module._algo_uf_find(this.handle, x);
  }

  union(a: number, b: number): boolean {
    return this.module._algo_uf_union(this.handle, a, b) === 1;
  }

  connected(a: number, b: number): boolean {
    return this.module._algo_uf_connected(this.handle, a, b) === 1;
  }

  get componentCount(): number {
    return this.module._algo_uf_count(this.handle);
  }

  dispose(): void {
    if (!this.handle) return;
    unionFindFinalizer?.unregister(this);
    this.module._algo_uf_destroy(this.handle);
    this.handle = 0;
  }
}
