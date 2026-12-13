import {
  allocateInt32,
  freePointers,
  getAlgorithmsWasm,
  readInt32,
} from './wasmRuntime';

function codePoints(value: string): number[] {
  return Array.from(value, (character) => character.codePointAt(0) ?? 0);
}

/**
 * Levenshtein edit distance over Unicode code points, computed in C++.
 */
export function levenshtein(a: string, b: string): number {
  const leftChars = codePoints(a);
  const rightChars = codePoints(b);
  const left = allocateInt32(leftChars);
  const right = allocateInt32(rightChars);
  try {
    return getAlgorithmsWasm()._algo_levenshtein(
      left,
      leftChars.length,
      right,
      rightChars.length
    );
  } finally {
    freePointers(left, right);
  }
}

/**
 * Returns the bottom-up C++ Levenshtein dynamic-programming table.
 */
export function levenshteinTable(a: string, b: string): number[][] {
  const leftChars = codePoints(a);
  const rightChars = codePoints(b);
  const columns = rightChars.length + 1;
  const left = allocateInt32(leftChars);
  const right = allocateInt32(rightChars);
  const table = allocateInt32(
    new Int32Array((leftChars.length + 1) * columns)
  );
  try {
    getAlgorithmsWasm()._algo_levenshtein_table(
      left,
      leftChars.length,
      right,
      rightChars.length,
      table
    );
    const flat = readInt32(table, (leftChars.length + 1) * columns);
    return Array.from({ length: leftChars.length + 1 }, (_, row) =>
      flat.slice(row * columns, (row + 1) * columns)
    );
  } finally {
    freePointers(left, right, table);
  }
}

/**
 * Normalized similarity score between zero and one.
 */
export function similarity(a: string, b: string): number {
  const maxLength = Math.max(Array.from(a).length, Array.from(b).length);
  if (maxLength === 0) return 1;
  return 1 - levenshtein(a, b) / maxLength;
}
