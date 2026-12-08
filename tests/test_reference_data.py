"""Structural and numeric checks for committed reference data.

Run: python3 -I -m unittest discover -s tests -v
Standard library only. No religious text is read or stored by these tests.
"""

import datetime
import json
import math
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULTS = ROOT / "data/regional-profiles/prayer-method-defaults.v0.json"
QIBLA = ROOT / "data/test-vectors/qibla-v1.json"
HIJRI = ROOT / "data/test-vectors/ummalqura-month-starts-1343-1500.json"

ADHAN_METHODS = {
    "MuslimWorldLeague", "Egyptian", "Karachi", "UmmAlQura", "Dubai",
    "MoonsightingCommittee", "NorthAmerica", "Kuwait", "Qatar", "Singapore",
    "Tehran", "Turkey",
}


def spherical_qibla(lat: float, lon: float, k_lat: float, k_lon: float) -> float:
    """Great-circle initial bearing, same formula as adhan-js Qibla()."""
    r = math.radians
    t1 = math.sin(r(k_lon) - r(lon))
    t2 = math.cos(r(lat)) * math.tan(r(k_lat))
    t3 = math.sin(r(lat)) * math.cos(r(k_lon) - r(lon))
    return math.degrees(math.atan2(t1, t2 - t3)) % 360


def angle_diff(a: float, b: float) -> float:
    return (a - b + 180) % 360 - 180


class PrayerDefaultsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DEFAULTS.read_text(encoding="utf-8"))
        cls.entries = cls.data["entries"]

    def test_coverage_is_owner_approved_list(self):
        codes = [e["iso2"] for e in self.entries]
        self.assertEqual(len(codes), 250)
        self.assertEqual(len(set(codes)), 250)
        self.assertIn("XK", codes)
        self.assertNotIn("CS", codes)
        self.assertNotIn("AN", codes)

    def test_methods_exist_in_library(self):
        for e in self.entries:
            self.assertIn(e["default_method"], ADHAN_METHODS, e["iso2"])

    def test_everything_is_labelled_estimate(self):
        for e in self.entries:
            self.assertEqual(e["validation_status"], "calculated_estimate", e["iso2"])
            self.assertIn(e["method_basis"], {
                "library_doc_region", "library_preset_named_authority", "global_fallback"})


class QiblaVectorsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(QIBLA.read_text(encoding="utf-8"))

    def test_formula_reproduces_adhan(self):
        k = self.data["kaaba"]
        tol = self.data["tolerance_deg"]["vs_adhan_bearing"]
        for v in self.data["vectors"]:
            got = spherical_qibla(v["lat"], v["lon"], k["lat"], k["lon"])
            self.assertLessEqual(abs(angle_diff(got, v["adhan_bearing"])), tol, v["city"])

    def test_spherical_close_to_ellipsoid(self):
        tol = self.data["tolerance_deg"]["vs_wgs84_bearing"]
        for v in self.data["vectors"]:
            self.assertLessEqual(abs(angle_diff(v["adhan_bearing"], v["wgs84_bearing"])), tol, v["city"])


class HijriVectorsTest(unittest.TestCase):
    def test_month_sequence(self):
        vecs = json.loads(HIJRI.read_text(encoding="utf-8"))["vectors"]
        self.assertEqual(len(vecs), 1896)
        self.assertEqual((vecs[0]["hijri_year"], vecs[0]["hijri_month"]), (1343, 1))
        self.assertEqual(vecs[0]["gregorian_start"], "1924-08-01")
        for prev, cur in zip(vecs, vecs[1:]):
            expected = (prev["hijri_year"] + (prev["hijri_month"] == 12), prev["hijri_month"] % 12 + 1)
            self.assertEqual((cur["hijri_year"], cur["hijri_month"]), expected)
            length = (datetime.date.fromisoformat(cur["gregorian_start"])
                      - datetime.date.fromisoformat(prev["gregorian_start"])).days
            key = (prev["hijri_year"], prev["hijri_month"])
            if key in HISTORICAL_IRREGULAR_MONTHS:
                self.assertEqual(length, HISTORICAL_IRREGULAR_MONTHS[key], key)
            else:
                self.assertIn(length, (29, 30), cur)


# Months of 28/31 days present in the upstream table for 1343–1364 AH
# (1925–1945). Kept as published; none occurs from 1365 AH onwards.
HISTORICAL_IRREGULAR_MONTHS = {
    (1343, 9): 28, (1345, 5): 31, (1345, 8): 28, (1348, 11): 31,
    (1348, 12): 28, (1349, 10): 28, (1349, 11): 31, (1364, 8): 28,
}


if __name__ == "__main__":
    unittest.main()
