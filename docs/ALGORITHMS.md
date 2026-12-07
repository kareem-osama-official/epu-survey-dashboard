# مكتبة الخوارزميات وهياكل البيانات (`src/algorithms/`)

يوضح هذا المستند جميع الخوارزميات وهياكل البيانات المبنية يدويًا بالكامل داخل المشروع وفق كتاب **Algorithms Design and Analysis (د. آية السيد فوزي علي)** دون الاعتماد على أي حزم خارجية أو `Array.prototype.sort`، مع ربط كل خوارزمية بموضع استخدامها الفعلي وأرقام صفحات الكتاب.

## جدول الخوارزميات الشامل

| الخوارزمية / الهيكل | الملف | الدالة / الفئة | أين تُستخدم في الواجهة / المشروع | التعقيد الزمني | التعقيد المكاني | المرجع في الكتاب |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| عداد العمليات وقياس الزمن | `src/algorithms/complexity.ts` | `createCounter`, `measure`, `countCompare`, `swapInPlace` | قياس زمن تشغيل خوارزميات التخطيط في `improvementPlanner.ts` والتحقق الآلي (`tests`) | `O(1)` لكل عملية | `O(1)` | Ch1 (ص 3–22) |
| الترتيب بالإدراج | `src/algorithms/sorting.ts` | `insertionSort` | خط أساس داخلي للمقاطع الصغيرة (`≤ 10`) داخل `quickSort` والتحقق من صحة الترتيب (`tests`) | `O(n²)` أسوأ، `O(n)` أفضل | `O(n)` للنسخة | Ch1 / Ch3 (ص 19) |
| الترتيب بالدمج المستقر | `src/algorithms/sorting.ts` | `mergeSort` | فرز المقررات والأقران والمحاور وعناقيد MST في `surveyHelpers.ts`، شارات `TrendLineChart.tsx`، فهرس `SurveyContext.tsx`، وأقسام `agent.ts` و`arabicNlp.ts` و`analyticsEngine.ts` | `O(n log n)` مضمون | `O(n)` | Ch3.1 (ص 42–48) |
| الترتيب السريع العشوائي | `src/algorithms/sorting.ts` | `quickSort` | فرز مصفوفات الأرقام المجردة (`number[]` حيث لا يُطلب الاستقرار) قبل `lowerBound`/`upperBound` في `surveyHelpers.ts` | `O(n log n)` متوقع | `O(n)` | Ch3.2 (ص 51–55) |
| البحث الثنائي | `src/algorithms/searching.ts` | `binarySearch` | البحث السريع عن المقرر بالمعرّف (`getSubjectById`) في `SurveyContext.tsx` المستخدمة في `SubjectDetailsPage.tsx` و`ComparePage.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59، س6 ص 69) |
| الحد الأدنى (Lower Bound) | `src/algorithms/searching.ts` | `lowerBound` | حساب عدد المقررات تحت الحد في `DashboardPage.tsx` و`ExecutiveOverviewPage.tsx` والخريطة الحرارية، والرتبة المئينية في `SubjectHero.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59) |
| الحد الأعلى (Upper Bound) | `src/algorithms/searching.ts` | `upperBound` | مؤشر «مقررات متميزة (≥ 4.5)» عبر `KpiCard` في `ExecutiveOverviewPage.tsx` | `O(log n)` | `O(1)` | Ch3.3 (ص 56–59) |
| الاختيار السريع والوسيط | `src/algorithms/selection.ts` | `quickSelect`, `median` | حساب **الوسيط (Median)** المقاوم للقيم الشاذة لكل كلية في جدول `ExecutiveOverviewPage.tsx` | `O(n)` متوقع | `O(n)` | Ch3.4 (ص 60–65) |
| الكومة الثنائية وأفضل K | `src/algorithms/heap.ts` | `BinaryHeap`, `topK` | أعلى مقرر في `DashboardPage.tsx`، أفضل 5 مقررات وأضعف محور في `analyticsEngine.ts` و`geminiClient.ts`، وجيران 3-NN وطابور أولوية `A*`/`dijkstra` | `O(log n)`، و`O(n log k)` لـ `topK` | `O(n)` / `O(k)` | Ch2.2 (ص 29–30) |
| الاتحاد المنفصل | `src/algorithms/unionFind.ts` | `UnionFind` | منع الدورات عند بناء الشجرة الممتدة الصغرى في `kruskalMST` بضغط المسار والرتبة | `O(α(n))` مطفأ | `O(n)` | Ch4.3 (ص 77–79) |
| تمثيل البيان واجتيازه | `src/algorithms/graph.ts` | `Graph`, `dfsComponents`, `bfsOrder` | تمثيل بيان التشابه بقائمة المجاورة (`Adjacency List`) واستخراج المكونات بالـ DFS في النظرة التنفيذية + التحقق في الاختبارات (`tests`) | `O(V + E)` | `O(V + E)` | Ch2.4 (ص 34–37) |
| شجرة Kruskal والعنقدة | `src/algorithms/graph.ts` | `kruskalMST`, `mstClusters` | قسم «مجموعات المقررات ذات المشاكل المتشابهة» في `ExecutiveOverviewPage.tsx` (بناء مجموعات عبر المسافة الإقليدية وتوليد توصية إدارية) | `O(E log E + V)` | `O(V + E)` | Ch4.3 (ص 75–82) |
| أقصر مسار (ديكسترا) | `src/algorithms/graph.ts` | `dijkstra` | قسم «مقرر مرجعي مشابه ناجح للتعلم منه» في `SubjectDetailsPage.tsx` عبر بيان 3 أقرب جيران للكلية | `O((V + E) log V)` | `O(V + E)` | Ch4.5–4.6 (ص 83–90) |
| الحقيبة بالبرمجة الديناميكية | `src/algorithms/knapsack.ts` | `dpKnapsack` | لوحة مقارنة الخوارزميات لاختيار أفضل تدخلات ضمن الميزانية المدخلة (`5–60h`) | `O(n · W)` شبه متعدد حدود | `O(n · W)` | مسألة تطبيقية خارج قائمة فصول الكتاب؛ DP تحفظ نتائج المسائل الفرعية بأسلوب قريب من memoization |
| الحقيبة الجشعة والتراجع | `src/algorithms/knapsack.ts` | `greedyKnapsack`, `backtrackingKnapsack` | مقارنة توضيحية في لوحة الخوارزميات واختبارات الوحدة | `O(n log n)` / `O(2ⁿ)` أسوأ | `O(n)` | تطبيقات للمقارنة خارج قائمة فصول الكتاب |
| مسافة التحرير والتشابه | `src/algorithms/editDistance.ts` | `levenshtein`, `levenshteinTable`, `similarity` | المطابقة التقريبية لأسماء المقررات في المحادثة الذكية `answerQuestionLocally` (`similarity ≥ 0.75`) | `O(|A| · |B|)` | `O(|A| · |B|)` | مسألة تطبيقية خارج قائمة فصول الكتاب؛ تحفظ جدولًا من المسائل الفرعية بأسلوب قريب من memoization |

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
- لا توجد أي استدعاءات لـ `Array.prototype.sort` في كود التطبيق الإنتاجي، وتُختبر كل الخوارزميات في `src/tests/algorithms.test.ts` و`src/tests/ai.test.ts`.
