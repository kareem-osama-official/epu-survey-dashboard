"""مساعدات عدّ العمليات وقياس الزمن التي تستخدمها الخوارزميات."""

from dataclasses import dataclass
from time import perf_counter
from typing import Callable, Generic, TypeVar

T = TypeVar("T")
Comparator = Callable[[T, T], float]


@dataclass
class OpCounter:
    comparisons: int = 0
    swaps: int = 0


@dataclass
class Measurement(Generic[T]):
    result: T
    ms: float


def create_counter() -> OpCounter:
    return OpCounter()


def measure(fn: Callable[[], T]) -> Measurement[T]:
    start = perf_counter()
    result = fn()
    return Measurement(result, (perf_counter() - start) * 1000)


def count_compare(cmp: Comparator[T], a: T, b: T, counter: OpCounter | None = None) -> float:
    if counter is not None:
        counter.comparisons += 1
    return cmp(a, b)


def swap_in_place(values: list[T], i: int, j: int, counter: OpCounter | None = None) -> None:
    if i == j:
        return
    values[i], values[j] = values[j], values[i]
    if counter is not None:
        counter.swaps += 1
