# خوارزميات المناقشة التسع — Python

المجلد يضم التسع مجموعات المذكورة في دليل المناقشة، وكل مجموعة في ملف واضح الاسم. التشغيل محلي ولا يحتاج مكتبات خارجية.

```powershell
uv run --python 3.12 --no-project python -m python_algorithms.demo
```

| # | الملف | المحتوى |
|---|---|---|
| 1 | `merge_sort.py` | Merge Sort |
| 2 | `quick_sort.py` | Quick Sort العشوائية وتقسيم Hoare |
| 3 | `insertion_sort.py` | Insertion Sort |
| 4 | `binary_search.py` | Binary Search وLower/Upper Bound |
| 5 | `quickselect_median.py` | Quickselect وMedian |
| 6 | `binary_heap.py` | Binary Heap / Priority Queue وTop-K |
| 7 | `graph_adjacency_list.py` | Graph وAdjacency List |
| 8 | `kruskal_union_find.py` | Kruskal وMST Clustering وUnion-Find |
| 9 | `dijkstra.py` | أقصر مسار بخوارزمية Dijkstra |

`common.py` فيه عدّاد المقارنات والتبديلات والقياس الزمني، و`demo.py` يشغّل أمثلة على المجموعات التسع. هذه نسخة Python للمناقشة؛ واجهة الويب تستورد نسخة TypeScript من `src/algorithms`.

## دليل الشرح

- [دليل PDF: الكود الكامل وشرح كل سطر](../output/pdf/Python_Algorithms_Line_by_Line_AR.pdf)
- [نسخة Markdown قابلة للبحث والنسخ](../docs/PYTHON_ALGORITHMS_LINE_BY_LINE_AR.md)
