"""أمثلة محلية على خوارزميات دليل المناقشة التسع."""

from . import (
    BinaryHeap, Graph, UnionFind, WeightedEdge, binary_search, create_counter,
    dijkstra, insertion_sort, kruskal_mst, lower_bound, median, measure,
    merge_sort, mst_clusters, quick_select, quick_sort, top_k, upper_bound,
)


def main() -> None:
    compare_numbers = lambda a, b: a - b
    values = [7, 2, 9, 2, 5, 1]
    counter = create_counter()
    print("1. Merge Sort:", measure(lambda: merge_sort(values, compare_numbers, counter)).result)
    print("2. Quick Sort:", quick_sort(values, compare_numbers))
    print("3. Insertion Sort:", insertion_sort(values, compare_numbers))
    ordered = [1, 2, 2, 5, 7, 9]
    print("4. Binary Search / Lower / Upper:", binary_search(ordered, 5, compare_numbers), lower_bound(ordered, 2, compare_numbers), upper_bound(ordered, 2, compare_numbers))
    print("5. Quickselect / Median:", quick_select(values, 2, compare_numbers), median(values))
    heap: BinaryHeap[int] = BinaryHeap(compare_numbers)
    for value in values:
        heap.push(value)
    print("6. Binary Heap / Top-K:", heap.pop(), top_k(values, 3, compare_numbers))
    graph = Graph(4)
    edges = [WeightedEdge(0, 1, 2), WeightedEdge(1, 2, 1), WeightedEdge(0, 2, 5), WeightedEdge(2, 3, 3)]
    for edge in edges:
        graph.add_edge(edge.u, edge.v, edge.w)
    print("7. Graph / Adjacency List:", [graph.neighbors(i) for i in range(graph.size)])
    groups = UnionFind(4)
    groups.union(0, 1)
    print("8. Kruskal / Union-Find:", kruskal_mst(4, edges), "clusters:", mst_clusters(4, edges, 2), "connected:", groups.connected(0, 1))
    print("9. Dijkstra:", dijkstra(graph, 0).dist)


if __name__ == "__main__":
    main()
