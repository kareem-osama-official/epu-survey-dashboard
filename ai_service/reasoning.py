"""Predicate facts, definite clauses, unification, and forward chaining."""

from typing import Any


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
