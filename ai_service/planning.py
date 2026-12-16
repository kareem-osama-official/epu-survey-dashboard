"""Intervention catalog and A* improvement planning."""

import heapq
import itertools
import math
from typing import Any

from .text_analysis import SECTION_LABELS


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
