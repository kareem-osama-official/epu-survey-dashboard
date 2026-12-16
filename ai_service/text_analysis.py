"""Local Arabic/English sentiment and topic rules."""

from typing import Any
import re
import unicodedata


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
