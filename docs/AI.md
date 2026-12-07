# الذكاء الاصطناعي المبني من الصفر (`src/ai/`)

تعتمد المنظومة في تشخيص المقررات وتخطيط التحسين على محرك ذكاء اصطناعي مبني بالكامل من الصفر (دون مكتبات خارجية) وفق منهج **Artificial Intelligence (`AIP331` — د. سارة أبو حشيش)** يجمع بين **الوكلاء الذكيين وبيئة المهمة (Ch1)**، **حساب المحمولات والاستدلال الأمامي (Ch2)**، و**البحث غير الموجه والموجه عبر `A* Graph Search` (Ch3–Ch4)**.

## ما هذا المحرك وما ليس هو

- لا يوجد نموذج تعلم آلي مدرّب داخل التطبيق. التحليل المحلي يستخدم إحصاءات وقواعد صريحة وخوارزميات نصية مكتوبة للتطبيق.
- لا يستخدم المحرك `RAG` أو قاعدة متجهات لاسترجاع مصادر. وصفه بأنه RAG غير دقيق.
- `Gemini` إضافة اختيارية تتطلب إعداد مفتاح API؛ التحليل المحلي لا يعتمد عليها.
- يتعلم `Learning Agent` من الانتقالات بين نتائج المقرر عبر الفصول الدراسية، لا من سجل فصل منفرد. بيانات فصل واحد لا تحتوي انتقالًا زمنيًا، ولذلك لا تعلّمه شيئًا عن تغير الأثر بين الفصول.

---

## 1. مواصفات الوكيل الذكي — إطار PEAS وخصائص البيئة السبعة (`src/ai/agent.ts`)

| المكوّن | الوصف في نظام ضمان الجودة (EPUNU) |
| :--- | :--- |
| **مقاييس الأداء (Performance)** | دقة رصد المقررات دون حد الجودة (`threshold`)، تقليل تكلفة الساعات اللازمة للوصول إلى الهدف عبر `A*`، وشفافية التعليل عبر تتبّع القواعد المفعّلة. |
| **البيئة (Environment)** | استبيانات التقييم الطلابية على مقياس ليكرت (`1..5`) للكليات الخمس، التاريخ الزمني عبر الفصول، الردود النصية المفتوحة، ومقارنة أقران نفس المستوى. |
| **المشغّلات (Actuators)** | إصدار تنبيهات المخاطرة، اشتقاق توصيات التدخل، توليد خطة التحسين المثلى بالساعات عبر `A*`، وتحديث التقارير (`PDF` / `Excel` / خطط العمل). |
| **المستشعرات (Sensors)** | ملفات `Excel / CSV` المستوردة، روابط `Google Forms / Sheets` الحية، المؤشرات الإحصائية (`StdDev`, `Polarization`, `Z-Score`)، وتحليل التعليقات ثنائي اللغة. |

### تصنيف بيئة المهمة وفق الأبعاد السبعة (`AIP331 Ch1`, ص 21–25)

| البُعد البيئي | التصنيف في المشروع | السبب العملي |
| :--- | :--- | :--- |
| **قابلية الملاحظة (`Observability`)** | مرئية جزئيًا (`Partially Observable`) | نسبة مشاركة الطلاب لا تبلغ 100% دائمًا وتوجد ظروف صفّية غير مرصودة رقميًا |
| **عدد الوكلاء (`Agents`)** | وكيل منفرد (`Single Agent`) | وكيل جودة مركزي واحد يتخذ قرارات التقييم والتخطيط داخل المنظومة |
| **الحتمية (`Determinism`)** | عشوائية / احتمالية (`Stochastic`) | استجابات الطلاب وتعليقاتهم المفتوحة تتسم بالتباين والاستقطاب وعدم اليقين |
| **التتابع (`Episodic vs Sequential`)** | تسلسلية (`Sequential`) | خطط وتدخلات الفصل الحالي تؤثر على تقييم المقرر في الفصول اللاحقة (`termHistory`) |
| **الديناميكية (`Static vs Dynamic`)** | شبه ديناميكية / ديناميكية (`Semidynamic`) | تقييمات `Google Forms` الحية وتغييرات حد التنبيه تتجدد أثناء تشغيل النظام |
| **التقطّع (`Discrete vs Continuous`)** | متقطعة (`Discrete`) | فضاء خطط التحسين يتكون من قائمة محددة من `12` تدخلاً و`5` محاور |
| **معرفة القوانين (`Known vs Unknown`)** | معروفة (`Known`) | أثر كل تدخل وتكلفته بالساعات محددان سلفًا في نموذج الانتقال بوضوح |

## 2. نوع الوكيل (`QualityAssuranceAgent`, `AIP331 Ch1` ص 27–39)

تجاوزنا الوكيل الانعكاسي البسيط (`Simple Reflex`, ص 27) إلى وكيل هجين متكامل يجمع الأنواع الأربعة التالية:
- **وكيل مبني على النموذج (`Model-based`, ص 30–32):** يحتفظ عبر `termHistoryModel` بسجل التقييم الفصلي لكل مقرر لاكتشاف التراجع الزمني عبر الدورات (`perceive()`).
- **وكيل مبني على الهدف (`Goal-based`, ص 33–34):** يستدعي خوارزمية `A*` لإيجاد سلسلة تدخلات تحقق الهدف `courseMean(state) >= threshold` كلما هبط المقرر عن الحد.
- **وكيل مبني على المنفعة (`Utility-based`, ص 34–36):** يحسب درجة المخاطرة الكمية `computeCourseRiskUtility` (`5..98`) لترتيب الأولويات، ويقيس كفاءة الخطط بتقليل إجمالي الساعات `costHours`.
- **وكيل متعلّم (`Learning Agent`, Fig. 11 ص 37–39):** يضم المكونات الأربعة الكاملة:
  1. **عنصر الأداء (`Performance Element`):** يولّد التشخيص وخطة `A*`.
  2. **الناقد (`Critic`):** يقارن تغير المقرر الفعلي بين الفصول (`termHistory`) بمعيار التحسن المستهدف.
  3. **عنصر التعلّم (`Learning Element`):** يحدّث معاملات استجابة المحاور تجريبيًا (`learnedMultipliers` في `[0.80..1.25]`) عبر كل تحول فصلي في `perceive()`.
  4. **مولّد المشكلات (`Problem Generator`):** يقترح إجراءً استكشافيًا (مثل حملة مشاركة عند انخفاض العينة أو تجربة تدخل ثانوي) لجمع خبرة جديدة وعدم الاقتصار على القرار الجشع.

---

## 3. صياغة مسألة البحث في الفضاء (`src/ai/search/improvementPlanner.ts`)

- **الحالة (`State`):** كائن `{ sectionMeans: Record<'course' | 'book' | 'teach' | 'lab' | 'exam', number>, applied: string[] }` حيث `applied` مرتبة أبجديًا لتوحيد الحالات المتكافئة بغض النظر عن ترتيب التطبيق.
- **الحالة الابتدائية (`Initial State`):** متوسطات محاور المقرر الخمسة، مع قائمة `applied = []`.
- **الأفعال (`Actions`):** أي تدخل $i \in \text{QUALITY\_INTERVENTIONS}$ غير موجود في `applied`.
- **نموذج الانتقال (`Result`):** تحديث المحور المستهدف `sectionMeans[i.targetSection] = min(5, prev + i.effect)` وإدراج `i.id` في موضعه المرتب عبر `lowerBound`.
- **متوسط الحالة:** $\text{courseMean}(s) = \frac{1}{5}\sum_{k=1}^{5} s.\text{sectionMeans}[k]$.
- **اختبار الهدف (`Goal Test`):** $\text{courseMean}(s) \ge \text{threshold}$.
- **تكلفة المسار (`Path Cost`):** $g(n) = \sum_{i \in \text{applied}} i.\text{costHours}$.
- **الخوارزميات المنفذة:** `A*` مستخدمة مباشرة في لوحة تشخيص كل مقرر (`SubjectAiPanel.tsx`) لاقتراح أرخص خطة تصل إلى حد الجودة، بينما تبقى خوارزميات `BFS` و`DFS` (المحدودة بعمق عدد التدخلات) و`UCS` و`Greedy Best-First` ودالة المقارنة `runAllPlanners` في الوحدة `improvementPlanner.ts` مع اختبارات الوحدة للتحقق من المثالية وتقليص توسّع العقد دون واجهة تجريبية منفصلة.
- **تكامل ميزانية الساعات:** بجانب خطة `A*` في `SubjectAiPanel.tsx`، يحسب النظام خطة `0/1 Knapsack DP` للوصول لأفضل تحسين ممكن ضمن ميزانية الساعات المتاحة لدى المستخدم (`5..60` ساعة).

### إثبات مقبولية دالة الاستدلال $h(n)$ (Admissibility Proof)

تُعرّف دالة الاستدلال في `improvementHeuristic` بالمعادلة:

$$h(n) = \frac{\max(0,\; \text{threshold} - \text{courseMean}(n))}{\text{bestRate}}$$

حيث:

$$\text{bestRate} = \max_{a \in \text{remaining}(n)} \frac{a.\text{effect} / 5}{a.\text{costHours}}$$

**برهان المقبولية `Admissibility` (`h(n) ≤ h*(n)`, `AIP331` ص 89 و107):**
1. كل تدخل $a$ يرفع محورًا واحدًا فقط من المحاور الخمسة بمقدار لا يتجاوز $a.\text{effect}$ (بسبب السقف `5.0`).
2. لذلك لا تتعدى الزيادة الفعلية في المتوسط العام $\text{courseMean}$ المقدار $\Delta\text{mean}(a) \le \frac{a.\text{effect}}{5}$.
3. وبقسمة الزيادة على التكلفة بالساعات، يكون أقصى معدل تحسن ممكن للمتوسط لكل ساعة عمل لأي فعل متبقٍ أقل من أو يساوي $\text{bestRate}$.
4. لكي يغطي أي مسار مثالي الفجوة المتبقية $G = \max(0,\; \text{threshold} - \text{courseMean}(n))$، يلزم أن تحقق تكلفته الفعلية $h^*(n)$ العلاقة $h^*(n) \cdot \text{bestRate} \ge G$.
5. وبالتالي فإن $h(n) = G / \text{bestRate} \le h^*(n)$ دائمًا دون استثناء؛ أي أن $h(n)$ **مقبولة (`Admissible`)** وتضمن مثالية `A*`.

**برهان الاتساق `Consistency` لـ `A* Graph Search` (`h(A) - h(B) ≤ g(A → B)`, `AIP331` ص 85 و107):**
1. عند الانتقال من الحالة $A$ إلى الحالة اللاحقة $B$ بتطبيق فعل تكلفته $c = g(A \to B)$، تقل مجموعة الأفعال المتبقية في $B$، لذا فإن $\text{bestRate}(B) \le \text{bestRate}(A)$.
2. وبسبب نقص المقام أو ثباته يكون $\frac{\text{gap}(B)}{\text{bestRate}(B)} \ge \frac{\text{gap}(B)}{\text{bestRate}(A)}$.
3. وبما أن تحسّن المتوسط $\Delta\text{mean} = \text{courseMean}(B) - \text{courseMean}(A) \le \text{bestRate}(A) \cdot c$، فإن $\text{gap}(A) - \text{gap}(B) \le \Delta\text{mean} \le \text{bestRate}(A) \cdot c$.
4. وبالتعويض ينتج: $h(A) - h(B) \le \frac{\text{gap}(A) - \text{gap}(B)}{\text{bestRate}(A)} \le c = g(A \to B)$، وهو ما يضمن عدم إعادة توسيع العقد مثاليًا في قائمة `CLOSED` (`explored`).

---

## 4. قواعد قاعدة المعرفة والاستدلال الأمامي (`src/ai/knowledgeBase.ts`)

يعتمد المحرك على التوحيد `unify(pattern, fact, bindings)` ثم تطبيق قاعدة **Modus Ponens** تكراريًا عبر `forwardChain` حتى الوصول لنقطة الثبات دون تكرار الحقائق.

### القواعد المنطقية (`QUALITY_RULES`)

- `R1`: $\text{LowMean}(?x) \land \text{Declining}(?x) \rightarrow \text{HighRisk}(?x)$
- `R2`: $\text{LowMean}(?x) \land \text{BelowPeers}(?x) \rightarrow \text{HighRisk}(?x)$
- `R3`: $\text{LowMean}(?x) \land \text{Polarized}(?x) \rightarrow \text{HighRisk}(?x)$
- `R4`: $\text{NearThreshold}(?x) \land \text{Declining}(?x) \rightarrow \text{Watch}(?x)$
- `R5`: $\text{Polarized}(?x) \land \text{LowParticipation}(?x) \rightarrow \text{Unreliable}(?x)$
- `R6`: $\text{HighRisk}(?x) \land \text{WeakSection}(?x, \text{teach}) \rightarrow \text{Recommend}(?x, \text{teach})$
- `R7`: $\text{HighRisk}(?x) \land \text{WeakSection}(?x, \text{lab}) \rightarrow \text{Recommend}(?x, \text{lab})$
- `R8`: $\text{HighRisk}(?x) \land \text{WeakSection}(?x, \text{exam}) \rightarrow \text{Recommend}(?x, \text{exam})$
- `R9`: $\text{HighRisk}(?x) \land \text{WeakSection}(?x, \text{book}) \rightarrow \text{Recommend}(?x, \text{book})$
- `R10`: $\text{HighRisk}(?x) \land \text{WeakSection}(?x, \text{course}) \rightarrow \text{Recommend}(?x, \text{course})$
- `R11`: $\text{Unreliable}(?x) \rightarrow \text{Recommend}(?x, \text{increase\_participation})$
- `R12`: $\text{Watch}(?x) \land \text{NegativeTopic}(?x, ?\text{topic}) \rightarrow \text{EscalateTopic}(?x, ?\text{topic})$

---

## 5. مثال تطبيقي حي على مقرر فعلي من بيانات النظام

عند تشغيل الوكيل ومحرك الاستدلال ومخطط `A*` على المقرر **`s4` — التفاضل والتكامل** (*Calculus & Analytical Geometry*، كلية علوم الحاسب، المستوى الأول، المتوسط الفعلي `3.36` مقابل حد التنبيه `3.50`):

1. **الحقائق المستخلصة (`extractFacts`):**
   - `LowMean(s4)`
   - `BelowPeers(s4)`
   - `WeakSection(s4, exam)`
   - `WeakSection(s4, course)`
   - `WeakSection(s4, teach)`
   - `WeakSection(s4, lab)`
   - `NegativeTopic(s4, teach)`
2. **مسار الاستدلال الأمامي (`forwardChain`):**
   - **العمق 1 — القاعدة `R2`:** اشتقاق `HighRisk(s4)` من `LowMean(s4) ∧ BelowPeers(s4)`.
   - **العمق 2 — القواعد `R6, R7, R8, R10`:** اشتقاق `Recommend(s4, teach)`، `Recommend(s4, lab)`، `Recommend(s4, exam)`، و`Recommend(s4, course)` اعتمادًا على الحقيقة المشتقة `HighRisk(s4)`.
3. **خطة التحسين المثلى عبر `A*` (مقارنة بـ `UCS`):**
   - **إجمالي الساعات:** `15` ساعة (`A*` توسّعت إلى **`12`** عقدة فقط مقابل **`36`** عقدة في `UCS`).
   - **المتوسط المتوقع بعد التطبيق:** `3.50` (بلوغ الهدف بنجاح).
   - **التدخلات المختارة:**
     1. إعداد مذكرة ملخصة معتمدة وإتاحتها إلكترونيًا (`Textbook · +0.25 · 6h`)
     2. نشر نموذج امتحان استرشادي ومعايير تقييم واضحة (`Exams · +0.30 · 5h`)
     3. تخصيص ساعات مكتبية أسبوعية منتظمة (`Instructor · +0.15 · 4h`)
