import json
from pathlib import Path
import unittest

from fourmocks.rules import validate_document

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"


class DocumentTests(unittest.TestCase):
    def test_acceptance_vectors(self):
        for suite in json.loads((FIXTURES / "casos-de-aceite.json").read_text("utf-8"))["suites"]:
            for case in suite["cases"]:
                with self.subTest(case=case["id"]):
                    result = validate_document(suite["field"], case["value"])
                    self.assertEqual(result, {k: case[k] for k in ("expected", "reason")})

    def test_strict_input(self):
        for field, value, reason in json.loads((FIXTURES / "invalid-documents.json").read_text("utf-8")):
            with self.subTest(value=value):
                self.assertEqual(validate_document(field, value), {"expected": "reject", "reason": reason})
