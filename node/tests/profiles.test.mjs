import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateProfile } from "../dist/index.js";

test("27 capitais e DDD", () => {
  const { capitals } = JSON.parse(readFileSync(new URL("../dist/catalog.json", import.meta.url)));
  assert.equal(new Set(capitals.map((c) => c.uf)).size, 27);
  for (const { uf, city, ddd } of capitals) {
    const result = generateProfile({ kind: "company", uf, seed: 42 });
    assert.deepEqual(result, generateProfile({ kind: "company", city, seed: 42 }));
    assert.equal(result.profile.city, city);
    assert.equal(result.profile.phone.slice(0, 2), ddd);
    assert.equal(result.profile.cnpj, "30782871888524");
  }
});

test("Maceió e combinação incompatível", () => {
  const { profile } = generateProfile({ kind: "person", city: "maceio", seed: 42 });
  assert.equal(profile.uf, "AL");
  assert.equal(profile.city, "Maceió");
  assert.match(profile.mobile, /^829[0-9]{8}$/);
  assert.throws(() => generateProfile({kind:"person", uf:"SP", city:"Maceió"}), {code:"LOCATION_MISMATCH"});
});
