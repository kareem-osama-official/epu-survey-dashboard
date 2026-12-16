"""Quickselect / Median — اختيار الرتبة المطلوبة دون ترتيب القائمة كلها."""

import random
from collections.abc import Sequence
from typing import TypeVar

from .common import Comparator, OpCounter, count_compare, swap_in_place

T = TypeVar("T")


def quick_select(values: Sequence[T], k: int, cmp: Comparator[T], counter: OpCounter | None = None) -> T:
    """Quickselect بتقسيم ثلاثي؛ O(n) متوقعًا، وO(n²) في أسوأ حالة."""
    if not values:
        raise ValueError("quick_select requires a non-empty sequence")
    if k < 0 or k >= len(values):
        raise IndexError(f"k={k} outside sequence of length {len(values)}")
    work = list(values)
    lo, hi = 0, len(work) - 1
    while lo <= hi:
        if lo == hi:
            return work[lo]
        pivot = work[random.randint(lo, hi)]
        lt = i = lo
        gt = hi
        while i <= gt:
            diff = count_compare(cmp, work[i], pivot, counter)
            if diff < 0:
                swap_in_place(work, lt, i, counter)
                lt += 1
                i += 1
            elif diff > 0:
                swap_in_place(work, i, gt, counter)
                gt -= 1
            else:
                i += 1
        if k < lt:
            hi = lt - 1
        elif k > gt:
            lo = gt + 1
        else:
            return work[k]
    return work[k]


def median(values: Sequence[float], counter: OpCounter | None = None) -> float:
    """حساب الوسيط باستخدام Quickselect؛ يعيد صفرًا للقائمة الفارغة."""
    if not values:
        return 0
    compare_numbers = lambda a, b: a - b
    mid = len(values) // 2
    if len(values) % 2:
        return quick_select(values, mid, compare_numbers, counter)
    lower = quick_select(values, mid - 1, compare_numbers, counter)
    upper = quick_select(values, mid, compare_numbers, counter)
    return (lower + upper) / 2
