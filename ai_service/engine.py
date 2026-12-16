"""Explainable survey analysis based on the course's agent, logic, and search topics."""

from __future__ import annotations

import heapq
import itertools
import math
import re
import unicodedata
from difflib import SequenceMatcher
from typing import Any


SECTION_LABELS = {
    "course": ("محتوى المقرر", "Course content"),
    "book": ("الكتاب والمراجع", "Textbook and references"),
    "teach": ("أداء المحاضر", "Instructor delivery"),
    "lab": ("المعامل والتطبيق", "Labs and practice"),
    "exam": ("الاختبارات والتقييم", "Exams and assessment"),
}

TOPICS = {
    "teach": {
        "label": ("أداء المحاضر والشرح", "Instructor delivery"),
        "words": ("شرح", "الشرح", "دكتور", "المحاضر", "سؤال", "سرعة", "امثلة", "lecture", "instructor"),
    },
    "exam": {
        "label": ("الامتحانات والتغذية الراجعة", "Exams and feedback"),
        "words": ("امتحان", "اسئلة", "المنهج", "نتيجة", "تغذية", "واجبات", "exam", "feedback"),
    },
    "book": {
        "label": ("الكتاب الدراسي والمراجع", "Textbook and references"),
        "words": ("كتاب", "مراجع", "مذاكرة", "تحديث", "متاح", "textbook", "reference"),
    },
    "lab": {
        "label": ("المعامل والتطبيق العملي", "Labs and practical work"),
        "words": ("عملي", "معمل", "سكشن", "تطبيق", "اجهزة", "lab", "practical"),
    },
    "course": {
        "label": ("محتوى المادة", "Course content"),
        "words": ("محتوى", "المادة", "موضوعات", "نظري", "اهداف", "course content", "syllabus"),
    },
    "schedule": {
        "label": ("الجدول والتنظيم", "Schedule and organization"),
        "words": ("مواعيد", "تأجيل", "تنظيم", "محاضرات", "جدول", "schedule", "timetable"),
    },
}

POSITIVE_WORDS = {
    "ممتاز", "ممتازه", "واضح", "واضحه", "رائع", "مفيد", "مفيده", "منظم",
    "كويس", "كويسه", "جيد", "جيده", "سهل", "سهله", "متعاون", "مناسب",
    "excellent", "clear", "helpful", "great", "good", "organized",
}
NEGATIVE_WORDS = {
    "قديم", "قديمه", "صعب", "صعبه", "متأجل", "بتتأجل", "بطيء", "ضعيف",
    "ضعيفه", "سيئ", "سيئه", "معقد", "معقده", "خارج", "ناقص", "ناقصها",
    "محتاج", "محتاجين", "متأخر", "bad", "poor", "hard", "unclear", "slow",
}
NEGATIONS = {"مش", "غير", "لا", "ما", "مفيش", "بدون", "ليس", "ليست", "عدم"}

INTERVENTIONS = [
    ("teach-workshop", "ورشة طرق التدريس التفاعلية للمحاضر", "Teaching-methods workshop", "teach", .35, 12),
    ("teach-office-hours", "تخصيص ساعات مكتبية أسبوعية", "Weekly office hours", "teach", .15, 4),
    ("teach-recordings", "نشر محاضرات مسجلة وأمثلة محلولة", "Publish recorded lectures and examples", "teach", .25, 8),
    ("course-syllabus", "تحديث توصيف المقرر ومخرجات التعلم", "Update course outline and outcomes", "course", .30, 10),
    ("course-cases", "إضافة حالات دراسية تطبيقية", "Add applied case studies", "course", .20, 6),
    ("book-notes", "إعداد مذكرة معتمدة وإتاحتها إلكترونيًا", "Publish approved digital study notes", "book", .25, 6),
    ("book-refs", "تحديث الكتاب وإضافة مراجع حديثة", "Update textbook and references", "book", .35, 9),
    ("lab-sessions", "زيادة جلسات التطبيق العملي", "Add practical lab sessions", "lab", .40, 16),
    ("lab-maintenance", "تجهيز وصيانة أجهزة المعامل", "Maintain lab equipment", "lab", .20, 8),
    ("lab-ta-support", "زيادة دعم المعيدين في المعامل", "Increase lab teaching-assistant support", "lab", .25, 10),
    ("exam-rubric", "نشر نموذج امتحان ومعايير تقييم واضحة", "Publish a model exam and clear rubric", "exam", .30, 5),
    ("exam-feedback", "تقديم تغذية راجعة منظمة", "Provide structured assessment feedback", "exam", .25, 7),
]

QUALITY_RULES = [
    ("R1", (("LowMean", "?course"), ("Declining", "?course")), ("HighRisk", "?course")),
    ("R2", (("LowMean", "?course"), ("BelowPeers", "?course")), ("HighRisk", "?course")),
    ("R3", (("LowMean", "?course"), ("Polarized", "?course")), ("HighRisk", "?course")),
    ("R4", (("NearThreshold", "?course"), ("Declining", "?course")), ("Watch", "?course")),
    ("R5", (("Polarized", "?course"), ("LowParticipation", "?course")), ("Unreliable", "?course")),
    *[
        (f"R{index}", (("HighRisk", "?course"), ("WeakSection", "?course", section)),
         ("Recommend", "?course", section))
        for index, section in enumerate(("teach", "lab", "exam", "book", "course"), 6)
    ],
    ("R11", (("Unreliable", "?course"),), ("Recommend", "?course", "increase_participation")),
    ("R12", (("Watch", "?course"), ("NegativeTopic", "?course", "?topic")),
     ("EscalateTopic", "?course", "?topic")),
]


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه", "ـ": ""}))
    return re.sub(r"[^\w\s]", " ", text, flags=re.UNICODE).strip()


def classify_comment(text: str) -> dict[str, Any]:
    normalized = normalize(text)
    tokens = normalized.split()
    score = 0
    matched: list[str] = []
    for index, token in enumerate(tokens):
        negated = any(word in NEGATIONS for word in tokens[max(0, index - 2):index])
        if token in POSITIVE_WORDS:
            score += -1 if negated else 1
            matched.append(token)
        elif token in NEGATIVE_WORDS:
            score += .5 if negated else -1
            matched.append(token)
    if "خارج المنهج" in normalized:
        score -= 1
    tone = "pos" if score >= 1 else "neg" if score <= -1 else "mid"
    topics = [
        topic_id for topic_id, definition in TOPICS.items()
        if any(normalize(word) in normalized for word in definition["words"])
    ]
    return {
        "tone": tone,
        "topics": topics,
        "score": score,
        "matchedSignals": sorted(set(matched)),
    }


def classify_comments(comments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {**comment, **classify_comment(str(comment.get("text", "")))}
        for comment in comments
    ]


def _unify(pattern: tuple[str, ...], fact: tuple[str, ...], bindings: dict[str, str]) -> dict[str, str] | None:
    if len(pattern) != len(fact) or pattern[0] != fact[0]:
        return None
    result = dict(bindings)
    for expected, actual in zip(pattern[1:], fact[1:]):
        if expected.startswith("?"):
            if expected in result and result[expected] != actual:
                return None
            result[expected] = actual
        elif expected != actual:
            return None
    return result


def forward_chain(initial_facts: list[tuple[str, ...]]) -> tuple[list[tuple[str, ...]], list[dict[str, Any]]]:
    """Apply definite clauses until a fixed point, retaining a human-readable proof trace."""
    facts = list(dict.fromkeys(initial_facts))
    known = set(facts)
    trace: list[dict[str, Any]] = []
    changed = True
    while changed:
        changed = False
        for rule_id, premises, conclusion in QUALITY_RULES:
            bindings: list[dict[str, str]] = [{}]
            for premise in premises:
                next_bindings = []
                for binding in bindings:
                    for fact in facts:
                        matched = _unify(premise, fact, binding)
                        if matched is not None:
                            next_bindings.append(matched)
                bindings = next_bindings
                if not bindings:
                    break
            for binding in bindings:
                derived = tuple(binding.get(token, token) if token.startswith("?") else token for token in conclusion)
                if derived not in known:
                    known.add(derived)
                    facts.append(derived)
                    trace.append({
                        "ruleId": rule_id,
                        "bindings": binding,
                        "derived": {"predicate": derived[0], "args": list(derived[1:])},
                    })
                    changed = True
    return facts, trace


def _course_stddev(subject: dict[str, Any]) -> float:
    counts = [0, 0, 0, 0, 0]
    for section in subject.get("sections", []):
        for question in section.get("questions", []):
            for index, count in enumerate(question.get("counts", [])[:5]):
                counts[index] += max(0, int(count))
    total = sum(counts)
    if total == 0:
        return 0
    mean = sum(count * (5 - index) for index, count in enumerate(counts)) / total
    return math.sqrt(sum(count * ((5 - index) - mean) ** 2 for index, count in enumerate(counts)) / total)


def _classify_topics(comments: list[dict[str, Any]], lang: str) -> list[dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for comment in classify_comments(comments):
        topic_ids = comment["topics"]
        for topic_id in topic_ids:
            entry = result.setdefault(topic_id, {
                "id": topic_id,
                "label": TOPICS[topic_id]["label"][lang == "en"],
                "totalCount": 0,
                "negativeCount": 0,
                "positiveCount": 0,
                "sampleComments": [],
            })
            entry["totalCount"] += 1
            entry["negativeCount"] += int(comment["tone"] == "neg")
            entry["positiveCount"] += int(comment["tone"] == "pos")
            if len(entry["sampleComments"]) < 2:
                entry["sampleComments"].append(comment["text"])
    return sorted(result.values(), key=lambda item: (-item["negativeCount"], -item["totalCount"]))


def _plan_a_star(subject: dict[str, Any], threshold: float, lang: str) -> dict[str, Any] | None:
    sections = {section: float(subject.get("mean", 0)) for section in SECTION_LABELS}
    for item in subject.get("sections", []):
        if item.get("id") in sections:
            sections[item["id"]] = float(item.get("mean", sections[item["id"]]))
    if sum(sections.values()) / len(sections) >= threshold:
        return None

    def mean(state: tuple[float, ...]) -> float:
        return sum(state) / len(state)

    def heuristic(state: tuple[float, ...], used: int) -> float:
        # Fractional-knapsack relaxation: admissible lower bound for remaining hours.
        need = max(0, (threshold - mean(state)) * len(state))
        gains = []
        for index, action in enumerate(INTERVENTIONS):
            if used & (1 << index):
                continue
            target_index = tuple(SECTION_LABELS).index(action[3])
            gain = min(action[4], max(0, 5 - state[target_index]))
            if gain > 0:
                gains.append((action[5] / gain, gain, action[5]))
        estimate = 0.0
        for ratio, gain, cost in sorted(gains):
            taken = min(need, gain)
            estimate += taken * ratio
            need -= taken
            if need <= 1e-9:
                return estimate
        return float("inf") if need > 1e-9 else estimate

    start = tuple(sections[section] for section in SECTION_LABELS)
    queue: list[tuple[float, int, float, tuple[float, ...], int, tuple[int, ...]]] = []
    counter = itertools.count()
    heapq.heappush(queue, (heuristic(start, 0), next(counter), 0.0, start, 0, ()))
    best_cost: dict[tuple[int, tuple[float, ...]], float] = {(0, start): 0.0}
    expanded = 0
    max_frontier = 1
    solution: tuple[float, tuple[float, ...], tuple[int, ...]] | None = None

    while queue:
        _, _, cost, state, used, path = heapq.heappop(queue)
        if cost != best_cost.get((used, state)):
            continue
        if mean(state) >= threshold:
            solution = (cost, state, path)
            break
        expanded += 1
        for index, action in enumerate(INTERVENTIONS):
            bit = 1 << index
            if used & bit:
                continue
            next_state = list(state)
            target_index = tuple(SECTION_LABELS).index(action[3])
            next_state[target_index] = min(5, next_state[target_index] + action[4])
            next_state_tuple = tuple(next_state)
            next_used = used | bit
            next_cost = cost + action[5]
            key = (next_used, next_state_tuple)
            if next_cost >= best_cost.get(key, float("inf")):
                continue
            best_cost[key] = next_cost
            estimate = heuristic(next_state_tuple, next_used)
            if math.isfinite(estimate):
                heapq.heappush(queue, (
                    next_cost + estimate, next(counter), next_cost,
                    next_state_tuple, next_used, path + (index,),
                ))
        max_frontier = max(max_frontier, len(queue))

    if solution is None:
        return {
            "algorithm": "astar", "found": False, "plan": [], "totalCost": 0,
            "finalMean": mean(start), "nodesExpanded": expanded,
            "maxFrontier": max_frontier, "ms": 0,
        }
    cost, final_state, path = solution
    plan = [{
        "id": INTERVENTIONS[index][0],
        "nameAr": INTERVENTIONS[index][1],
        "nameEn": INTERVENTIONS[index][2],
        "targetSection": INTERVENTIONS[index][3],
        "effect": INTERVENTIONS[index][4],
        "costHours": INTERVENTIONS[index][5],
    } for index in path]
    return {
        "algorithm": "astar", "found": True, "plan": plan, "totalCost": cost,
        "finalMean": mean(final_state), "nodesExpanded": expanded,
        "maxFrontier": max_frontier, "ms": 0,
    }


def analyze_subject(payload: dict[str, Any]) -> dict[str, Any]:
    subject = payload["subject"]
    peers = payload.get("peers", [])
    threshold = float(payload.get("threshold", 3.5))
    lang = "en" if payload.get("lang") == "en" else "ar"
    mean = float(subject.get("mean", 0))
    comments = classify_comments(subject.get("comments", []))
    topics = _classify_topics(comments, lang)
    stddev = _course_stddev(subject)
    polarization = min(100, round(stddev / 2 * 100))
    enrolled = subject.get("enrolled")
    participation = subject.get("respondents", 0) / enrolled * 100 if enrolled else None
    history = subject.get("termHistory", [])
    delta = float(history[-1]["mean"]) - float(history[-2]["mean"]) if len(history) > 1 else 0
    peer_values = [float(peer["mean"]) for peer in peers]
    peer_mean = sum(peer_values) / len(peer_values) if peer_values else mean
    peer_stddev = math.sqrt(sum((value - peer_mean) ** 2 for value in peer_values) / len(peer_values)) if peer_values else 0
    z_score = (mean - peer_mean) / peer_stddev if peer_stddev else 0

    facts: list[tuple[str, ...]] = []
    if mean < threshold:
        facts.append(("LowMean", str(subject["id"])))
    elif mean <= threshold + .2:
        facts.append(("NearThreshold", str(subject["id"])))
    if delta <= -.2:
        facts.append(("Declining", str(subject["id"])))
    elif delta >= .15:
        facts.append(("Improving", str(subject["id"])))
    if polarization >= 55:
        facts.append(("Polarized", str(subject["id"])))
    if participation is not None and participation < 30:
        facts.append(("LowParticipation", str(subject["id"])))
    if z_score <= -1:
        facts.append(("BelowPeers", str(subject["id"])))

    sections = subject.get("sections", [])
    weakest = min(sections, key=lambda section: float(section.get("mean", 5)), default=None)
    if weakest:
        for section in sections:
            if section.get("id") in SECTION_LABELS and (
                section.get("id") == weakest.get("id") or float(section.get("mean", 0)) < threshold
            ):
                facts.append(("WeakSection", str(subject["id"]), str(section["id"])))
    for topic in _classify_topics(comments, lang):
        if topic["negativeCount"] >= 2:
            facts.append(("NegativeTopic", str(subject["id"]), topic["id"]))
    derived_facts, trace = forward_chain(facts)
    high_risk = ("HighRisk", str(subject["id"])) in derived_facts or mean < threshold

    risk = 15
    if mean < threshold:
        risk += 35 + round((threshold - mean) * 25)
    risk += 15 if delta <= -.2 else 0
    risk += 15 if polarization >= 55 else 0
    risk += 10 if participation is not None and participation < 30 else 0
    risk += round(sum(comment["tone"] == "neg" for comment in comments) / max(1, len(comments)) * 20)
    risk = min(98, max(5, risk))
    tier = "high" if risk >= 60 else "medium" if risk >= 35 else "low"
    label = {"high": "مرتفع" if lang == "ar" else "High",
             "medium": "متوسط" if lang == "ar" else "Moderate",
             "low": "منخفض" if lang == "ar" else "Low"}[tier]

    weaknesses = []
    for section in sections:
        section_mean = float(section.get("mean", 0))
        if section_mean < threshold:
            name = SECTION_LABELS.get(section.get("id"), (section.get("name", ""), section.get("name", "")))[lang == "en"]
            weaknesses.append(
                f'"{name}" scored {section_mean:.2f}, below {threshold:.2f}.' if lang == "en"
                else f'انخفض محور «{name}» إلى {section_mean:.2f} دون حد {threshold:.2f}.'
            )
    if participation is not None and participation < 30:
        weaknesses.append(
            f"Low sample turnout ({participation:.0f}%)." if lang == "en"
            else f"نسبة المشاركة منخفضة ({participation:.0f}%)."
        )
    if delta <= -.15:
        weaknesses.append(
            f"Term-over-term decline: {delta:+.2f}." if lang == "en"
            else f"تراجع التقييم عن الفصل السابق بمقدار {delta:+.2f}."
        )
    if polarization >= 55:
        weaknesses.append(
            f"Opinions are highly polarized ({polarization}%)." if lang == "en"
            else f"يوجد تباين مرتفع في آراء الطلاب ({polarization}%)."
        )

    recommendations = []
    for section in sorted(sections, key=lambda item: float(item.get("mean", 0))):
        if float(section.get("mean", 5)) >= threshold + .25:
            continue
        section_id = section.get("id")
        if section_id in SECTION_LABELS:
            ar, en = SECTION_LABELS[section_id]
            recommendations.append({
                "title": f"مراجعة وتحسين محور «{ar}»" if lang == "ar" else f"Review and improve {en.lower()}",
                "owner": "وحدة ضمان الجودة" if lang == "ar" else "Quality Assurance Unit",
                "priority": "high" if float(section.get("mean", 5)) < threshold else "medium",
            })
        if len(recommendations) == 2:
            break
    if participation is not None and participation < 30:
        recommendations.append({
            "title": "رفع مشاركة الطلاب في الاستبيان" if lang == "ar" else "Increase student survey participation",
            "owner": "منسق ضمان الجودة" if lang == "ar" else "Quality Assurance Coordinator",
            "priority": "medium",
        })
    if not recommendations:
        recommendations.append({
            "title": "متابعة المؤشرات وتوثيق الممارسات الفعالة" if lang == "ar" else "Monitor indicators and document effective practices",
            "owner": "وحدة ضمان الجودة" if lang == "ar" else "Quality Assurance Unit",
            "priority": "low",
        })

    course_name = subject.get("name", "المقرر")
    weakest_name = SECTION_LABELS.get(weakest.get("id") if weakest else "", ("المحاور العامة", "general dimensions"))[lang == "en"]
    summary = (
        f'"{course_name}" has a mean of {mean:.2f}/5; the main gap is {weakest_name}.'
        if lang == "en" else f'متوسط مقرر «{course_name}» هو {mean:.2f} من 5؛ وأبرز محور يحتاج متابعة هو «{weakest_name}».'
    )
    strengths = []
    if mean >= threshold:
        strengths.append(
            f"Mean is at or above the alert threshold ({threshold:.2f})." if lang == "en"
            else f"المتوسط عند حد التنبيه ({threshold:.2f}) أو أعلى منه."
        )
    if delta > 0:
        strengths.append(
            f"Latest term improved by {delta:.2f}." if lang == "en"
            else f"تحسن التقييم في الفصل الأخير بمقدار {delta:.2f}."
        )
    if not strengths:
        strengths.append("No strong indicator identified." if lang == "en" else "لا توجد نقطة قوة بارزة وفق المؤشرات الحالية.")

    return {
        "riskScore": risk,
        "riskLabel": label,
        "riskTier": tier,
        "executiveSummary": summary,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "rootCauses": [
            (f'{topic["negativeCount"]} negative comment(s) mention "{topic["label"]}".'
             if lang == "en" else f'رُصدت {topic["negativeCount"]} ملاحظة سلبية حول «{topic["label"]}».')
            for topic in topics if topic["negativeCount"] > 0
        ] or [summary],
        "recommendedActions": recommendations,
        "topics": topics,
        "reasoning": trace,
        "plan": _plan_a_star(subject, threshold, lang) if mean < threshold else None,
        "academicBasis": [
            {"chapter": 1, "concept": "PEAS and goal/utility-based agents"},
            {"chapter": 2, "concept": "Predicate facts, rules, and forward chaining"},
            {"chapter": 3, "concept": "State-space search and path cost"},
            {"chapter": 4, "concept": "A* with an admissible heuristic"},
        ],
        "explanation": {
            "agentType": "utility-based, rule-based agent",
            "riskUses": ["mean vs threshold", "term trend", "peer z-score", "response rate", "comment sentiment"],
            "planningObjective": "minimize estimated intervention hours while reaching the target mean",
            "note": "Intervention effects and hours are estimates, not measured outcomes.",
        },
    }


def answer_question(payload: dict[str, Any]) -> dict[str, str]:
    question = str(payload.get("question", "")).strip()
    subjects = payload.get("subjects", [])
    threshold = float(payload.get("threshold", 3.5))
    lang = "en" if payload.get("lang") == "en" else "ar"
    if not subjects:
        return {"answer": "No survey data is available." if lang == "en" else "لا توجد بيانات استبيان متاحة."}

    normalized = normalize(question)
    course = next(
        (subject for subject in subjects if normalize(str(subject.get("name", ""))) in normalized),
        None,
    )
    if course is None:
        words = normalized.split()
        best_score = 0.0
        for subject in subjects:
            target = normalize(str(subject.get("name", "")))
            for start in range(len(words)):
                for size in range(1, min(4, len(words) - start) + 1):
                    score = SequenceMatcher(None, " ".join(words[start:start + size]), target).ratio()
                    if score > best_score:
                        best_score, course = score, subject
        if best_score < .75:
            course = None
    if course:
        report = analyze_subject({
            "subject": course,
            "peers": [item for item in subjects if item.get("college") == course.get("college") and item.get("level") == course.get("level")],
            "threshold": threshold, "lang": lang,
        })
        return {"answer": (
            f'Course: {course["name"]} | Mean: {float(course["mean"]):.2f}/5 | Risk: {report["riskLabel"]}.\n'
            f'{report["executiveSummary"]}\n{report["recommendedActions"][0]["title"]}'
            if lang == "en" else
            f'المقرر: {course["name"]} | المتوسط: {float(course["mean"]):.2f} من 5 | مستوى المخاطرة: {report["riskLabel"]}.\n'
            f'{report["executiveSummary"]}\nالتوصية: {report["recommendedActions"][0]["title"]}'
        )}

    if any(word in normalized for word in ("اضعف", "تنبيه", "منخفض", "weak", "alert", "lowest", "review")):
        low = sorted((item for item in subjects if float(item.get("mean", 0)) < threshold), key=lambda item: float(item.get("mean", 0)))[:5]
        if not low:
            return {"answer": f"All courses meet the {threshold:.2f} threshold." if lang == "en" else f"لا توجد مقررات دون حد التنبيه {threshold:.2f}."}
        lines = [f'{item.get("name", "Course")}: {float(item.get("mean", 0)):.2f}/5' for item in low]
        heading = "Courses below the alert threshold:" if lang == "en" else "المقررات الأقل من حد التنبيه:"
        return {"answer": heading + "\n" + "\n".join(lines)}

    if any(word in normalized for word in ("شكوي", "تعليق", "موضوع", "complaint", "comment", "topic")):
        topics = _classify_topics([comment for item in subjects for comment in item.get("comments", [])], lang)[:4]
        lines = [f'{item["label"]}: {item["negativeCount"]}/{item["totalCount"]}' for item in topics]
        heading = "Comment topics (negative / total mentions):" if lang == "en" else "موضوعات التعليقات (سلبي / إجمالي الإشارات):"
        return {"answer": heading + ("\n" + "\n".join(lines) if lines else ("\nNo recurring topics found." if lang == "en" else "\nلم تُرصد موضوعات متكررة."))}

    if any(word in normalized for word in ("خطه", "توصيه", "تحسين", "plan", "recommend", "improve")):
        lowest = min(subjects, key=lambda item: float(item.get("mean", 0)))
        report = analyze_subject({"subject": lowest, "peers": subjects, "threshold": threshold, "lang": lang})
        return {"answer": (
            f'Priority course: {lowest["name"]} ({float(lowest["mean"]):.2f}/5).\n' + "\n".join(action["title"] for action in report["recommendedActions"])
            if lang == "en" else
            f'المقرر ذو الأولوية: «{lowest["name"]}» ({float(lowest["mean"]):.2f} من 5).\n' + "\n".join(action["title"] for action in report["recommendedActions"])
        )}

    return {
        "answer": (
            "I can answer about course performance, below-threshold courses, comment topics, or improvement plans."
            if lang == "en" else
            "أستطيع الإجابة عن أداء مقرر، والمقررات دون حد التنبيه، وموضوعات التعليقات، وخطط التحسين."
        )
    }
