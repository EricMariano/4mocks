# 4Mocks

[![CI](https://github.com/EricMariano/4mocks/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/EricMariano/4mocks/actions/workflows/ci.yml) · [Exemplos interativos](https://ericmariano.github.io/4mocks/) · [Versão 0.1.0](https://github.com/EricMariano/4mocks/releases/tag/v0.1.0) · [MIT](LICENSE)

Gere CPF, CNPJ numérico ou alfanumérico e perfis de teste das 27 capitais brasileiras. O 4Mocks roda localmente. Com a mesma semente e versão, você reproduz os dados em Python, Node.js ou no seu agente de IA.

## Usar com um agente

Configure seu cliente MCP com um dos comandos abaixo ou [copie o JSON ou o comando para o Codex](https://ericmariano.github.io/4mocks/#instalar). O servidor aguarda a conexão via `stdio`.

**Node.js 22+ com npx**

```sh
npx --yes https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz
```

**Python 3.11+ com [uvx](https://docs.astral.sh/uv/getting-started/installation/)**

```sh
uvx --from https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl 4mocks-mcp
```

### Primeiro teste

> Use o 4Mocks com a semente 42 para gerar os casos de CPF em AL. Compare `cpf.raw` e `cpf.bad_checksum`.

Só o último dígito muda. O cadastro deve aceitar `77249752219` e rejeitar `77249752210`.

## Instalar como biblioteca

Use o 4Mocks diretamente nos seus testes em [Python](docs/bibliotecas.md#python) ou [Node.js](docs/bibliotecas.md#nodejs).

## Documentação

[Configuração do MCP](docs/mcp.md) · [Campos e cenários de teste](docs/referencia.md) · [Desenvolvimento e testes](docs/desenvolvimento.md)

Use os dados apenas em testes. Números gerados podem coincidir com registros reais. [Fontes e limites](docs/referencia.md#fontes-e-limites).
