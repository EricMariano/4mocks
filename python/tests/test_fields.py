import base64
import datetime
import json
from pathlib import Path
import re
import unittest
from uuid import UUID

from fourmocks import generate_profile

FIELDS = json.loads((Path(__file__).parents[2] / "fixtures/profile-fields.json").read_text("utf-8"))


class FieldTests(unittest.TestCase):
    def test_fields_and_masks(self):
        for kind, fields in FIELDS.items():
            with self.subTest(kind=kind):
                raw = generate_profile(kind=kind, seed=42)["profile"]
                self.assertEqual(set(fields), set(raw))
                self.assertTrue(all(isinstance(v, str) and v for v in raw.values()))
                masked = generate_profile(kind=kind, seed=42, mask=True)["profile"]
                for key in fields:
                    if raw[key] != masked[key]:
                        self.assertEqual(re.sub(r"[() ./-]", "", masked[key]), raw[key], key)

    def test_shared_address_and_dates(self):
        address = generate_profile(kind="address", city="Maceió", seed=42)["profile"]
        self.assertRegex(address["postal_code"], r"^570[0-9]{5}$")
        for kind, key in (("person", "birth_date"), ("company", "opening_date")):
            data = generate_profile(kind=kind, uf="AL", seed=42)["profile"]
            self.assertEqual({k: data[k] for k in address}, address)
            br = generate_profile(kind=kind, uf="AL", seed=42, date_format="br")["profile"]
            self.assertEqual(br[key], datetime.date.fromisoformat(data[key]).strftime("%d/%m/%Y"))

    def test_utilities_and_sandbox(self):
        for seed in range(100):
            data = generate_profile(kind="utils", seed=seed)["profile"]
            self.assertEqual(base64.b64decode(data["base64"]).decode(), data["plain_text"])
            self.assertEqual(UUID(data["uuid_v1"]).version, 1)
            self.assertEqual(UUID(data["uuid_v4"]).version, 4)
            card = generate_profile(kind="card", seed=seed)["profile"]
            self.assertIn(card["number"], ("4242424242424242", "5555555555554444"))
