# مكتبة الخوارزميات وهياكل البيانات (`src/algorithms/`)

يوضح هذا المستند خوارزميات المشروع المكتوبة بـC++ والمشغّلة عبر WebAssembly. المجموعات التسع الموجودة في دليل المناقشة منظمة في مجلدات مستقلة تحت `src/algorithms/cpp/`، بينما تبقى الخوارزميات الأخرى المستخدمة في التطبيق في `src/algorithms/cpp/algorithms.cpp`. ملفات TypeScript في `src/algorithms/` تحافظ على واجهة التطبيق، وتقوم بتمرير البيانات إلى التنفيذ الأصلي؛ لا يعتمد تنفيذ الترتيب على `Array.prototype.sort`.

## جدول الخوارزميات الشامل

| الخوارزمية / الهيكل | الملف | الدالة / الفئة | أين تُستخدم في الواجهة / المشروع | التعقيد الزمني | التعقيد المكاني | المرجع في الكتاب |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| عداد العمليات وقياس الزمن | `src/algorithms/complexity.ts` | `createCounter`, `measure`, `countCompare`, `swapInPlace` | قياس زمن تشغيل خوارزميات التخطيط في `improvementPlanner.ts` والتحقق الآلي (`tests`) | `O(1)` لكل عملية | `O(1)` | Ch1 (ص 3–22) |
| الترتيب بالإدراج | `src/algorithms/cpp/insertion-sort/insertion_sort.cpp` | `algo_insertion_sort` | خط أساس داخلي للمقاطع الصغيرة (`≤ 10`) داخل `quickSort` والتحقق من صحة الترتيب (`tests`) | `O(n²)` أسوأ، `O(n)` أفضل | `O(n)` للنسخة | Ch1 / Ch3 (ص 19) |
| الترتيب بالدمج المستقر | `src/algorithms/cpp/merge-sort/merge_sort.cpp` | `algo_merge_sort` | فرز المقررات والأقران والمحاور وعناقيد MST في `surveyHelpers.ts`، شارات `TrendLineChart.tsx`، فهرس `SurveyContext.tsx`، وأقسام `agent.ts` و`arabicNlp.ts` و`analyticsEngine.ts` | `O(n log n)` مضمون | `O(n)` | Ch3.1 (ص 42–48) |
| الترتيب السريع العشوائي | `src/algorithms/cpp/quick-sort/quick_sort.cpp` | `algo_quick_sort` | فرز مصفوفات الأرقام المجردة (`number[]` حيث لا يُطلب الاستقرار) قبل `lowerBound`/`upperBound` في `surveyHelpers.ts` | `O(n log n)` متوقع | `O(n)` | Ch3.2 (ص 51–55) |
| البحث الثنائي | `src/algorithms/cpp/binary-search/binary_search.cpp` | `algo_binary_search` | البحث السريع عن المقرر بالمعرّف (`getSubjectById`) في `SurveyContext.tsx` المستخدمة في `SubjectDetailsPage.tsx` و`ComparePage.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59، س6 ص 69) |
| الحد الأدنى (Lower Bound) | `src/algorithms/cpp/binary-search/binary_search.cpp` | `algo_bound` | حساب عدد المقررات تحت الحد في `DashboardPage.tsx` و`ExecutiveOverviewPage.tsx` والخريطة الحرارية، والرتبة المئينية في `SubjectHero.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59) |
| الحد الأعلى (Upper Bound) | `src/algorithms/cpp/binary-search/binary_search.cpp` | `algo_bound` | مؤشر «مقررات متميزة (≥ 4.5)» عبر `KpiCard` في `ExecutiveOverviewPage.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59) |
| الاختيار السريع والوسيط | `src/algorithms/cpp/quickselect/quickselect.cpp` | `algo_quick_select` | حساب **الوسيط (Median)** المقاوم للقيم الشاذة لكل كلية في جدول `ExecutiveOverviewPage.tsx` | `O(n)` متوقع | `O(n)` | Ch3.4 (ص 60–65) |
| الكومة الثنائية وأفضل K | `src/algorithms/cpp/binary-heap/binary_heap.cpp` | `algo_heap_*`, `algo_top_k` | أعلى مقرر في `DashboardPage.tsx`، أفضل 5 مقررات وأضعف محور في `analyticsEngine.ts` و`geminiClient.ts`، وجيران 3-NN وطابور أولوية `A*`/`dijkstra` | `O(log n)`، و`O(n log k)` لـ `topK` | `O(n)` / `O(k)` | Ch2.2 (ص 29–30) |
| الاتحاد المنفصل | `src/algorithms/cpp/kruskal-union-find/kruskal_union_find.cpp` | `algo_uf_*` | منع الدورات عند بناء الشجرة الممتدة الصغرى في `kruskalMST` بضغط المسار والرتبة | `O(α(n))` مطفأ | `O(n)` | Ch4.3 (ص 77–79) |
| تمثيل البيان واجتيازه | `src/algorithms/cpp/graph-adjacency-list/graph_traversal.cpp` و`src/algorithms/graph.ts` | `algo_dfs_components`, `algo_bfs`, `Graph` | تمثيل بيان التشابه بقائمة المجاورة (`Adjacency List`) واستخراج المكونات بالـ DFS في النظرة التنفيذية + التحقق في الاختبارات (`tests`) | `O(V + E)` | `O(V + E)` | Ch2.4 (ص 34–37) |
| شجرة Kruskal والعنقدة | `src/algorithms/cpp/kruskal-union-find/kruskal_union_find.cpp` | `algo_kruskal`, `algo_mst_clusters` | قسم «مجموعات المقررات ذات المشاكل المتشابهة» في `ExecutiveOverviewPage.tsx` (بناء مجموعات عبر المسافة الإقليدية وتوليد توصية إدارية) | `O(E log E + V)` | `O(V + E)` | Ch4.3 (ص 75–82) |
| أقصر مسار (ديكسترا) | `src/algorithms/cpp/dijkstra/dijkstra.cpp` | `algo_dijkstra` | قسم «مقرر مرجعي مشابه ناجح للتعلم منه» في `SubjectDetailsPage.tsx` عبر بيان 3 أقرب جيران للكلية | `O((V + E) log V)` | `O(V + E)` | Ch4.5–4.6 (ص 83–90) |
| الحقيبة بالبرمجة الديناميكية | `src/algorithms/cpp/algorithms.cpp` | `algo_dp_knapsack` | لوحة مقارنة الخوارزميات لاختيار أفضل تدخلات ضمن الميزانية المدخلة (`5–60h`) | `O(n · W)` شبه متعدد حدود | `O(n · W)` | مسألة تطبيقية خارج قائمة فصول الكتاب؛ DP تحفظ نتائج المسائل الفرعية بأسلوب قريب من memoization |
| الحقيبة الجشعة والتراجع | `src/algorithms/cpp/algorithms.cpp` | `algo_greedy_knapsack`, `algo_backtracking_knapsack` | مقارنة توضيحية في لوحة الخوارزميات واختبارات الوحدة | `O(n log n)` / `O(2ⁿ)` أسوأ | `O(n)` | تطبيقات للمقارنة خارج قائمة فصول الكتاب |
| مسافة التحرير والتشابه | `src/algorithms/cpp/algorithms.cpp` | `algo_levenshtein`, `algo_levenshtein_table` | المطابقة التقريبية لأسماء المقررات في المحادثة الذكية `answerQuestionLocally` (`similarity ≥ 0.75`) | `O(|A| · |B|)` | `O(|A| · |B|)` | مسألة تطبيقية خارج قائمة فصول الكتاب؛ تحفظ جدولًا من المسائل الفرعية بأسلوب قريب من memoization |

## خوارزميات تخطيط التحسين

تنفذ خوارزميات التخطيط الخمس ودالة الاستدلال في C++ أيضًا؛ ويحوّلها `src/ai/search/improvementPlanner.ts` إلى واجهة أنواع البيانات التي يستخدمها التطبيق:

| الخوارزمية | تنفيذ C++ | الغرض |
| :--- | :--- | :--- |
| BFS | `algo_plan(0, ...)` | البحث بالعرض عن خطة بأقل عدد من التدخلات |
| DFS | `algo_plan(1, ...)` | استكشاف مسارات التدخلات بالعمق مع حد أقصى للعمق |
| Uniform-Cost Search | `algo_plan(2, ...)` | إيجاد خطة بأقل تكلفة ساعات |
| Greedy Best-First | `algo_plan(3, ...)` | توجيه البحث بدالة الاستدلال فقط |
| A* | `algo_plan(4, ...)` | جمع تكلفة الساعات مع الاستدلال المقبول للبحث عن خطة مثلى |
| الاستدلال `h(n)` | `algo_planner_heuristic(...)` | تقدير الحد الأدنى للساعات المتبقية لتحقيق متوسط الجودة المستهدف |

### خوارزميات من الكتاب مش مستخدمة وليه

- **جدول التجزئة (Hash Table):** يستخدم التطبيق `Map` الأصلية في JavaScript للفهارس والتجميع بدل بناء جدول تجزئة آخر.
- **مصفوفة اللواحق (Suffix Array):** لا توجد حاجة في المنتج لفهرسة نص طويل أو البحث عن مقاطع كثيرة داخله.
- **ضرب المصفوفات:** لا ينفذ التطبيق عمليات جبر خطي أو ضرب مصفوفات.
- **Prim:** تجميع المقررات يعتمد Kruskal مع بنية Union-Find، وهو كافٍ للـ MST المستخدم هنا.
- **Bellman-Ford:** أوزان الحواف المستخدمة غير سالبة، لذا يكفي Dijkstra ولا نحتاج دعم الأوزان السالبة.
- **الشجرة الثنائية المثلى للبحث (Optimal BST):** لا تتوفر تكرارات وصول ثابتة لمفاتيح بحث كي تبرر تحسين شجرة البحث.
- **Clique / Vertex Cover:** لا توجد في نطاق التطبيق مسألة تتطلب مجموعة كاملة الاتصال أو مجموعة تغطي كل الحواف.

## ملاحظات التنفيذ

- جميع دوال الترتيب والاختيار والبحث نقيّة (`pure functions`) ولا تعدّل المصفوفات الأصلية (`readonly T[]`).
- تعتمد المصفوفات الكائنية على `mergeSort` للحفاظ على استقرار الترتيب، بينما تعتمد المصفوفات الرقمية المجردة (`number[]`) على `quickSort`.
- تستدعي واجهة TypeScript الوحدة C++ بعد تهيئتها في `main.tsx`؛ والاختبارات تهيئها عبر `src/tests/setup.ts`.
- أعد توليد الوحدة المضمّنة بعد تعديل C++ باستخدام `npm run build:wasm` مع توفر Emscripten SDK. لا يحتاج بناء الواجهة أو نشر Vercel إلى مترجم C++.
- تُختبر الخوارزميات في `src/tests/algorithms.test.ts` و`src/tests/ai.test.ts`.
- محرك الاستدلال المنطقي وقاعدة القواعد (`forwardChain` و`unify` في `src/ai/knowledgeBase.ts`) تظل TypeScript؛ فهي طبقة القواعد المنطقية وليست جزءًا من مكتبة الخوارزميات وهياكل البيانات أو بحث تخطيط التحسين.
