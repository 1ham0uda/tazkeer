"""Unit tests for scripts/match_hisn_references.py helpers.

Uses only synthetic, non-religious Arabic strings, as AGENTS.md §3 requires.
Run: python3 -I -m unittest discover -s tests -v
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import match_hisn_references as m  # noqa: E402

SYNTH_A = "مِثَالٌ تَجْرِيبِيٌّ لِلاخْتِبَارِ"       # "a test example" with marks
SYNTH_A_PLAIN = "مثال تجريبي للاختبار"


class ComparisonFormTest(unittest.TestCase):
    def test_marks_removed_and_letters_only(self):
        self.assertEqual(m.comparison_form(SYNTH_A), m.comparison_form(SYNTH_A_PLAIN))
        self.assertNotIn(" ", m.comparison_form(SYNTH_A))

    def test_letter_variants_unified(self):
        self.assertEqual(m.comparison_form("أإآٱا"), "ااااا")
        self.assertEqual(m.comparison_form("مدرسة مستشفى"), "مدرسهمستشفي")
        self.assertEqual(m.comparison_form("مؤتمر قائم"), "موتمرقايم")

    def test_punctuation_and_latin_dropped(self):
        self.assertEqual(m.comparison_form("كتاب، (TEST_TEXT_DO_NOT_SHIP) 123 قلم!"), "كتابقلم")

    def test_input_is_not_mutated(self):
        original = SYNTH_A
        m.comparison_form(original)
        self.assertEqual(original, SYNTH_A)


class ShingleAndClassTest(unittest.TestCase):
    def test_shingles(self):
        self.assertEqual(m.shingles("ابجده"), {"ابجد", "بجده"})
        self.assertEqual(m.shingles("اب"), {"اب"})
        self.assertEqual(m.shingles(""), set())

    def test_classify_thresholds(self):
        self.assertEqual(m.classify(0.95), "strong")
        self.assertEqual(m.classify(0.75), "partial")
        self.assertEqual(m.classify(0.55), "weak")
        self.assertIsNone(m.classify(0.49))

    def test_consecutive_runs(self):
        runs = m.consecutive_runs([(2, 5), (2, 3), (2, 4), (3, 1), (2, 9)])
        self.assertEqual(runs, [[(2, 3), (2, 4), (2, 5)], [(2, 9)], [(3, 1)]])


class MatchQuranSyntheticTest(unittest.TestCase):
    """match_quran on a synthetic 'corpus' keyed like (unit, line)."""

    def setUp(self):
        lines = {
            (1, 1): "الطقس اليوم مشمس وجميل جدا",
            (1, 2): "ذهبنا الى الحديقه العامه صباحا",
            (1, 3): "ثم عدنا الى البيت مساء متعبين",
            (2, 1): "القطار يصل الى المحطه بعد الظهر",
        }
        self.sh = {k: m.shingles(m.comparison_form(v)) for k, v in lines.items()}

    def test_full_run_found(self):
        seg = m.comparison_form("ذهبنا الى الحديقه العامه صباحا ثم عدنا الى البيت مساء متعبين")
        best = m.match_quran(seg, self.sh)[0]
        self.assertEqual(best[0], "1:2-3")
        self.assertGreaterEqual(best[1], 0.9)

    def test_partial_quote_found(self):
        seg = m.comparison_form("يصل الى المحطه بعد الظهر")
        self.assertEqual(m.match_quran(seg, self.sh)[0][0], "2:1")

    def test_unrelated_text_not_matched(self):
        seg = m.comparison_form("برنامج حاسوبي لحساب الاعداد الكبيره")
        self.assertEqual(m.match_quran(seg, self.sh), [])


if __name__ == "__main__":
    unittest.main()
