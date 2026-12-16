"""Graph / Adjacency List — تمثيل علاقات المقررات؛ مساحة O(V + E)."""

from dataclasses import dataclass
import math


@dataclass(frozen=True)
class WeightedEdge:
    u: int
    v: int
    w: float


@dataclass(frozen=True)
class NeighborEdge:
    to: int
    weight: float


class Graph:
    def __init__(self, size: int):
        self.size = max(0, math.floor(size))
        self._adj: list[list[NeighborEdge]] = [[] for _ in range(self.size)]

    def add_edge(self, u: int, v: int, w: float = 1) -> None:
        if u < 0 or v < 0 or u >= self.size or v >= self.size:
            return
        self._adj[u].append(NeighborEdge(v, w))
        if u != v:
            self._adj[v].append(NeighborEdge(u, w))

    def neighbors(self, u: int) -> tuple[NeighborEdge, ...]:
        if u < 0 or u >= self.size:
            return ()
        return tuple(self._adj[u])
