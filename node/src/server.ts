#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { GenerationError, generateDocument, generateProfile, generateTestCases } from "./index.js";

const handlers = {
  generate_document: generateDocument,
  generate_profile: generateProfile,
  generate_test_cases: generateTestCases,
};
const tools = Object.keys(handlers).map((name) =>
  JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), "utf8")) as Tool
);
const server = new Server({ name: "4Mocks", version: "0.1.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, () => ({ tools }));

server.setRequestHandler(CallToolRequestSchema, ({ params: { name, arguments: args = {} } }) => {
  try {
    const tool = tools.find((entry) => entry.name === name);
    if (!tool) throw new GenerationError("name", "Consulte tools/list.", "UNKNOWN_TOOL");
    for (const [key, value] of Object.entries(args)) {
      if (!Object.hasOwn(tool.inputSchema.properties!, key)) {
        throw new GenerationError(key, "Remova o argumento desconhecido.");
      }
      if (value === null) throw new GenerationError(key, "Omita o argumento em vez de enviar null.");
    }
    for (const key of tool.inputSchema.required ?? []) {
      if (!Object.hasOwn(args, key)) throw new GenerationError(key, "Informe o argumento obrigatório.");
    }
    // O núcleo valida os valores recebidos em tempo de execução.
    const handler = handlers[name as keyof typeof handlers] as (options: unknown) => object;
    const result = handler(args);
    return { structuredContent: { ...result }, content: [{ type: "text", text: JSON.stringify(result) }] };
  } catch (error) {
    if (!(error instanceof GenerationError)) throw error;
    return { isError: true, content: [{ type: "text", text: JSON.stringify(error) }] };
  }
});

await server.connect(new StdioServerTransport());
