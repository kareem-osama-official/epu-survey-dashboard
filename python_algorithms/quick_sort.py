"""Randomized Quick Sort بتقسيم Hoare؛ المتوسط O(n log n)، والأسوأ O(n²)."""

import random
from collections.abc import Sequence
from typing import TypeVar

from .common import Comparator, OpCounter, count_compare, swap_in_place
from .insertion_sort import _insertion_sort_range

T = TypeVar("T")
INSERTION_CUTOFF = 10


def _partition(values: list[T], lo: int, hi: int, cmp: Comparator[T], counter: OpCounter | None) -> int:
    pivot = values[random.randint(lo, hi)]
    i, j = lo - 1, hi + 1
    while True:
        i += 1
        while count_compare(cmp, values[i], pivot, counter) < 0:
            i += 1
        j -= 1
        while count_compare(cmp, values[j], pivot, counter) > 0:
            j -= 1
        if i >= j:
            return j
        swap_in_place(values, i, j, counter)


def quick_sort(values: Sequence[T], cmp: Comparator[T], counter: OpCounter | None = None) -> list[T]:
    result = list(values)

    def sort(lo: int, hi: int) -> None:
        if hi <= lo:
            return
        if hi - lo + 1 <= INSERTION_CUTOFF:
            _insertion_sort_range(result, lo, hi, cmp, counter)
            return
        split = _partition(result, lo, hi, cmp, counter)
        sort(lo, split)
        sort(split + 1, hi)

    if len(result) > 1:
        sort(0, len(result) - 1)
    return result
