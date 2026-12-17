import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateTestCases, generateProfile } from "../dist/index.js";

const vectors = JSON.parse(readFileSync(new URL("../../fixtures/casos-de-aceite.json", import.meta.url)));
for (const { field, cases: fixed } of vectors.suites) {
  test(field + " mantém IDs, ordem, valores e motivos", () => {
    const options = { field, uf: "AL", seed: 42 };
    const { base_profile, cases } = generateTestCases(options);
    const kind = field === "cpf" ? "person" : "company";
    assert.deepEqual(base_profile, generateProfile({ kind, uf: "AL", seed: 42 }).profile);
    const outcome = ({ id, expected, reason }) => [id, expected, reason];
    assert.deepEqual(cases.map(outcome), fixed.map(outcome));
    assert.equal(base_profile[field], cases[0].value);
    const raw = cases[field === "cpf" ? 0 : 2].value;
    assert.equal(cases.at(-2).value.slice(0, -1), raw.slice(0, -1));
    assert.notEqual(cases.at(-2).value.at(-1), raw.at(-1));
    const include = [cases.at(-2).id, cases[0].id];
    assert.deepEqual(generateTestCases({ ...options, include }).cases, [cases[0], cases.at(-2)]);
  });
}

test("política de campo opcional, formato e CNPJ restrito", () => {
  const policy = { required: false, input_format: "raw", cnpj_types: ["alphanumeric"] };
  const { cases } = generateTestCases({ field: "cnpj", policy });
  assert.deepEqual(cases.map((c) => c.reason), [
    "type_not_allowed", "type_not_allowed", "valid", "format_not_allowed", "optional_empty",
    "wrong_length", "wrong_length", "invalid_character", "invalid_checksum", "repeated_digits",
  ]);
  assert.equal(cases[4].expected, "accept");
  assert.throws(() => generateTestCases({ field: "cpf", policy }));
  assert.throws(() => generateTestCases({ field: "cpf", include: ["cnpj.empty"] }), {code: "UNKNOWN_CASE"});
});
