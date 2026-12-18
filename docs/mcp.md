# Conectar um agente ao 4Mocks

[← 4Mocks](../README.md)

Escolha Node.js 22+ ou Python 3.11+. Os dois servidores oferecem as mesmas três ferramentas via `stdio`. O cliente inicia o servidor ao conectar. A demonstração HTTP pode ficar desligada.

## Configurar o cliente

Na [página de instalação](https://ericmariano.github.io/4mocks/#instalar), escolha o ambiente e selecione **Cliente MCP (JSON)** ou **Codex CLI nesta sessão**. O primeiro uso baixa o pacote e as dependências. Para uso offline, [instale o pacote](bibliotecas.md#uso-offline) e configure o caminho do executável no cliente.

Em clientes que aceitam `mcpServers`, inclua a entrada `fourmocks` junto aos servidores que já usa.

```json
{
  "mcpServers": {
    "fourmocks": {
      "command": "npx",
      "args": ["--yes", "https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz"]
    }
  }
}
```

Para Python, troque `command` por `uvx` e use os argumentos abaixo em `args`.

```json
["--from", "https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl", "4mocks-mcp"]
```

### Testar com um agente

> Use o 4Mocks para gerar uma pessoa de Maceió com a semente 42. Depois gere os oito casos de CPF em AL com a mesma semente. Mostre a única diferença entre `cpf.raw` e `cpf.bad_checksum`.

O CPF passa de `77249752219` para `77249752210`. Só o último dígito muda. O segundo caso deve ser rejeitado com `invalid_checksum`.

## Ferramentas

Use `generate_document` para CPF e CNPJ, `generate_profile` para [perfis](referencia.md#geradores) e `generate_test_cases` para [casos de validação](referencia.md#cenários-política-e-erros). O cliente consulta os schemas com `tools/list`. Cada linha abaixo mostra um exemplo de parâmetros para `tools/call`.

```jsonl
{"name":"generate_document","arguments":{"type":"cpf","seed":42}}
{"name":"generate_document","arguments":{"type":"cnpj_numeric","seed":42}}
{"name":"generate_document","arguments":{"type":"cnpj_alphanumeric","seed":42}}
{"name":"generate_profile","arguments":{"kind":"person","uf":"AL","mask":true,"seed":42}}
{"name":"generate_test_cases","arguments":{"field":"cnpj","city":"Maceió","seed":42}}
```

| Tipo | `raw` | `masked` |
|---|---|---|
| `cpf` | `77249752219` | `772.497.522-19` |
| `cnpj_numeric` | `30782871888524` | `30.782.871/8885-24` |
| `cnpj_alphanumeric` | `C8TT2X4VMHR262` | `C8.TT2.X4V/MHR2-62` |

## Configurar o MCP a partir do código local

Antes de configurar o cliente, [prepare o ambiente local](desenvolvimento.md#ambiente-local) na linguagem escolhida.

### Testar em uma sessão local do Codex

Com o ambiente Python pronto, execute na raiz do projeto. A opção `-c` vale só para essa sessão e preserva o arquivo de configuração global.

```sh
codex -c "mcp_servers.fourmocks.command='$PWD/.venv/bin/4mocks-mcp'"
```

Peça ao agente para usar `generate_document` do 4Mocks com `type=cpf` e `seed=42`. O resultado esperado é `772.497.522-19`.

### Clientes com configuração JSON

Escolha uma das entradas abaixo e substitua `/caminho/para/4mocks` pelo caminho absoluto do repositório.

```json
{
  "mcpServers": {
    "4mocks-python": {
      "command": "/caminho/para/4mocks/.venv/bin/4mocks-mcp"
    },
    "4mocks-node": {
      "command": "node",
      "args": ["/caminho/para/4mocks/node/dist/server.js"]
    }
  }
}
```
