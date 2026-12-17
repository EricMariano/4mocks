// Copie este arquivo e a LICENSE da raiz ao lado de node_modules na instalação do tarball.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { generateDocument, generateProfile, generateTestCases } from "4mocks";

const manifest = JSON.parse(readFileSync("node_modules/4mocks/package.json", "utf8"));
assert.equal(manifest.license, "MIT");
assert.equal(readFileSync("node_modules/4mocks/LICENSE", "utf8"), readFileSync("LICENSE", "utf8"));

const methods = {
  generate_document: [generateDocument, { type: "cpf", seed: 42 }],
  generate_profile: [generateProfile, { kind: "company", cnpj_type: "alphanumeric", seed: 42 }],
  generate_test_cases: [generateTestCases, { field: "cnpj", uf: "AL", seed: 42 }],
};
for (const file of ["index.js", "index.d.ts", "server.js", "catalog.json", "error.json",
                    ...Object.keys(methods).map((name) => name + ".json")]) {
  assert.ok(existsSync("node_modules/4mocks/dist/" + file), file);
}
const client = new Client({ name: "4mocks-smoke", version: "0.1.0" });
try {
  await client.connect(new StdioClientTransport({ command: resolve("node_modules/.bin/4mocks-mcp") }));
  const listed = await client.listTools();
  assert.deepEqual(listed.tools.map((tool) => tool.name).sort(), Object.keys(methods).sort());
  for (const [name, [generate, args]] of Object.entries(methods)) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.deepEqual(result.structuredContent, generate(args));
    assert.deepEqual(JSON.parse(result.content[0].text), generate(args));
  }
  assert.equal(generateDocument({ type: "cpf", seed: 42 }).raw, "77249752219");
  console.log("npm · biblioteca, executável e três ferramentas MCP verificados");
} finally {
  await client.close();
}
