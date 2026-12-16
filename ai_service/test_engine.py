import unittest

from ai_service.engine import analyze_subject, answer_question, classify_comment, forward_chain


class EngineTests(unittest.TestCase):
    def test_sentiment_and_topics_are_deterministic(self):
        result = classify_comment("الكتاب قديم ومحتاج تحديث")
        self.assertEqual(result["tone"], "neg")
        self.assertIn("book", result["topics"])

    def test_forward_chaining_records_rule_proof(self):
        facts, trace = forward_chain([
            ("LowMean", "c1"),
            ("Declining", "c1"),
            ("WeakSection", "c1", "teach"),
        ])
        self.assertIn(("HighRisk", "c1"), facts)
        self.assertEqual(trace[0]["ruleId"], "R1")
        self.assertIn(("Recommend", "c1", "teach"), facts)
        self.assertEqual(next(item for item in trace if item["ruleId"] == "R6")["ruleId"], "R6")

    def test_a_star_plan_reaches_threshold_and_explains_book_basis(self):
        subject = {
            "id": "c1", "name": "Test", "mean": 3.0, "respondents": 10, "enrolled": 40,
            "sections": [{"id": key, "mean": 3.0, "questions": []}
                         for key in ("course", "book", "teach", "lab", "exam")],
            "comments": [{"text": "الشرح صعب"}],
            "termHistory": [{"mean": 3.4}, {"mean": 3.0}],
        }
        report = analyze_subject({"subject": subject, "peers": [subject], "threshold": 3.5, "lang": "ar"})
        self.assertTrue(report["plan"]["found"])
        self.assertGreaterEqual(report["plan"]["finalMean"], 3.5)
        self.assertEqual([item["chapter"] for item in report["academicBasis"]], [1, 2, 3, 4])
        self.assertEqual(report["reasoning"][0]["ruleId"], "R1")

    def test_question_matching_supports_small_course_name_typos(self):
        answer = answer_question({
            "question": "How is Artificail Inteligence doing?",
            "subjects": [{
                "id": "ai", "name": "Artificial Intelligence", "mean": 4.1,
                "respondents": 10, "enrolled": 20, "sections": [],
                "comments": [], "termHistory": [],
            }],
            "threshold": 3.5,
            "lang": "en",
        })
        self.assertIn("Artificial Intelligence", answer["answer"])


if __name__ == "__main__":
    unittest.main()
