import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateDocument } from "../dist/rules.js";

const fixture = (name) => JSON.parse(readFileSync(new URL(`../../fixtures/${name}.json`, import.meta.url)));

test("18 vetores de aceite", () => {
  for (const { field, cases } of fixture("casos-de-aceite").suites) {
    for (const { id, value, expected, reason } of cases) {
      assert.deepEqual(validateDocument(field, value), { expected, reason }, id);
    }
  }
});

test("máscara, caracteres e verificadores", () => {
  for (const [field, value, reason] of fixture("invalid-documents")) {
    assert.deepEqual(validateDocument(field, value), { expected: "reject", reason }, value);
  }
});
