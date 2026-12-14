"""Insertion Sort — مستقر؛ O(n²) في المتوسط وأسوأ حالة."""

from collections.abc import Sequence
from typing import TypeVar

from .common import Comparator, OpCounter, count_compare

T = TypeVar("T")


def _insertion_sort_range(values: list[T], lo: int, hi: int, cmp: Comparator[T], counter: OpCounter | None = None) -> None:
    for i in range(lo + 1, hi + 1):
        key = values[i]
        j = i - 1
        while j >= lo and count_compare(cmp, values[j], key, counter) > 0:
            values[j + 1] = values[j]
            if counter is not None:
                counter.swaps += 1
            j -= 1
        values[j + 1] = key


def insertion_sort(values: Sequence[T], cmp: Comparator[T], counter: OpCounter | None = None) -> list[T]:
    result = list(values)
    if len(result) > 1:
        _insertion_sort_range(result, 0, len(result) - 1, cmp, counter)
    return result
