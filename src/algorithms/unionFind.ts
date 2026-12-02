/**
 * @book Algorithms Ch4.3 – Disjoint-Set Union (Union-Find)
 * @time O(α(n)) amortized per find/union (Inverse Ackermann)
 * @space O(n)
 * بنية اتحاد المجموعات المنفصلة مع ضغط المسار (Path Compression) والاتحاد حسب الرتبة (Rank).
 */
export class UnionFind {
  private readonly parent: number[];
  private readonly rank: number[];
  private count: number;

  constructor(n: number) {
    const size = Math.max(0, Math.floor(n));
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array<number>(size).fill(0);
    this.count = size;
  }

  /**
   * @book Algorithms Ch4.3 – Find with Path Compression
   * @time O(α(n)) amortized
   * @space O(1) iterative two-pass
   * إيجاد ممثل المجموعة للعنصر x مع ضغط المسار لتسريع الاستعلامات اللاحقة.
   */
  find(x: number): number {
    let root = x;
    while ((this.parent[root] as number) !== root) {
      root = this.parent[root] as number;
    }

    let cur = x;
    while (cur !== root) {
      const next = this.parent[cur] as number;
      this.parent[cur] = root;
      cur = next;
    }

    return root;
  }

  /**
   * @book Algorithms Ch4.3 – Union by Rank
   * @time O(α(n)) amortized
   * @space O(1)
   * دمج مجموعتي العنصرين a و b حسب الرتبة وإرجاع true إذا تم الدمج فعليًا.
   */
  union(a: number, b: number): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

    const rankA = this.rank[rootA] ?? 0;
    const rankB = this.rank[rootB] ?? 0;

    if (rankA < rankB) {
      this.parent[rootA] = rootB;
    } else if (rankA > rankB) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] = rankA + 1;
    }

    this.count -= 1;
    return true;
  }

  /**
   * @book Algorithms Ch4.3 – Connectivity Query
   * @time O(α(n)) amortized
   * @space O(1)
   * التحقق من انتماء عنصرين إلى نفس المكون المتصل.
   */
  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b);
  }

  /**
   * @book Algorithms Ch4.3 – Connected Component Count
   * @time O(1)
   * @space O(1)
   * عدد المجموعات المنفصلة الحالية.
   */
  get componentCount(): number {
    return this.count;
  }
}
