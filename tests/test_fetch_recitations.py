"""Tests for scripts/fetch_recitations.py (synthetic audio frames only)."""

import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location(
    "fetch_recitations", pathlib.Path(__file__).resolve().parents[1] / "scripts" / "fetch_recitations.py"
)
fr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fr)

# MPEG-1 Layer III, 128 kbps, 44.1 kHz, no padding: 417-byte frames of 1152 samples.
FRAME = b"\xff\xfb\x90\x00" + b"\x00" * 413


class Mp3Duration(unittest.TestCase):
    def test_counts_frames(self):
        self.assertEqual(fr.mp3_duration_ms(FRAME * 100), 100 * 1152 * 1000 // 44100)

    def test_skips_id3_tag(self):
        tag = b"ID3\x03\x00\x00\x00\x00\x00\x0a" + b"\x00" * 10
        self.assertEqual(fr.mp3_duration_ms(tag + FRAME * 10), 10 * 1152 * 1000 // 44100)

    def test_rejects_non_audio(self):
        self.assertIsNone(fr.mp3_duration_ms(b"<html>not found</html>" * 100))
        self.assertIsNone(fr.mp3_duration_ms(b""))

    def test_short_or_broken_files_are_refused(self):
        self.assertIsNone(fr.file_entry(FRAME * 3))  # about 78 ms, under the minimum
        self.assertIsNotNone(fr.file_entry(FRAME * 20))


class Ranges(unittest.TestCase):
    def test_round_trip(self):
        self.assertEqual(fr.parse_ranges("1-3,7,10-11"), [1, 2, 3, 7, 10, 11])
        self.assertEqual(fr.to_ranges([1, 2, 3, 7, 10, 11]), [[1, 3], [7, 7], [10, 11]])

    def test_bounds(self):
        with self.assertRaises(SystemExit):
            fr.parse_ranges("0-5")
        with self.assertRaises(SystemExit):
            fr.parse_ranges("6230-6237")


if __name__ == "__main__":
    unittest.main()
