import asyncio
from contextlib import AsyncExitStack
import json
from pathlib import Path
import subprocess
import sys
import unittest

from jsonschema import Draft202012Validator
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
import fourmocks

ROOT = Path(__file__).resolve().parents[2]
CONTRACTS = {
    path.stem: json.loads(path.read_text("utf-8"))
    for path in (ROOT / "python/src/fourmocks").glob("generate_*.json")
}
SEEDS = [*range(100), 4294967295]
GOLDEN = json.loads((ROOT / "fixtures/documents-v1.json").read_text("utf-8"))
SUITES = json.loads((ROOT / "fixtures/suites-v1.json").read_text("utf-8"))
ERROR = Draft202012Validator(json.loads((ROOT / "python/src/fourmocks/error.json").read_text("utf-8")))
OPTIONS = {
    "generate_test_cases": [
        {"field": "cpf", "uf": "AL"}, {"field": "cnpj", "uf": "AL"},
        {"field": "cpf", "include": ["cpf.bad_checksum", "cpf.raw"], "policy": {"input_format": "masked"}},
        {"field": "cnpj", "policy": {"required": False, "input_format": "raw", "cnpj_types": ["numeric"]}},
    ],
    "generate_profile": [
        {"kind": "person", "uf": "AL", "mask": True, "date_format": "br"},
        {"kind": "company", "mask": True, "date_format": "br", "cnpj_type": "alphanumeric"},
        {"kind": "address", "mask": True}, {"kind": "vehicle"}, {"kind": "vehicle", "mask": True},
        {"kind": "card", "mask": True}, {"kind": "utils"},
        {"kind": "person", "city": "maceio"}, {"kind": "company"},
        {"kind": "company", "uf": "al", "cnpj_type": "alphanumeric"},
    ],
    "generate_document": [{"type": kind} for kind in GOLDEN["42"]],
}
INVALID = [
    ("generate_profile", {"kind": "card", "city": "Maceió"}, "INVALID_ARGUMENT"),
    ("generate_profile", {"kind": "vehicle", "cnpj_type": "numeric"}, "INVALID_ARGUMENT"),
    ("generate_profile", {"kind": "company", "mask": 1}, "INVALID_ARGUMENT"),
    ("generate_profile", {"kind": "person", "date_format": "en"}, "INVALID_ARGUMENT"),
    ("generate_test_cases", {"field": "cpf", "include": ["cpf.invalid"]}, "UNKNOWN_CASE"),
    ("generate_test_cases", {"field": "cnpj", "include": ["cpf.empty"]}, "UNKNOWN_CASE"),
    ("generate_test_cases", {"field": "cnpj", "include": []}, "INVALID_ARGUMENT"),
    ("generate_test_cases", {"field": "cnpj", "include": ["cnpj.empty"] * 2}, "INVALID_ARGUMENT"),
    ("generate_test_cases", {"field": "cpf", "policy": {"cnpj_types": ["numeric"]}}, "INVALID_ARGUMENT"),
    *(("generate_test_cases", {"field": "cnpj", "policy": policy}, "INVALID_ARGUMENT")
      for policy in ({"required": 1}, {"cnpj_types": []}, {"cnpj_types": ["bad"]}, {"other": True},
                     {"input_format": "any"}, {"reject_repeated_digits": False}, [])),
    ("generate_profile", {"kind": "person", "uf": "SP", "city": "Maceió"}, "LOCATION_MISMATCH"),
    ("generate_profile", {"kind": "company", "city": "Arapiraca"}, "UNSUPPORTED_CITY"),
    ("generate_profile", {"kind": "company", "uf": "ZZ"}, "UNSUPPORTED_UF"),
    ("generate_profile", {"kind": "person", "cnpj_type": "numeric"}, "INVALID_ARGUMENT"),
    ("unknown", {}, "UNKNOWN_TOOL"),
    ("generate_document", {}, "INVALID_ARGUMENT"),
    ("generate_document", {"type": "cnpj"}, "INVALID_ARGUMENT"),
    ("generate_document", {"type": "cpf", "other": 0}, "INVALID_ARGUMENT"),
    *(("generate_document", {"type": "cpf", "seed": seed}, "INVALID_ARGUMENT")
      for seed in (-1, 4294967296, 0.5, True, "42", None)),
]


def check_digits(raw):
    # Pesos explícitos e fórmula alternativa, independentes das funções da biblioteca.
    weights = ([10,9,8,7,6,5,4,3,2], [11,10,9,8,7,6,5,4,3,2]) if len(raw) == 11 else (
        [5,4,3,2,9,8,7,6,5,4,3,2], [6,5,4,3,2,9,8,7,6,5,4,3,2],
    )
    for row, digit in zip(weights, raw[-2:]):
        total = sum((ord(char) - 48) * w for char, w in zip(raw, row))
        if int(digit) != (total * 10 % 11) % 10:
            return False
    return len(set(raw)) > 1


class ProtocolTest(unittest.TestCase):
    def test_invalid_method_is_a_protocol_error(self):
        messages = [
            {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
                "protocolVersion": "2025-11-25", "capabilities": {},
                "clientInfo": {"name": "4mocks-protocol", "version": "1"},
            }},
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": 2, "method": "missing/method", "params": {}},
        ]
        for command in ([sys.executable, "-m", "fourmocks.server"], ["node", str(ROOT / "node/dist/server.js")]):
            result = subprocess.run(command, text=True, capture_output=True, timeout=15, check=True,
                                    input="".join(json.dumps(m) + "\n" for m in messages))
            responses = [json.loads(line) for line in result.stdout.splitlines()]
            error = next(r for r in responses if r["id"] == 2)
            self.assertNotIn("result", error)
            # Os SDKs classificam um método desconhecido em etapas diferentes.
            self.assertIn(error["error"]["code"], (-32601, -32602))


class StdioParityTest(unittest.IsolatedAsyncioTestCase):
    async def test_interfaces(self):
        requests = [(name, {**args, "seed": seed}) for name, variants in OPTIONS.items()
                    for args in variants for seed in SEEDS]
        node = subprocess.run(
            ["node", str(ROOT / "tests/parity/library.mjs")], input=json.dumps(requests),
            capture_output=True, text=True, check=True,
        )
        expected = [getattr(fourmocks, name)(**args) for name, args in requests]
        self.assertEqual(json.loads(node.stdout), expected)
        for (name, args), data in zip(requests, expected):
            self.assertEqual(data["seed"], args["seed"])
            if name == "generate_test_cases" and "uf" in args and str(args["seed"]) in SUITES:
                self.assertEqual(data, SUITES[str(args["seed"])][args["field"]])
            if name == "generate_document":
                self.assertTrue(check_digits(data["raw"]))
                self.assertEqual(data["masked"].translate(str.maketrans("", "", "./-")), data["raw"])
                if str(args["seed"]) in GOLDEN:
                    self.assertEqual(data["raw"], GOLDEN[str(args["seed"])][args["type"]])
        validators = {}
        for name, tool in CONTRACTS.items():
            for key in ("inputSchema", "outputSchema"):
                Draft202012Validator.check_schema(tool[key])
            validators[name] = Draft202012Validator(tool["outputSchema"])

        async with asyncio.timeout(180), AsyncExitStack() as stack:
            sessions = []
            for command, args in [(sys.executable, ["-m", "fourmocks.server"]),
                                  ("node", [str(ROOT / "node/dist/server.js")])]:
                streams = await stack.enter_async_context(stdio_client(StdioServerParameters(command=command, args=args)))
                session = await stack.enter_async_context(ClientSession(*streams))
                info = await session.initialize()
                self.assertEqual(info.serverInfo.name, "4Mocks")
                listed = await session.list_tools()
                self.assertCountEqual([t.name for t in listed.tools], CONTRACTS)
                for tool in listed.tools:
                    self.assertEqual(tool.model_dump(exclude_none=True, by_alias=True), CONTRACTS[tool.name])
                sessions.append(session)

            for (name, args), target in zip(requests, expected):
                for response in await asyncio.gather(*(s.call_tool(name, args) for s in sessions)):
                    self.assertFalse(response.isError, response.content)
                    validators[name].validate(response.structuredContent)
                    self.assertEqual(response.structuredContent, target, args)
                    self.assertEqual(json.loads(response.content[0].text), target)
            for session in sessions:
                for name, variants in OPTIONS.items():
                    first = await session.call_tool(name, variants[0])
                    replay = await session.call_tool(name, {**variants[0], "seed": first.structuredContent["seed"]})
                    self.assertEqual(first.structuredContent, replay.structuredContent)
                decimal = await session.call_tool("generate_document", {"type": "cpf", "seed": 42.0})
                self.assertEqual(decimal.structuredContent["raw"], GOLDEN["42"]["cpf"])
            for name, args, code in INVALID:
                errors = []
                for session in sessions:
                    response = await session.call_tool(name, args)
                    self.assertTrue(response.isError, args)
                    self.assertIsNone(response.structuredContent)
                    error = json.loads(response.content[0].text)
                    self.assertEqual(error["code"], code)
                    ERROR.validate(error)
                    errors.append(error)
                self.assertEqual(*errors)
