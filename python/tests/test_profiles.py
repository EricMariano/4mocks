import json
from pathlib import Path
import unittest

from fourmocks import GenerationError, generate_profile

CAPITALS = json.loads((Path(__file__).parents[1] / "src/fourmocks/catalog.json").read_text("utf-8"))["capitals"]


class ProfileTests(unittest.TestCase):
    def test_all_capitals(self):
        self.assertEqual(len({place["uf"] for place in CAPITALS}), 27)
        for place in CAPITALS:
            by_state = generate_profile(kind="person", uf=place["uf"], seed=42)
            self.assertEqual(by_state, generate_profile(kind="person", city=place["city"], seed=42))
            p = by_state["profile"]
            self.assertEqual(p["city"], place["city"])
            self.assertTrue(p["mobile"].startswith(place["ddd"] + "9"))
        names = [generate_profile(kind="person", seed=i)["profile"]["name"] for i in range(100)]
        self.assertTrue(any(len(n.split()) > 2 and not n.isascii() for n in names))

    def test_maceio(self):
        p = generate_profile(kind="person", city=" maceio ", seed=42)["profile"]
        self.assertEqual((p["uf"], p["city"], p["cpf"]), ("AL", "Maceió", "77249752219"))
        self.assertRegex(p["mobile"], r"^829[0-9]{8}$")
        with self.assertRaises(GenerationError) as error:
            generate_profile(kind="person", city="Maceió", uf="SP")
        self.assertEqual(error.exception.code, "LOCATION_MISMATCH")
