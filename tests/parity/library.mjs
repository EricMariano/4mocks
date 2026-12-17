import { readFileSync } from "node:fs";
import * as api from "../../node/dist/index.js";

const methods = {
  generate_document: api.generateDocument,
  generate_profile: api.generateProfile,
  generate_test_cases: api.generateTestCases,
};
const requests = JSON.parse(readFileSync(0, "utf8"));
console.log(JSON.stringify(requests.map(([name, args]) => methods[name](args))));
