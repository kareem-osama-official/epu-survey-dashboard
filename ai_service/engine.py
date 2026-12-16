"""Explainable course analysis and local question answering."""

import math
from difflib import SequenceMatcher
from typing import Any

from .planning import _plan_a_star
from .reasoning import forward_chain
from .text_analysis import (
    SECTION_LABELS,
    _classify_topics,
    classify_comment,
    classify_comments,
    normalize,
)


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
