"""Binary Heap / Priority Queue — push وpop بزمن O(log n)."""

from collections.abc import Iterable
from typing import Generic, TypeVar

from .common import Comparator, OpCounter, count_compare, swap_in_place

T = TypeVar("T")


class BinaryHeap(Generic[T]):
    def __init__(self, cmp: Comparator[T], counter: OpCounter | None = None):
        self._data: list[T] = []
        self._cmp = cmp
        self._counter = counter

    @property
    def size(self) -> int:
        return len(self._data)

    def is_empty(self) -> bool:
        return not self._data

    def peek(self) -> T | None:
        return self._data[0] if self._data else None

    def push(self, item: T) -> None:
        self._data.append(item)
        idx = len(self._data) - 1
        while idx > 0:
            parent = (idx - 1) // 2
            if count_compare(self._cmp, self._data[idx], self._data[parent], self._counter) < 0:
                swap_in_place(self._data, idx, parent, self._counter)
                idx = parent
            else:
                break

    def pop(self) -> T | None:
        if not self._data:
            return None
        top = self._data[0]
        last = self._data.pop()
        if self._data:
            self._data[0] = last
            idx, n = 0, len(self._data)
            while True:
                left, right, best = idx * 2 + 1, idx * 2 + 2, idx
                if left < n and count_compare(self._cmp, self._data[left], self._data[best], self._counter) < 0:
                    best = left
                if right < n and count_compare(self._cmp, self._data[right], self._data[best], self._counter) < 0:
                    best = right
                if best == idx:
                    break
                swap_in_place(self._data, idx, best, self._counter)
                idx = best
        return top

    def to_array(self) -> list[T]:
        return list(self._data)


def top_k(items: Iterable[T], k: int, cmp: Comparator[T], counter: OpCounter | None = None) -> list[T]:
    """Top-K: أفضل k عناصر بكومة محدودة؛ O(n log k)."""
    if k <= 0:
        return []
    heap = BinaryHeap(lambda a, b: cmp(b, a), counter)
    for item in items:
        if heap.size < k:
            heap.push(item)
        else:
            worst = heap.peek()
            if worst is not None and count_compare(cmp, item, worst, counter) < 0:
                heap.pop()
                heap.push(item)
    result: list[T] = []
    while not heap.is_empty():
        value = heap.pop()
        if value is not None:
            result.append(value)
    result.reverse()
    return result
