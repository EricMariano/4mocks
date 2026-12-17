"""Execute com o Python do ambiente isolado onde foi instalado o wheel."""
import asyncio
from importlib.metadata import distribution
from importlib.resources import files
import json
from pathlib import Path
import sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from fourmocks import generate_document, generate_profile, generate_test_cases


async def smoke():
    package = distribution("4mocks")
    assert package.metadata["License-Expression"] == "MIT"
    assert package.metadata["License-File"] == "LICENSE"
    license_text = (Path(__file__).resolve().parents[1] / "LICENSE").read_text("utf-8")
    assert package.read_text("licenses/LICENSE") == license_text
    binary = Path(sys.executable).with_name("4mocks-mcp")
    assert binary.is_file()
    methods = {
        "generate_document": (generate_document, {"type": "cpf", "seed": 42}),
        "generate_profile": (generate_profile, {"kind": "company", "cnpj_type": "alphanumeric", "seed": 42}),
        "generate_test_cases": (generate_test_cases, {"field": "cnpj", "uf": "AL", "seed": 42}),
    }
    for name in (*methods, "catalog", "error"):
        assert files("fourmocks").joinpath(name + ".json").is_file()
    params = StdioServerParameters(command=str(binary), args=[])
    async with asyncio.timeout(30), stdio_client(params) as streams, ClientSession(*streams) as client:
        await client.initialize()
        assert {t.name for t in (await client.list_tools()).tools} == set(methods)
        for name, (function, arguments) in methods.items():
            result = await client.call_tool(name, arguments)
            assert not result.isError, result.content
            assert result.structuredContent == function(**arguments) == json.loads(result.content[0].text)
    assert generate_document(type="cpf", seed=42)["raw"] == "77249752219"
    print("Wheel · biblioteca, executável e três ferramentas MCP verificados")


asyncio.run(smoke())
