import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'src', 'algorithms', 'cpp', 'algorithms.cpp');
const htmlPath = path.join(root, 'docs', '.algorithms-discussion-preview.html');
const source = await readFile(sourcePath, 'utf8');

function sourceBlock(marker, maxLines = 22) {
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) throw new Error(`C++ source marker not found: ${marker}`);
  const lineStart = source.lastIndexOf('\n', markerIndex) + 1;
  const openBrace = source.indexOf('{', markerIndex);
  if (openBrace < 0) throw new Error(`C++ block has no body: ${marker}`);

  let depth = 0;
  let state = 'code';
  let escaped = false;
  let end = -1;
  for (let i = openBrace; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];
    if (state === 'line-comment') {
      if (char === '\n') state = 'code';
      continue;
    }
    if (state === 'block-comment') {
      if (char === '*' && next === '/') {
        state = 'code';
        i += 1;
      }
      continue;
    }
    if (state === 'string' || state === 'character') {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if ((state === 'string' && char === '"') ||
                 (state === 'character' && char === "'")) {
        state = 'code';
      }
      continue;
    }
    if (char === '/' && next === '/') {
      state = 'line-comment';
      i += 1;
    } else if (char === '/' && next === '*') {
      state = 'block-comment';
      i += 1;
    } else if (char === '"') {
      state = 'string';
    } else if (char === "'") {
      state = 'character';
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) throw new Error(`C++ block is not balanced: ${marker}`);

  const lines = source.slice(lineStart, end).trimEnd().split('\n');
  if (lines.length <= maxLines) return lines.join('\n');
  return `${lines.slice(0, maxLines).join('\n')}\n// ... بقية التنفيذ في src/algorithms/cpp/algorithms.cpp`;
}

function sourceExcerpt(marker, lineCount = 18) {
  const markerIndex = source.indexOf(marker);
  if (markerIndex < 0) throw new Error(`C++ source marker not found: ${marker}`);
  const lineStart = source.lastIndexOf('\n', markerIndex) + 1;
  const lines = source.slice(lineStart).split('\n');
  return `${lines.slice(0, lineCount).join('\n')}\n// ... مقتطف؛ راجع المصدر الكامل للوظيفة`;
}

const completeSourceBlock = (marker) => sourceBlock(marker, Number.POSITIVE_INFINITY);

const allPages = [
  {
    title: 'Merge Sort | الترتيب بالدمج',
    category: 'الترتيب',
    complexity: 'الزمن: O(n log n) في أفضل/متوسط/أسوأ حالة · مساحة إضافية: O(n)',
    book: 'Algorithms، الفصل 3.1، ص 42–48.',
    what: 'يقسم المصفوفة إلى نصفين، يرتب كل نصف تكراريًا، ثم يدمج النصفين بترتيب. اختيار اليسار عند التعادل (<=) يحافظ على استقرار الترتيب.',
    where: 'يرتب كائنات المقررات والمحاور والأقران في surveyHelpers.ts وTrendLineChart.tsx وSurveyContext.tsx ومحركات AI.',
    why: 'نستخدمه عندما نحتاج ترتيبًا مستقرًا وزمنًا مضمونًا؛ كما أن غلاف TypeScript يعيد العناصر من غير تعديل المصفوفة الأصلية.',
    code: [
      ['merge_ranges — دمج نصفين مرتبين', sourceBlock('void merge_ranges(', 20)],
      ['merge_sort_range — التقسيم والاستدعاء التكراري', sourceBlock('void merge_sort_range(', 12)],
    ],
  },
  {
    title: 'Quick Sort | الترتيب السريع',
    category: 'الترتيب',
    complexity: 'المتوسط/المتوقع: O(n log n) · الأسوأ: O(n²) · مكدس الاستدعاء: O(log n) متوقع، O(n) أسوأ حالة',
    book: 'Algorithms، الفصل 3.2، ص 51–55.',
    what: 'يختار محورًا عشوائيًا، يقسم العناصر بتقسيم Hoare إلى جهتين، ثم يرتب كل جهة. للمقاطع الصغيرة يستخدم Insertion Sort.',
    where: 'يستخدم لترتيب أرقام الدرجات قبل تطبيق حدود البحث والترتيب في تحليلات المقررات.',
    why: 'مناسب للمصفوفات الرقمية عندما لا نحتاج استقرار العناصر المتساوية. عشوائية المحور تقلل احتمال التدهور المتكرر، لكنها لا تلغي أسوأ حالة النظرية.',
    code: [
      ['Hoare partition — اختيار المحور وتقسيم المصفوفة', sourceBlock('int hoare_partition(', 18)],
      ['quick_sort_range — التقسيم والحد الصغير', sourceBlock('void quick_sort_range(', 18)],
    ],
  },
  {
    title: 'Insertion Sort | الترتيب بالإدراج',
    category: 'الترتيب',
    complexity: 'أفضل حالة: O(n) · المتوسط/الأسوأ: O(n²) · مساحة إضافية داخل C++: O(1)',
    book: 'Algorithms، الفصل 2.1 / 3، ص 19.',
    what: 'يمر على العناصر، ويحفظ العنصر الحالي، ثم يزيح العناصر الأكبر إلى اليمين حتى يجد موضعه الصحيح. الترتيب مستقر.',
    where: 'يُستخدم داخل Quick Sort عندما يصبح الجزء الجاري ترتيبه 10 عناصر أو أقل؛ وتوجد له أيضًا واجهة مستقلة للاختبارات.',
    why: 'للأجزاء القصيرة، خطوات الإزاحة البسيطة أقل كلفة من مواصلة التقسيم والاستدعاءات التكرارية.',
    code: [
      ['insertion_range — إدراج كل عنصر في موضعه', sourceBlock('void insertion_range(', 18)],
      ['نقطة دخول C++', sourceBlock('int algo_insertion_sort(', 8)],
    ],
  },
  {
    title: 'Binary Search & Bounds | البحث الثنائي والحدود',
    category: 'البحث',
    complexity: 'الزمن: O(log n) لكل بحث أو حد · مساحة إضافية: O(1)',
    book: 'Algorithms، الفصل 3.3، ص 56–59.',
    what: 'يقارن الهدف بمنتصف المجال المرتب ثم يتخلص من النصف الذي لا يمكن أن يحتوي الإجابة. Lower Bound يعيد أول عنصر >= الهدف، وUpper Bound أول عنصر > الهدف.',
    where: 'البحث الثنائي يعثر على مقرر بمعرّفه في SurveyContext.tsx. والحدود تحسب عدد المقررات فوق أو تحت عتبات التقييم والرتبة المئينية.',
    why: 'بعد ترتيب البيانات، يقلل عدد المقارنات من فحص خطي O(n) إلى لوغاريتمي O(log n). يجب استخدام نفس ترتيب المقارنة في الفرز والبحث.',
    code: [
      ['بحث ثنائي', sourceBlock('int algo_binary_search(', 19)],
      ['Lower / Upper Bound', sourceBlock('int algo_bound(', 19)],
    ],
  },
  {
    title: 'Quickselect / Median | الاختيار السريع والوسيط',
    category: 'الإحصاء',
    complexity: 'متوقع: O(n) · أسوأ حالة: O(n²) · مساحة النسخة العاملة: O(n) عبر WebAssembly',
    book: 'Algorithms، الفصل 3.4، ص 60–65.',
    what: 'يقسم العناصر إلى أصغر من المحور ومساوية له وأكبر منه، ثم يتابع فقط في القسم الذي يحتوي الرتبة k. لا يرتب القائمة كاملة.',
    where: 'يحسب Median لمتوسطات الكليات في ExecutiveOverviewPage.tsx.',
    why: 'الوسيط أقل تأثرًا بالقيم المتطرفة من المتوسط، وQuickselect أسرع من ترتيب جميع القيم عندما نحتاج عنصرًا واحدًا بترتيب محدد.',
    code: [
      ['تقسيم ثلاثي والانتقال إلى القسم المطلوب', sourceBlock('int quick_select_range(', 25)],
      ['فحص الرتبة قبل استدعاء C++', sourceBlock('int algo_quick_select(', 9)],
    ],
  },
  {
    title: 'Binary Heap & Top-K | الكومة وأفضل العناصر',
    category: 'هياكل البيانات',
    complexity: 'peek: O(1) · push/pop: O(log n) · Top-K: O(n log k) زمنًا وO(k) مساحة',
    book: 'Algorithms، الفصل 2.2، ص 29–30.',
    what: 'تمثل الكومة شجرة ثنائية كاملة داخل مصفوفة. عند الإضافة يصعد العنصر، وعند الحذف يستبدل الجذر بآخر عنصر ثم يهبط. Top-K تحتفظ بكومة حجمها k بدل ترتيب كل العناصر.',
    where: 'تستخرج أفضل المقررات في DashboardPage.tsx وanalyticsEngine.ts وgeminiClient.ts، وتخدم قوائم أولوية البحث.',
    why: 'فعالة عندما نحتاج أفضل k فقط أو عندما نكرر سحب العنصر الأعلى أولوية.',
    code: [
      ['صيانة خاصية الكومة', sourceBlock('void heap_sift_up(', 14)],
      ['اختيار أفضل k بكومة محدودة', sourceBlock('int algo_top_k(', 29)],
    ],
  },
  {
    title: 'Graph / Adjacency List / BFS / DFS | الرسم والاجتياز',
    category: 'الرسوم البيانية',
    complexity: 'إضافة حافة: O(1) · BFS وDFS: O(V + E) زمنًا وO(V + E) مساحة',
    book: 'Algorithms، الفصل 2.4، ص 34–37؛ اجتياز BFS/DFS.',
    what: 'الرسم البياني يصف العقد والحواف. تُخزن قائمة التجاور جيران كل عقدة فقط. BFS يستخدم طابورًا لاستكشاف المستويات، وDFS مكدسًا للانتقال إلى عمق المسار.',
    where: 'المقررات عقد، والمسافات بين المقررات حواف. يستخدم التمثيل في استخراج المكونات المتصلة والبحث عن المقررات المرجعية.',
    why: 'قائمة التجاور مناسبة لشبكة الجيران المتناثرة، وتتيح زيارة الحواف الموجودة فقط. Graph في TypeScript هو واجهة بيانات؛ اجتياز C++ ينفذ في WebAssembly.',
    code: [
      ['بناء حافة غير موجهة في قائمة التجاور', sourceBlock('void add_undirected(', 10)],
      ['BFS — طابور وفهرس للرأس الحالي', sourceBlock('int algo_bfs(', 24)],
      ['DFS Components — مكدس لكل مكون', sourceBlock('int algo_dfs_components(', 26)],
    ],
  },
  {
    title: 'Union-Find | الاتحاد المنفصل',
    category: 'هياكل البيانات',
    complexity: 'find/union: O(α(n)) مطفأ لكل عملية · مساحة: O(n)',
    book: 'Algorithms، الفصل 4.3، ص 77–79.',
    what: 'يخزن ممثلًا لكل مجموعة منفصلة. ضغط المسار يقصر طريق العقدة إلى الجذر، والاتحاد حسب الرتبة يربط الشجرة الأقصر بالأطول.',
    where: 'يستخدمه Kruskal لمعرفة ما إذا كانت إضافة حافة ستنشئ دورة في الشجرة الممتدة.',
    why: 'يجعل أسئلة الاتصال ودمج المجموعات سريعة جدًا عبر سلسلة طويلة من العمليات.',
    code: [
      ['find — ضغط المسار', sourceBlock('int find(int value)', 17)],
      ['unite — الاتحاد حسب الرتبة', sourceBlock('bool unite(int left, int right)', 19)],
    ],
  },
  {
    title: 'Kruskal & MST Clustering | الشجرة الممتدة والتجميع',
    category: 'الرسوم البيانية',
    complexity: 'Kruskal: O(E log E) زمنًا · مساحة: O(V + E) · Union-Find مطفأ',
    book: 'Algorithms، الفصل 4.3، ص 75–82.',
    what: 'يرتب الحواف تصاعديًا حسب الوزن ثم يضيف أخف حافة لا تصل بين عقدتين متصلتين أصلًا. لإنتاج k مجموعات، يبني MST ثم يحذف أثقل k−1 حافة.',
    where: 'يجمع المقررات المتقاربة في ExecutiveOverviewPage.tsx ويكوّن توصيات إدارية.',
    why: 'ينشئ اتصالًا منخفض التكلفة بلا دورات، كما أن قطع الحواف الأثقل يفصل العناقيد الأبعد عن بعضها.',
    code: [
      ['Kruskal — قبول الحافة إذا دمجت مجموعتين', sourceBlock('int algo_kruskal(', 19)],
      ['حذف الحواف الأثقل ثم تسمية المجموعات', sourceBlock('int algo_mst_clusters(', 28)],
    ],
  },
  {
    title: 'Dijkstra | أقصر مسار',
    category: 'الرسوم البيانية',
    complexity: 'O((V + E) log V) في الرسم المعتاد مع كومة ثنائية · مساحة: O(V + E)',
    book: 'Algorithms، الفصل 4.5–4.6، ص 83–90.',
    what: 'يبدأ بمسافة صفر للمصدر وما لا نهاية للبقية. يسحب أقرب عقدة من كومة المسافات، ثم يحدّث مسافات جيرانها إذا وجد مسارًا أقصر.',
    where: 'يبحث عن مقرر ناجح مرجعي عبر شبكة تشابه المقررات في SubjectDetailsPage.tsx.',
    why: 'قد يكون المرجع المناسب وراء مقررات وسيطة؛ Dijkstra يقلل مجموع أوزان المسار كله، وليس فقط المسافة المباشرة. يشترط أوزانًا غير سالبة.',
    code: [
      ['كومة المسافات', sourceBlock('void distance_heap_push(', 15)],
      ['تحديث المسافة والسابق عند اكتشاف مسار أقصر', sourceBlock('int algo_dijkstra(', 34)],
    ],
  },
  {
    title: 'Greedy Knapsack | الحقيبة الجشعة',
    category: 'تحسين الميزانية',
    complexity: 'O(n log n) لترتيب العناصر ثم O(n) للاختيار · مساحة: O(n)',
    book: 'مسألة تطبيقية لمقارنة استراتيجيات الاختيار؛ ليست مطابقة حرفية لخوارزمية فصل محدد.',
    what: 'يرتب التدخلات بحسب القيمة لكل ساعة، ثم يضيف الأعلى نسبة ما دام يتسع في الميزانية. لأنها حقيبة 0/1، لا تضمن أفضل حل عالمي.',
    where: 'يعرضها AlgorithmsComparisonPanel.tsx للمقارنة مع DP والتراجع.',
    why: 'خط أساس سريع وسهل الشرح يوضح أن القرار المحلي الأفضل لا يضمن دائمًا المجموعة المثلى.',
    code: [
      ['ترتيب مستقر حسب نسبة القيمة إلى الوزن', sourceBlock('void stable_sort_by_ratio(', 24)],
      ['اختيار العناصر التي تلائم السعة', sourceBlock('int algo_greedy_knapsack(', 19)],
    ],
  },
  {
    title: '0/1 Knapsack DP | الحقيبة بالبرمجة الديناميكية',
    category: 'تحسين الميزانية',
    complexity: 'O(nW) زمنًا وO(nW) مساحة لجدول الحل؛ W سعة الميزانية',
    book: 'مسألة تطبيقية؛ يستخدم المشروع البرمجة الديناميكية من أسفل إلى أعلى.',
    what: 'يبني جدولًا: أفضل قيمة يمكن تحقيقها باستخدام أول i عنصرًا وسعة w. لكل خانة يقارن بين تخطي العنصر وأخذه، ثم يعيد بناء العناصر المختارة من الجدول.',
    where: 'يختار أفضل تدخلات تحسين المقرر ضمن ميزانية الساعات في لوحة مقارنة الخوارزميات.',
    why: 'يضمن الحل الأمثل لمسألة 0/1 عند سعة صحيحة عملية؛ بخلاف الاختيار الجشع لا يعتمد على ترتيب نسبة واحدة فقط.',
    code: [
      ['حساب جدول الحالات ثم إعادة بناء الحل', sourceBlock('int algo_dp_knapsack(', 31)],
    ],
  },
  {
    title: 'Backtracking Knapsack | التراجع مع التقليم',
    category: 'تحسين الميزانية',
    complexity: 'أسوأ حالة O(n·2ⁿ) عند احتساب حدّ التقليم · مكدس البحث O(n)',
    book: 'مسألة تطبيقية؛ Branch and Bound بحد كسري أعلى.',
    what: 'يجرب اختيار كل تدخل أو تخطيه، ويتوقف عن فرع إذا تجاوز السعة أو إذا كان الحد الأعلى المتفائل لا يمكن أن يتجاوز أفضل حل معروف.',
    where: 'يظهر في لوحة المقارنة لبيان الفرق بين الحل الدقيق والاختيار الجشع، مع عدّ العقد التي زارها.',
    why: 'يعطي حلًا أمثلًا ويسمح بعرض أثر التقليم؛ لكن عدد الحالات قد ينمو أسيًا لذلك لا يناسب كتالوجات ضخمة.',
    code: [
      ['حد كسري أعلى يقرر متى يمكن تقليم الفرع', sourceBlock('void knapsack_dfs(', 34)],
      ['استدعاء البحث وإرجاع العناصر المختارة', sourceBlock('int algo_backtracking_knapsack(', 21)],
    ],
  },
  {
    title: 'Levenshtein | مسافة التحرير',
    category: 'معالجة النصوص',
    complexity: 'المسافة بصفين: O(mn) زمنًا وO(min(m,n)) مساحة · الجدول الكامل: O(mn) مساحة',
    book: 'مسألة تطبيقية للبرمجة الديناميكية ومقارنة السلاسل.',
    what: 'تحسب أقل عدد عمليات إدراج أو حذف أو استبدال لتحويل سلسلة إلى أخرى. نسخة المسافة تحفظ صفين فقط؛ ونسخة الجدول تحفظ كل الحالات لعرض خطوات الحساب.',
    where: 'تساعد المطابقة التقريبية لأسماء المقررات في الإجابة المحلية للمساعد الذكي، وتدعم التشابه النصي.',
    why: 'تتعامل مع الأخطاء الإملائية والاختلافات البسيطة في الأسماء بدل اشتراط التطابق الحرفي.',
    code: [
      ['المسافة باستخدام صفين', sourceBlock('int algo_levenshtein(', 22)],
      ['نسخة الجدول الكامل', sourceBlock('int algo_levenshtein_table(', 22)],
    ],
  },
  {
    title: 'Improvement Heuristic | دالة استدلال خطة التحسين',
    category: 'البحث في الذكاء الاصطناعي',
    complexity: 'O(n) لحساب أفضل معدل متبقٍ · تُستخدم داخل البحث الموجّه',
    book: 'الذكاء الاصطناعي، الفصل 4؛ مشروع البحث يذكر AIP331 الفصل 3 ص 85 والفصل 4 ص 89 و107.',
    what: 'تحسب الفجوة بين متوسط المحاور والحد المستهدف، ثم تقسمها على أفضل زيادة ممكنة لكل ساعة من التدخلات المتبقية. الناتج تقدير متفائل للساعات المطلوبة.',
    where: 'تدعم Greedy Best-First وA* في مخطط تدخلات تحسين الجودة.',
    why: 'الاستدلال المقبول لا يبالغ في تقدير التكلفة المتبقية، وهو ما يساعد A* في الحفاظ على أمثلية أقل تكلفة بالساعات.',
    code: [
      ['معدل التحسن المتبقي والفجوة إلى الهدف', sourceBlock('double planner_heuristic_actions(', 18)],
      ['تصدير الدالة عبر واجهة WebAssembly', sourceBlock('double algo_planner_heuristic(', 12)],
    ],
  },
  {
    title: 'BFS & DFS Planner | البحث بالعرض والعمق',
    category: 'البحث في الذكاء الاصطناعي',
    complexity: 'حتى O(n·2ⁿ) زمنًا وO(n·2ⁿ) مساحة للحالات والخطط المحفوظة',
    book: 'الذكاء الاصطناعي، الفصل 3؛ البحث في فضاء حالات تدخلات التحسين.',
    what: 'الحالة هي مجموعة التدخلات المطبقة ومتوسطات المحاور. BFS يستكشف عدد التدخلات مستوىً بعد مستوى؛ DFS يتبع فرعًا إلى العمق ثم يرجع.',
    where: 'يعرض AlgorithmsComparisonPanel.tsx نتيجة كل مخطط وعدد الحالات الموسعة وحجم الجبهة.',
    why: 'المقارنة تشرح اختلاف استراتيجية الاستكشاف: BFS مناسب للأقل عددًا من الأفعال، وDFS يوضح البحث العميق، لكنه لا يضمن أقل تكلفة ساعات.',
    code: [
      ['قائمة انتظار لـBFS ومكدس لـDFS', sourceExcerpt('if (algorithm == 0 || algorithm == 1) {', 24)],
      ['إنهاء DFS عند بلوغ متوسط الهدف', sourceExcerpt('if (algorithm == 1 && current_mean >= threshold) {', 8)],
    ],
  },
  {
    title: 'Uniform-Cost Search | البحث موحد التكلفة',
    category: 'البحث في الذكاء الاصطناعي',
    complexity: 'فضاء أسوأ حالة أسي: O(2ⁿ) حالات؛ أولوية الجبهة تضيف كلفة O(log F) لكل إدخال/إزالة',
    book: 'الذكاء الاصطناعي، الفصل 3؛ معيار المسار g(n) هو مجموع ساعات التدخل.',
    what: 'يختار من الجبهة الحالة ذات أقل تكلفة متراكمة g(n)، ويستمر حتى يجد حالة تحقق الحد المطلوب.',
    where: 'يستخدم كمرجع أمثل لمقارنة تكلفة A* في اختبارات المشروع.',
    why: 'يضمن أقل تكلفة عندما تكون تكاليف الأفعال غير سالبة، لكنه قد يوسع حالات كثيرة قبل الوصول للهدف.',
    code: [
      ['UCS يجعل أولوية الحالة هي التكلفة المتراكمة', sourceExcerpt('const auto priority_for =', 9)],
      ['ترتيب الجبهة ذات الأولوية', sourceBlock('struct PlannerNodeWorse {', 16)],
    ],
  },
  {
    title: 'Greedy Best-First | البحث الجشع بالأفضلية',
    category: 'البحث في الذكاء الاصطناعي',
    complexity: 'فضاء أسوأ حالة أسي O(2ⁿ)؛ كلفة الجبهة O(log F) لكل إدخال/إزالة',
    book: 'الذكاء الاصطناعي، الفصل 4؛ البحث الموجه بدالة h(n).',
    what: 'يرتب الحالات حسب h(n) فقط، أي التقدير المتبقي إلى الهدف، ولا يضيف تكلفة المسار المقطوع.',
    where: 'أحد المخططات المعروضة للمقارنة في لوحة خوارزميات التحسين.',
    why: 'قد يصل بسرعة إلى خطة تبدو قريبة، لكنه لا يضمن أن ساعاتها أقل من كل الحلول الأخرى.',
    code: [
      ['Greedy يختار h(n)، مقابل g(n)+h(n) في A*', sourceExcerpt('const auto priority_for =', 9)],
      ['إدخال الحالة في طابور الأولوية', sourceExcerpt('std::priority_queue<PlannerNode', 16)],
    ],
  },
  {
    title: 'A* Search | البحث بخوارزمية A*',
    category: 'البحث في الذكاء الاصطناعي',
    complexity: 'فضاء أسوأ حالة أسي O(2ⁿ)، والذاكرة تتبع عدد الحالات والجبهات المحفوظة',
    book: 'الذكاء الاصطناعي، الفصل 4؛ f(n)=g(n)+h(n).',
    what: 'يجمع التكلفة الفعلية حتى الحالة g(n) مع الحد الأدنى المقدر المتبقي h(n). يبدأ بأفضل مجموع، ويتوقف عند بلوغ الهدف.',
    where: 'يخطط لتدخلات تحسين مقررات ضعيفة في QualityAssuranceAgent، ويُعرض للمقارنة مع UCS.',
    why: 'مع استدلال مقبول ومتسق وتكاليف غير سالبة، يوجه البحث نحو الهدف مع الحفاظ على أقل تكلفة ساعات.',
    code: [
      ['A* يجمع تكلفة المسار والتقدير المتبقي', sourceExcerpt('const auto priority_for =', 9)],
      ['اختيار أقل f(n) من الجبهة', sourceExcerpt('std::priority_queue<PlannerNode', 20)],
      ['ترميز خوارزميات التخطيط في C++', sourceBlock('int algo_plan(', 24)],
    ],
  },
];

function takePage(titlePrefix) {
  const index = allPages.findIndex((page) => page.title.startsWith(titlePrefix));
  if (index < 0) throw new Error(`Discussion page not found: ${titlePrefix}`);
  return allPages.splice(index, 1)[0];
}

const mergeSortPage = takePage('Merge Sort');
const quickSortPage = takePage('Quick Sort');
const insertionSortPage = takePage('Insertion Sort');
quickSortPage.title = 'Quick Sort + Insertion Sort | الترتيب السريع والإدراج';
quickSortPage.complexity =
  'Quick Sort: O(n log n) متوقع وO(n²) أسوأ حالة · Insertion Sort: O(n²)، وO(n) أفضل حالة';
quickSortPage.what +=
  ' وعندما يصبح الجزء الجاري ترتيبه 10 عناصر أو أقل، يتحول التنفيذ إلى Insertion Sort.';
quickSortPage.why +=
  ' ويقلل Insertion Sort كلفة الاستدعاء التكراري للأجزاء القصيرة.';
quickSortPage.code.push(...insertionSortPage.code);

const binarySearchPage = takePage('Binary Search & Bounds');
const quickselectPage = takePage('Quickselect / Median');
const heapPage = takePage('Binary Heap & Top-K');
const graphPage = takePage('Graph / Adjacency List');
const unionFindPage = takePage('Union-Find');
const kruskalPage = takePage('Kruskal & MST');
kruskalPage.title = 'Kruskal MST + Union-Find + DFS | التجميع بالشجرة الممتدة';
kruskalPage.what +=
  ' ثم يستخدم DFS لاستخراج المكونات المتصلة بعد فصل الحواف الأثقل.';
kruskalPage.code = [
  ...unionFindPage.code,
  ...kruskalPage.code,
  ['DFS — استخراج المكونات المتصلة', graphPage.code[2][1]],
];

const dijkstraPage = takePage('Dijkstra');
const knapsackPage = takePage('Greedy Knapsack');
const dynamicKnapsackPage = takePage('0/1 Knapsack DP');
const backtrackingKnapsackPage = takePage('Backtracking Knapsack');
knapsackPage.title = '0/1 Knapsack DP vs Greedy / Backtracking | مسألة الحقيبة';
knapsackPage.complexity =
  'Greedy: O(n log n) · DP: O(nW) زمنًا ومساحة · Backtracking: أسوأ حالة O(2ⁿ)';
knapsackPage.book =
  'مرجع المقرر: Algorithms، الفصول 4.1 و5–7؛ مقارنة تطبيقية بين استراتيجيات الحل.';
knapsackPage.what =
  `${knapsackPage.what} ${dynamicKnapsackPage.what} ${backtrackingKnapsackPage.what}`;
knapsackPage.where =
  `${knapsackPage.where} ${dynamicKnapsackPage.where} ${backtrackingKnapsackPage.where}`;
knapsackPage.why =
  `${knapsackPage.why} ${dynamicKnapsackPage.why} ${backtrackingKnapsackPage.why}`;
knapsackPage.code = [
  ...knapsackPage.code,
  ...dynamicKnapsackPage.code,
  ...backtrackingKnapsackPage.code,
];

const levenshteinPage = takePage('Levenshtein');
const pages = [
  mergeSortPage,
  quickSortPage,
  binarySearchPage,
  quickselectPage,
  heapPage,
  kruskalPage,
  dijkstraPage,
  knapsackPage,
  levenshteinPage,
];

const overviewRows = [
  ['Merge Sort', 'ترتيب مستقر مضمون', 'O(n log n)'],
  ['Quick Sort + Insertion Sort', 'ترتيب الأرقام مع تحسين الأجزاء الصغيرة', 'متوقع O(n log n)'],
  ['Binary Search & Bounds', 'البحث والحدود في بيانات مرتبة', 'O(log n)'],
  ['Quickselect / Median', 'اختيار رتبة أو وسيط دون ترتيب كامل', 'O(n) متوقع'],
  ['Binary Heap / Top-K', 'الكومة واستخراج أفضل k عناصر', 'O(n log k)'],
  ['Kruskal + Union-Find + DFS', 'الشجرة الممتدة وتجميع المقررات', 'O(E log E)'],
  ['Dijkstra', 'أقصر مسار بأوزان غير سالبة', 'O((V + E) log V)'],
  ['0/1 Knapsack: DP / Greedy / Backtracking', 'مقارنة اختيار تدخلات الميزانية', 'O(nW) إلى O(2ⁿ)'],
  ['Levenshtein', 'قياس اختلاف أسماء المقررات', 'O(mn)'],
];

const comparisonHelpers = [
  ['عداد المقارنات', 'void compare_count('],
  ['عداد التبديلات', 'void swap_count('],
  ['مقارنة عنصرين', 'int compare('],
  ['تبديل عنصرين', 'void swap_values('],
];

const fullCodeSections = [
  {
    title: '1. Merge Sort | الترتيب بالدمج',
    blocks: [
      ...comparisonHelpers,
      ['دمج نصفين مرتبين', 'void merge_ranges('],
      ['التقسيم والاستدعاء التكراري', 'void merge_sort_range('],
      ['واجهة Merge Sort في C++', 'int algo_merge_sort('],
    ],
  },
  {
    title: '2. Quick Sort + Insertion Sort | الترتيب السريع والإدراج',
    blocks: [
      ...comparisonHelpers,
      ['Insertion Sort للأجزاء الصغيرة', 'void insertion_range('],
      ['Hoare Partition والمحور العشوائي', 'int hoare_partition('],
      ['Quick Sort مع حد Insertion Sort', 'void quick_sort_range('],
      ['واجهتا الترتيب في C++', 'int algo_insertion_sort('],
      ['واجهة Quick Sort في C++', 'int algo_quick_sort('],
    ],
  },
  {
    title: '3. Binary Search & Bounds | البحث الثنائي والحدود',
    blocks: [
      ...comparisonHelpers.slice(0, 3),
      ['البحث عن قيمة دقيقة', 'int algo_binary_search('],
      ['Lower Bound وUpper Bound', 'int algo_bound('],
    ],
  },
  {
    title: '4. Quickselect / Median | الاختيار السريع والوسيط',
    blocks: [
      ...comparisonHelpers,
      ['التقسيم الثلاثي واختيار الرتبة k', 'int quick_select_range('],
      ['واجهة Quickselect في C++', 'int algo_quick_select('],
    ],
  },
  {
    title: '5. Binary Heap & Top-K | الكومة وأفضل العناصر',
    blocks: [
      ...comparisonHelpers,
      ['تمثيل الكومة', 'struct Heap'],
      ['رفع عنصر داخل الكومة', 'void heap_sift_up('],
      ['إنزال عنصر داخل الكومة', 'void heap_sift_down('],
      ['إنشاء الكومة', 'void* algo_heap_create('],
      ['إضافة عنصر', 'int algo_heap_push('],
      ['إزالة أصغر عنصر', 'int algo_heap_pop('],
      ['قراءة رأس الكومة', 'int algo_heap_peek('],
      ['قراءة حجم الكومة', 'int algo_heap_size('],
      ['قراءة عنصر من الكومة', 'int algo_heap_get('],
      ['تحرير الكومة', 'void algo_heap_destroy('],
      ['استخراج أفضل k عناصر بكومة محدودة', 'int algo_top_k('],
    ],
  },
  {
    title: '6. Kruskal MST + Union-Find + DFS | الشجرة الممتدة والتجميع',
    blocks: [
      ['تمثيل حافة الرسم البياني', 'struct Edge'],
      ...comparisonHelpers.slice(0, 1),
      ['قراءة الحواف', 'std::vector<Edge> read_edges('],
      ['ترتيب الحواف الصالحة حسب الوزن', 'std::vector<Edge> sorted_valid_edges('],
      ['إضافة حافة إلى قائمة التجاور', 'void add_undirected('],
      ['Union-Find مع ضغط المسار والرتبة', 'class DisjointSet'],
      ['إنشاء Union-Find', 'void* algo_uf_create('],
      ['إيجاد الممثل', 'int algo_uf_find('],
      ['اتحاد مجموعتين', 'int algo_uf_union('],
      ['فحص الاتصال', 'int algo_uf_connected('],
      ['عدد المكونات', 'int algo_uf_count('],
      ['تحرير Union-Find', 'void algo_uf_destroy('],
      ['Kruskal لبناء الشجرة الممتدة', 'int algo_kruskal('],
      ['DFS للمكونات المتصلة', 'int algo_dfs_components('],
      ['تجميع MST بعد قطع الحواف الأثقل', 'int algo_mst_clusters('],
    ],
  },
  {
    title: '7. Dijkstra | أقصر مسار',
    blocks: [
      ['تمثيل الحافة', 'struct Edge'],
      ['قراءة الحواف', 'std::vector<Edge> read_edges('],
      ['مدخلات قائمة أولوية المسافات', 'struct DistanceEntry'],
      ['قائمة تجاور غير موجهة', 'void add_undirected('],
      ['إضافة أقل مسافة إلى الكومة', 'void distance_heap_push('],
      ['إزالة أقل مسافة من الكومة', 'DistanceEntry distance_heap_pop('],
      ['Dijkstra وتحديث المسافات والأسلاف', 'int algo_dijkstra('],
    ],
  },
  {
    title: '8. 0/1 Knapsack | DP وGreedy وBacktracking',
    blocks: [
      ...comparisonHelpers.slice(0, 1),
      ['نسبة القيمة إلى الوزن', 'double item_ratio('],
      ['ترتيب العناصر حسب النسبة', 'void stable_sort_by_ratio('],
      ['الحل الجشع', 'int algo_greedy_knapsack('],
      ['البرمجة الديناميكية وإعادة بناء الحل', 'int algo_dp_knapsack('],
      ['البحث مع حد علوي وتقليص الفروع', 'void knapsack_dfs('],
      ['واجهة Backtracking وإرجاع العناصر', 'int algo_backtracking_knapsack('],
    ],
  },
  {
    title: '9. Levenshtein | مسافة التحرير',
    blocks: [
      ['المسافة باستخدام صفين', 'int algo_levenshtein('],
      ['جدول البرمجة الديناميكية الكامل', 'int algo_levenshtein_table('],
    ],
  },
];

const codeAppendixPages = fullCodeSections.flatMap((section) => {
  const sourceText = section.blocks
    .map(([label, marker]) => `// ${label}\n${completeSourceBlock(marker)}`)
    .join('\n\n');
  const lines = sourceText.split('\n');
  const linesPerPage = 55;
  const pageCount = Math.ceil(lines.length / linesPerPage);
  return Array.from({ length: pageCount }, (_, index) => ({
    title: section.title,
    part: index + 1,
    parts: pageCount,
    code: lines.slice(index * linesPerPage, (index + 1) * linesPerPage).join('\n'),
  }));
});

const e = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

function codeCards(entries = []) {
  return entries
    .map(
      ([label, text]) => `
        <div class="code-card">
          <div class="code-label">${e(label)} <span>src/algorithms/cpp/algorithms.cpp</span></div>
          <pre dir="ltr"><code>${e(text)}</code></pre>
        </div>`
    )
    .join('');
}

function chapterPage(page, index) {
  return `
    <article class="page chapter">
      <header class="running"><span>دليل المناقشة | خوارزميات C++</span><span>${e(page.category)}</span></header>
      <div class="chapter-number">الخوارزمية ${String(index + 1).padStart(2, '0')} / ${String(pages.length).padStart(2, '0')}</div>
      <h1>${e(page.title)}</h1>
      <div class="complexity">${e(page.complexity)}</div>
      <div class="book-ref"><b>مرجع المقرر:</b> ${e(page.book)}</div>
      <section class="code-list">${codeCards(page.code)}</section>
      <div class="explanation-grid">
        <section class="explanation"><h2>بتعمل إيه؟</h2><p>${e(page.what)}</p></section>
        <section class="explanation"><h2>أين تظهر في المشروع؟</h2><p>${e(page.where)}</p></section>
        <section class="explanation"><h2>ليه استخدمناها؟</h2><p>${e(page.why)}</p></section>
      </div>
      <footer class="source-note">مقتطف من التنفيذ الفعلي؛ الكود الكامل لهذه المجموعة في الملحق. <span>${index + 3}</span></footer>
    </article>`;
}

const tableRows = overviewRows
  .map(
    ([algorithm, task, complexity]) =>
      `<tr><td dir="ltr">${e(algorithm)}</td><td>${e(task)}</td><td dir="ltr">${e(complexity)}</td></tr>`
  )
  .join('');

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>دليل مناقشة خوارزميات C++ في مشروع تحليل الاستبيانات</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #e8edf2; color: #23384c; font-family: Tahoma, Arial, sans-serif; }
  body { font-size: 11pt; line-height: 1.65; }
  .page { width: 210mm; height: 297mm; margin: 0 auto 8mm; padding: 16mm 18mm 15mm; background: #fff; position: relative; overflow: hidden; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .cover { display: flex; flex-direction: column; justify-content: center; text-align: center; background: linear-gradient(160deg, #f8fbfc, #eaf3f3 60%, #fff); }
  .eyebrow { color: #0c7775; font-weight: bold; letter-spacing: .04em; font-size: 12pt; }
  .cover h1 { font-size: 31pt; line-height: 1.45; color: #173c59; margin: 17mm 0 5mm; }
  .cover .subtitle { font-size: 17pt; color: #0b7372; font-weight: bold; }
  .cover .lead { max-width: 150mm; margin: 10mm auto; font-size: 13pt; color: #3c5265; }
  .cover .pill { border: 1px solid #b7d7d4; color: #245c61; border-radius: 20px; padding: 3mm 7mm; margin: 2mm auto; font-size: 10pt; }
  .cover .footer-title { position:absolute; bottom:17mm; right:18mm; left:18mm; border-top: 1px solid #cfdbdf; padding-top: 4mm; color:#657788; font-size:9pt; }
  .running { display:flex; justify-content:space-between; color:#657b8b; border-bottom:1px solid #d5e0e5; padding-bottom:2mm; font-size:8.5pt; }
  .chapter-number { margin-top: 7mm; color:#0e7777; font-weight:bold; font-size:9pt; }
  h1 { color:#173c59; font-size:22pt; line-height:1.35; margin:2mm 0 2mm; }
  .complexity { color:#fff; background:#173c59; padding:2.4mm 4mm; border-radius:2mm; font-weight:bold; font-size:9.5pt; direction:rtl; }
  .book-ref { margin:2mm 0 3mm; color:#5f7282; font-size:8.5pt; }
  .code-list { display:flex; flex-direction:column; gap:2mm; }
  .code-card { border:1px solid #d8e2e8; border-radius:2mm; overflow:hidden; break-inside:avoid; }
  .code-label { background:#edf3f7; color:#31566f; padding:1.4mm 3mm; font-size:8pt; font-weight:bold; display:flex; justify-content:space-between; }
  .code-label span { direction:ltr; font-family:Consolas,monospace; color:#718291; font-weight:normal; }
  pre { margin:0; padding:2.5mm 3mm; background:#f7f9fb; color:#203247; font:7.25pt/1.26 Consolas,'Courier New',monospace; text-align:left; white-space:pre-wrap; overflow-wrap:anywhere; tab-size:2; }
  .code-appendix pre { font-size:6.4pt; line-height:1.22; }
  code { font:inherit; }
  .explanation-grid { margin-top:3mm; display:grid; grid-template-columns:1fr 1fr; gap:2.2mm; }
  .explanation { border-right:3px solid #48aaa0; background:#f5f8fa; padding:2mm 3mm; border-radius:1mm; }
  .explanation:last-child:nth-child(odd) { grid-column:1 / -1; }
  h2 { font-size:10pt; color:#0b7372; margin:0 0 1mm; }
  p { margin:0; font-size:8.6pt; line-height:1.58; }
  .source-note { position:absolute; bottom:7mm; right:18mm; left:18mm; border-top:1px solid #d5e0e5; padding-top:2mm; color:#738292; font-size:7.5pt; display:flex; justify-content:space-between; }
  .architecture { margin:8mm 0; display:grid; gap:3mm; }
  .step { border:1px solid #cddde3; background:#f5f8fa; border-radius:3mm; padding:4mm; text-align:center; font-weight:bold; color:#1e4c67; }
  .arrow { color:#0a8a82; text-align:center; font-size:18pt; line-height:1; }
  .note { border-right:4px solid #12a095; background:#e9f5f3; padding:4mm; border-radius:2mm; margin-top:5mm; }
  table { width:100%; border-collapse:collapse; font-size:8.1pt; margin-top:5mm; }
  th { background:#173c59; color:#fff; padding:2mm; }
  td { border-bottom:1px solid #d9e2e7; padding:2mm; vertical-align:top; }
  tr:nth-child(even) td { background:#f3f7f9; }
  .guide-grid { display:grid; grid-template-columns:1fr 1fr; gap:4mm; margin-top:8mm; }
  .guide-card { background:#f2f7f8; padding:4mm; border-radius:2mm; border-top:3px solid #46a79f; }
  .closing-quote { margin-top:10mm; padding:7mm; background:#edf3f8; border-radius:3mm; text-align:center; font-size:13pt; color:#21435b; }
  @media screen { .page { box-shadow:0 3px 18px #b5c1ca; } }
  @media print { html,body { background:#fff; } .page { margin:0; box-shadow:none; } }
</style>
</head>
<body>
  <article class="page cover">
    <div class="eyebrow">مناقشة مبنية على التنفيذ الفعلي للمشروع</div>
    <h1>دليل مناقشة الخوارزميات</h1>
    <div class="subtitle">C++ وWebAssembly</div>
    <p class="lead">النسخة الجديدة من دليل الخوارزميات التسع في الملف الأصلي، محدثة إلى التنفيذ الحالي بلغة C++.</p>
    <div class="pill">التسع مجموعات فقط · شرح الفكرة والاستخدام والتعقيد · الكود الكامل في الملحق</div>
    <div class="pill">المشروع: تحليل استبيانات تقييم المقررات وضمان الجودة</div>
    <div class="footer-title">إعداد للمناقشة الشفهية — أسماء الملفات ومسارات التنفيذ مطابقة للمستودع الحالي.</div>
  </article>
  <article class="page">
    <header class="running"><span>دليل المناقشة | خوارزميات C++</span><span>قبل أن تبدأ</span></header>
    <div class="chapter-number">طريقة قراءة الدليل</div>
    <h1>من واجهة المشروع إلى كود C++</h1>
    <p>واجهة الموقع مبنية بـReact وTypeScript. ملفات TypeScript الخاصة بالخوارزميات هي محولات تحافظ على واجهة التطبيق، أما تنفيذ الخوارزميات فيوجد في مصدر C++ ويعمل داخل المتصفح بملف WebAssembly المولّد.</p>
    <div class="architecture">
      <div class="step">صفحات وواجهات React<br><small>pages/ وcomponents/</small></div>
      <div class="arrow">↓</div>
      <div class="step">محولات TypeScript<br><small>src/algorithms/*.ts</small></div>
      <div class="arrow">↓</div>
      <div class="step">جسر الذاكرة والتهيئة<br><small>src/algorithms/wasmRuntime.ts · src/main.tsx</small></div>
      <div class="arrow">↓</div>
      <div class="step">الخوارزميات الفعلية<br><small>src/algorithms/cpp/algorithms.cpp → algorithms.mjs</small></div>
    </div>
    <div class="note"><b>معلومة مهمة:</b> الأقسام التالية تعرض التسع مجموعات الموجودة في الملف الأصلي فقط. أُضيف في نهاية الدليل ملحق بالكود الكامل لوظائف C++ التابعة لهذه المجموعات.</div>
    <div class="guide-grid">
      <div class="guide-card"><h2>احفظ المهمة</h2><p>ابدأ بشرح المشكلة التي تحلها الخوارزمية، ثم اذكر البيانات التي تدخلها والنتيجة التي تعيدها.</p></div>
      <div class="guide-card"><h2>اشرح سبب الاختيار</h2><p>اربط التعقيد وشكل البيانات باستخدامها الفعلي في لوحة التحليل.</p></div>
      <div class="guide-card"><h2>افهم المسار</h2><p>صفحة الواجهة → محول TypeScript → WebAssembly → تنفيذ C++.</p></div>
      <div class="guide-card"><h2>افهم الأجزاء المساندة</h2><p>تظهر هياكل مثل الكومة وUnion-Find داخل مجموعات الخوارزميات التسع لخدمة تنفيذها.</p></div>
    </div>
    <footer class="source-note">المصدر الأساسي: src/algorithms/cpp/algorithms.cpp <span>2</span></footer>
  </article>
  ${pages.map(chapterPage).join('\n')}
  <article class="page">
    <header class="running"><span>دليل المناقشة | خوارزميات C++</span><span>مراجعة سريعة</span></header>
    <div class="chapter-number">اربط كل اسم بسبب الاستخدام</div>
    <h1>ملخص الخوارزميات في المشروع</h1>
    <table>
      <thead><tr><th>الخوارزمية</th><th>المهمة في المشروع</th><th>التعقيد/الفكرة</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
    <div class="note"><b>جملة للمناقشة:</b> «اخترنا Merge Sort للترتيب المستقر، وQuick Sort مع Insertion Sort للأجزاء الصغيرة، والبحث الثنائي والحدود للبيانات المرتبة، وQuickselect للوسيط، والكومة لأفضل k؛ ثم Kruskal وUnion-Find وDFS للتجميع، وDijkstra لأقصر مسار، وDP/Greedy/Backtracking لمقارنة الحقيبة، وLevenshtein لتشابه الأسماء.»</div>
    <footer class="source-note">للتفاصيل والتعقيدات المرجعية: docs/ALGORITHMS.md <span>${pages.length + 3}</span></footer>
  </article>
  ${codeAppendixPages
    .map(
      (page, index) => `
    <article class="page code-appendix">
      <header class="running"><span>الملحق | الكود الكامل من C++</span><span>${e(page.title)}</span></header>
      <div class="chapter-number">الجزء ${page.part} / ${page.parts}</div>
      <div class="code-card">
        <div class="code-label">${e(page.title)} <span>src/algorithms/cpp/algorithms.cpp</span></div>
        <pre dir="ltr"><code>${e(page.code)}</code></pre>
      </div>
      <footer class="source-note">الكود مأخوذ من مصدر C++ الحالي؛ قد يتصل الجزء بالصفحة التالية. <span>${pages.length + 4 + index}</span></footer>
    </article>`
    )
    .join('\n')}
</body>
</html>`;

await writeFile(htmlPath, html, 'utf8');
console.log(`Generated printable guide: ${htmlPath}`);
console.log(
  `Algorithm groups: ${pages.length}; code appendix pages: ${codeAppendixPages.length}; total pages: ${pages.length + 3 + codeAppendixPages.length}`
);
