"""Executa as mesmas suítes MCP contra duas versões do formulário local."""
import asyncio
from http.client import HTTPConnection, HTTPException
import json
from pathlib import Path
import sys
from threading import Thread

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

from form import ROUTES, create_server

ROOT = Path(__file__).resolve().parents[1]
SERVERS = {
    "python": StdioServerParameters(command=sys.executable, args=["-m", "fourmocks.server"]),
    "node": StdioServerParameters(command="node", args=[str(ROOT / "node/dist/server.js")]),
}


def submit(port, mode, profile):
    client = HTTPConnection("127.0.0.1", port, timeout=3)
    try:
        client.request("POST", "/" + mode, json.dumps(profile), {"Content-Type": "application/json"})
        response = client.getresponse()
        if response.status == 200:
            return json.loads(response.read())
    except (OSError, HTTPException, ValueError):
        pass
    finally:
        client.close()
    return {"observed": "inconclusive", "submitted": None}


async def exercise(server, port):
    rows = []
    async with stdio_client(SERVERS[server]) as streams, ClientSession(*streams) as client:
        await client.initialize()
        for route, kind in ROUTES.items():
            connection = HTTPConnection("127.0.0.1", port, timeout=3)
            try:
                connection.request("GET", route + "?seed=42&mask=true")
                response = connection.getresponse()
                sample = json.loads(response.read())
            finally:
                connection.close()
            tool = await client.call_tool("generate_profile", {"kind": kind, "seed": 42, "mask": True})
            if response.status != 200 or sample != tool.structuredContent:
                raise RuntimeError(f"Resposta divergente em {route} e {server}.")
        for field in ("cpf", "cnpj"):
            args = {"field": field, "uf": "AL", "seed": 42}
            response = await client.call_tool("generate_test_cases", args)
            if response.isError:
                raise RuntimeError(response.content)
            suite = response.structuredContent
            for mode in ("control", "fault"):
                for case in suite["cases"]:
                    profile = {**suite["base_profile"], field: case["value"]}
                    result = submit(port, mode, profile)
                    rows.append({
                        "mode": mode, "field": field, "seed": suite["seed"],
                        "generator_version": suite["generator_version"], "policy": suite["policy"],
                        **case, **result,
                    })
    return rows


async def run():
    with create_server(0) as http:
        thread = Thread(target=http.serve_forever, daemon=True)
        thread.start()
        try:
            results = {name: await exercise(name, http.server_port) for name in SERVERS}
        finally:
            http.shutdown()
            thread.join()
    report = ROOT / "build/demo.json"
    report.parent.mkdir(exist_ok=True)
    report.write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", "utf-8")
    if results["python"] != results["node"]:
        raise RuntimeError("Os servidores divergiram.")
    for name, rows in results.items():
        problems = [r for r in rows if r["expected"] != r["observed"]]
        if len(rows) != 36 or any(r["value"] != r["submitted"] for r in rows):
            raise RuntimeError("Casos incompletos ou valores alterados.")
        if [(r["mode"], r["id"], r["submitted"], r["expected"], r["observed"]) for r in problems] != [
            ("fault", "cpf.bad_checksum", "77249752210", "reject", "accept")
        ]:
            raise RuntimeError(f"Resultado inesperado em {name}. Consulte {report}.")
        print(f"{name} · controle 18/18 · falha detectada em cpf.bad_checksum · 77249752210")
    print(report)


if __name__ == "__main__":
    asyncio.run(run())
