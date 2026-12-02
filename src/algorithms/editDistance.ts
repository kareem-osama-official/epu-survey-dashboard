/**
 * @book Algorithms Ch5 – Top-Down Memoized Levenshtein Edit Distance
 * @time O(|a| · |b|)
 * @space O(|a| · |b|)
 * حساب مسافة التحرير (Levenshtein) بالاستدعاء التراجعي المحفوظ بالذاكرة (Memoization).
 */
export function levenshtein(a: string, b: string): number {
  const charsA = Array.from(a);
  const charsB = Array.from(b);
  const m = charsA.length;
  const n = charsB.length;

  const memo: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(-1)
  );

  const solve = (i: number, j: number): number => {
    if (i === 0) return j;
    if (j === 0) return i;

    const cached = memo[i]?.[j] ?? -1;
    if (cached !== -1) return cached;

    let result: number;
    if (charsA[i - 1] === charsB[j - 1]) {
      result = solve(i - 1, j - 1);
    } else {
      const insertCost = solve(i, j - 1);
      const deleteCost = solve(i - 1, j);
      const replaceCost = solve(i - 1, j - 1);
      result = 1 + Math.min(insertCost, deleteCost, replaceCost);
    }

    const row = memo[i];
    if (row) row[j] = result;
    return result;
  };

  return solve(m, n);
}

/**
 * @book Algorithms Ch5 – Bottom-Up Levenshtein DP Table
 * @time O(|a| · |b|)
 * @space O(|a| · |b|)
 * بناء مصفوفة البرمجة الديناميكية لمسافة التحرير من أسفل لأعلى لعرض خطوات الحساب.
 */
export function levenshteinTable(a: string, b: string): number[][] {
  const charsA = Array.from(a);
  const charsB = Array.from(b);
  const m = charsA.length;
  const n = charsB.length;

  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });

  const firstRow = dp[0];
  if (firstRow) {
    for (let j = 0; j <= n; j++) {
      firstRow[j] = j;
    }
  }

  for (let i = 1; i <= m; i++) {
    const row = dp[i] as number[];
    const prevRow = dp[i - 1] as number[];

    for (let j = 1; j <= n; j++) {
      if (charsA[i - 1] === charsB[j - 1]) {
        row[j] = prevRow[j - 1] ?? 0;
      } else {
        const del = prevRow[j] ?? 0;
        const ins = row[j - 1] ?? 0;
        const sub = prevRow[j - 1] ?? 0;
        row[j] = 1 + Math.min(del, ins, sub);
      }
    }
  }

  return dp;
}

/**
 * @book Algorithms Ch5 – Normalized String Similarity
 * @time O(|a| · |b|)
 * @space O(|a| · |b|)
 * حساب درجة التشابه المعيارية بين نصين (0 إلى 1) اعتمادًا على مسافة التحرير.
 */
export function similarity(a: string, b: string): number {
  const maxLen = Math.max(Array.from(a).length, Array.from(b).length);
  if (maxLen === 0) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / maxLen;
}
