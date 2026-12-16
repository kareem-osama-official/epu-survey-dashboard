"""Binary Search — البحث في قائمة مرتبة؛ O(log n)."""

from collections.abc import Sequence
from typing import TypeVar

from .common import Comparator, OpCounter, count_compare

T = TypeVar("T")


def binary_search(sorted_values: Sequence[T], target: T, cmp: Comparator[T], counter: OpCounter | None = None) -> int:
    lo, hi = 0, len(sorted_values) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        diff = count_compare(cmp, sorted_values[mid], target, counter)
        if diff == 0:
            return mid
        if diff < 0:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1


def lower_bound(sorted_values: Sequence[T], target: T, cmp: Comparator[T], counter: OpCounter | None = None) -> int:
    """أول موضع يحقق cmp(element, target) >= 0؛ O(log n)."""
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if count_compare(cmp, sorted_values[mid], target, counter) < 0:
            lo = mid + 1
        else:
            hi = mid
    return lo


def upper_bound(sorted_values: Sequence[T], target: T, cmp: Comparator[T], counter: OpCounter | None = None) -> int:
    """أول موضع يحقق cmp(element, target) > 0؛ O(log n)."""
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if count_compare(cmp, sorted_values[mid], target, counter) <= 0:
            lo = mid + 1
        else:
            hi = mid
    return lo
