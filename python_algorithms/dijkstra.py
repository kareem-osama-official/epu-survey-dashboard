"""Dijkstra — أقصر المسارات بأوزان غير سالبة؛ O((V + E) log V)."""

import math
from dataclasses import dataclass

from .binary_heap import BinaryHeap
from .common import OpCounter
from .graph_adjacency_list import Graph


@dataclass
class DijkstraResult:
    dist: list[float]
    prev: list[int | None]


def dijkstra(graph: Graph, source: int, counter: OpCounter | None = None) -> DijkstraResult:
    dist = [math.inf] * graph.size
    prev: list[int | None] = [None] * graph.size
    if source < 0 or source >= graph.size:
        return DijkstraResult(dist, prev)
    dist[source] = 0
    heap: BinaryHeap[tuple[float, int]] = BinaryHeap(lambda a, b: a[0] - b[0], counter)
    heap.push((0, source))
    while not heap.is_empty():
        current = heap.pop()
        if current is None:
            break
        current_dist, node = current
        if current_dist > dist[node]:
            continue
        for edge in graph.neighbors(node):
            candidate = current_dist + edge.weight
            if candidate < dist[edge.to]:
                dist[edge.to] = candidate
                prev[edge.to] = node
                heap.push((candidate, edge.to))
    return DijkstraResult(dist, prev)
