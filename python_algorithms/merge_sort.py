"""Merge Sort — مستقر؛ O(n log n) زمنًا وO(n) مساحة."""

from collections.abc import Sequence
from typing import TypeVar

from .common import Comparator, OpCounter, count_compare

T = TypeVar("T")


def _merge(values: list[T], aux: list[T], lo: int, mid: int, hi: int, cmp: Comparator[T], counter: OpCounter | None) -> None:
    aux[lo:hi + 1] = values[lo:hi + 1]
    i, j = lo, mid + 1
    for k in range(lo, hi + 1):
        if i > mid:
            values[k] = aux[j]; j += 1
        elif j > hi:
            values[k] = aux[i]; i += 1
        elif count_compare(cmp, aux[i], aux[j], counter) <= 0:
            values[k] = aux[i]; i += 1
        else:
            values[k] = aux[j]; j += 1
            if counter is not None:
                counter.swaps += 1


def merge_sort(values: Sequence[T], cmp: Comparator[T], counter: OpCounter | None = None) -> list[T]:
    result = list(values)
    if len(result) < 2:
        return result
    aux = result.copy()

    def sort(lo: int, hi: int) -> None:
        if lo >= hi:
            return
        mid = lo + (hi - lo) // 2
        sort(lo, mid)
        sort(mid + 1, hi)
        _merge(result, aux, lo, mid, hi, cmp, counter)

    sort(0, len(result) - 1)
    return result
