import asyncio
from importlib.resources import files
import json
from typing import Any

from mcp.server.lowlevel import Server
from mcp.server.stdio import stdio_server
from mcp.types import CallToolResult, TextContent, Tool

from .cases import generate_test_cases
from .core import GenerationError
from .documents import generate_document
from .profiles import generate_profile

HANDLERS = {
    "generate_document": generate_document,
    "generate_profile": generate_profile,
    "generate_test_cases": generate_test_cases,
}
TOOLS = {
    name: Tool.model_validate_json(files("fourmocks").joinpath(f"{name}.json").read_text("utf-8"))
    for name in HANDLERS
}
server = Server("4Mocks", version="0.1.0")


@server.list_tools()
async def list_tools() -> list[Tool]:
    return list(TOOLS.values())


# A biblioteca valida o domínio para preservar os mesmos erros nas duas distribuições.
@server.call_tool(validate_input=False)
async def call_tool(name: str, arguments: dict[str, Any]) -> dict | CallToolResult:
    try:
        if name not in HANDLERS:
            raise GenerationError("name", "Consulte tools/list.", "UNKNOWN_TOOL")
        schema = TOOLS[name].inputSchema
        for key, value in arguments.items():
            if key not in schema["properties"]:
                raise GenerationError(key, "Remova o argumento desconhecido.")
            if value is None:
                raise GenerationError(key, "Omita o argumento em vez de enviar null.")
        for key in schema["required"]:
            if key not in arguments:
                raise GenerationError(key, "Informe o argumento obrigatório.")
        seed = arguments.get("seed")
        if isinstance(seed, float) and seed.is_integer():
            arguments["seed"] = int(seed)
        return dict(HANDLERS[name](**arguments))
    except GenerationError as error:
        text = json.dumps(error.as_dict(), ensure_ascii=False)
        return CallToolResult(isError=True, content=[TextContent(type="text", text=text)])


async def run() -> None:
    async with stdio_server() as (reader, writer):
        await server.run(reader, writer, server.create_initialization_options())


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
