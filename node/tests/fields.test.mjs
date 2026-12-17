import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateProfile } from "../dist/index.js";

const fields = JSON.parse(readFileSync(new URL("../../fixtures/profile-fields.json", import.meta.url)));
for (const [kind, keys] of Object.entries(fields)) {
  test("campos e máscaras de " + kind, () => {
    const raw = generateProfile({kind, seed:42}).profile;
    const masked = generateProfile({kind, seed:42, mask:true}).profile;
    assert.deepEqual(Object.keys(raw).sort(), [...keys].sort());
    for (const key of keys) {
      assert.ok(typeof raw[key] === "string" && raw[key].length > 0);
      if (raw[key] !== masked[key]) assert.equal(masked[key].replace(/[() ./-]/g, ""), raw[key]);
    }
  });
}

test("veículo, UUID e Base64", () => {
  for (let seed=0; seed<100; seed++) {
    const vehicle = generateProfile({ kind: "vehicle", seed }).profile;
    assert.match(vehicle.plate, /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/);
    const sum = [3,2,9,8,7,6,5,4,3,2].reduce((n,w,i) => n + w * Number(vehicle.renavam[i]), 0);
    assert.equal(Number(vehicle.renavam.at(-1)), (sum * 10 % 11) % 10);
    const utils = generateProfile({ kind: "utils", seed }).profile;
    assert.equal(Buffer.from(utils.base64, "base64").toString("utf8"), utils.plain_text);
    assert.equal(utils.uuid_v1[14], "1");
    assert.equal(utils.uuid_v4[14], "4");
  }
});
