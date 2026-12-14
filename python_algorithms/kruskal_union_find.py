"""Kruskal + Union-Find — بناء MST بلا دورات ثم تكوين مجموعات المقررات."""

from collections.abc import Sequence
import math

from .common import OpCounter
from .graph_adjacency_list import Graph, WeightedEdge
from .merge_sort import merge_sort


class UnionFind:
    """مجموعات منفصلة بضغط المسار والاتحاد حسب الرتبة؛ O(α(n)) amortized."""

    def __init__(self, n: int):
        size = max(0, math.floor(n))
        self.parent = list(range(size))
        self.rank = [0] * size
        self._component_count = size

    def _check(self, x: int) -> None:
        if x < 0 or x >= len(self.parent):
            raise IndexError(f"Union-Find index {x} is out of range")

    def find(self, x: int) -> int:
        self._check(x)
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        current = x
        while current != root:
            parent = self.parent[current]
            self.parent[current] = root
            current = parent
        return root

    def union(self, a: int, b: int) -> bool:
        root_a, root_b = self.find(a), self.find(b)
        if root_a == root_b:
            return False
        if self.rank[root_a] < self.rank[root_b]:
            self.parent[root_a] = root_b
        elif self.rank[root_a] > self.rank[root_b]:
            self.parent[root_b] = root_a
        else:
            self.parent[root_b] = root_a
            self.rank[root_a] += 1
        self._component_count -= 1
        return True

    def connected(self, a: int, b: int) -> bool:
        return self.find(a) == self.find(b)

    @property
    def component_count(self) -> int:
        return self._component_count


def kruskal_mst(n: int, edges: Sequence[WeightedEdge], counter: OpCounter | None = None) -> list[WeightedEdge]:
    """إرجاع حواف الشجرة الممتدة الصغرى؛ O(E log E)."""
    if n <= 1:
        return []
    ordered = merge_sort(edges, lambda a, b: a.w - b.w, counter)
    groups = UnionFind(n)
    mst: list[WeightedEdge] = []
    for edge in ordered:
        if edge.u < 0 or edge.v < 0 or edge.u >= n or edge.v >= n:
            continue
        if groups.union(edge.u, edge.v):
            mst.append(edge)
            if len(mst) == n - 1:
                break
    return mst


def _components(graph: Graph) -> list[list[int]]:
    visited = [False] * graph.size
    components: list[list[int]] = []
    for start in range(graph.size):
        if visited[start]:
            continue
        stack, component = [start], []
        visited[start] = True
        while stack:
            node = stack.pop()
            component.append(node)
            for edge in graph.neighbors(node):
                if not visited[edge.to]:
                    visited[edge.to] = True
                    stack.append(edge.to)
        components.append(component)
    return components


def mst_clusters(n: int, edges: Sequence[WeightedEdge], k: int, counter: OpCounter | None = None) -> list[list[int]]:
    """تقسيم MST إلى k مجموعات بحذف أثقل k-1 حافة."""
    if n <= 0:
        return []
    target = max(1, min(n, math.floor(k)))
    mst = kruskal_mst(n, edges, counter)
    cuts = min(target - 1, len(mst))
    forest = Graph(n)
    for edge in mst[: len(mst) - cuts]:
        forest.add_edge(edge.u, edge.v, edge.w)
    return _components(forest)
