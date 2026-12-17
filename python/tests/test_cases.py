from pathlib import Path
import json
import unittest

from fourmocks import GenerationError, generate_profile, generate_test_cases

VECTORS = json.loads((Path(__file__).parents[2] / "fixtures/casos-de-aceite.json").read_text("utf-8"))


class CaseTests(unittest.TestCase):
    def test_default_suite(self):
        for suite in VECTORS["suites"]:
            field = suite["field"]
            result = generate_test_cases(field=field, uf="AL", seed=42)
            kind = "person" if field == "cpf" else "company"
            self.assertEqual(result["base_profile"], generate_profile(kind=kind, uf="AL", seed=42)["profile"])
            cases = result["cases"]
            keys = ("id", "expected", "reason")
            self.assertEqual([[c[k] for k in keys] for c in cases],
                             [[c[k] for k in keys] for c in suite["cases"]])
            self.assertEqual(result["base_profile"][field], cases[0]["value"])
            raw = cases[0 if field == "cpf" else 2]["value"]
            self.assertEqual(cases[-2]["value"][:-1], raw[:-1])
            self.assertNotEqual(cases[-2]["value"][-1], raw[-1])
            subset = generate_test_cases(field=field, uf="AL", seed=42, include=[cases[-2]["id"], cases[0]["id"]])
            self.assertEqual(subset["cases"], [cases[0], cases[-2]])

    def test_priority(self):
        result = generate_test_cases(field="cnpj", policy={
            "required": False, "input_format": "masked", "cnpj_types": ["numeric"]
        })
        self.assertEqual([c["reason"] for c in result["cases"]], [
            "format_not_allowed", "valid", "type_not_allowed", "type_not_allowed", "optional_empty",
            "wrong_length", "wrong_length", "invalid_character", "invalid_checksum", "repeated_digits",
        ])
        self.assertEqual(result["cases"][4]["expected"], "accept")

    def test_invalid_inputs(self):
        for args in ({"include": []}, {"include": ["cnpj.empty"]}, {"include": ["cpf.unknown"]},
                     {"policy": {"cnpj_types": ["numeric"]}}, {"policy": {"required": 0}},
                     {"policy": {"unknown": 0}}, {"policy": {"reject_repeated_digits": False}}):
            with self.subTest(args=args), self.assertRaises(GenerationError):
                generate_test_cases(field="cpf", **args)
