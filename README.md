# 4Mocks

[![CI](https://github.com/EricMariano/4mocks/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/EricMariano/4mocks/actions/workflows/ci.yml) · [Exemplos interativos](https://ericmariano.github.io/4mocks/) · [Versão 0.1.0](https://github.com/EricMariano/4mocks/releases/tag/v0.1.0) · [MIT](LICENSE)

Gere dados brasileiros e casos de teste reproduzíveis em Python, Node.js ou em um cliente MCP. Os dois pacotes funcionam separadamente. Nenhum deles consulta cadastros, envia mensagens ou coleta telemetria.

## Usar o MCP em um comando

Escolha um dos comandos na configuração do seu cliente MCP. O primeiro uso baixa a versão 0.1.0 do GitHub Releases e as dependências. Os dois servidores se comunicam por stdio e aguardam um cliente no terminal. Não é necessário clonar o repositório, criar conta ou hospedar um serviço.

**Node.js 22+ com npx**

```sh
npx --yes https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz
```

**Python 3.11+ com [uvx](https://docs.astral.sh/uv/getting-started/installation/)**

```sh
uvx --from https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl 4mocks-mcp
```

### Clientes MCP com configuração JSON

Use a entrada abaixo em clientes que aceitam `mcpServers`. Para Python, troque `command` por `uvx` e `args` por `["--from", "https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl", "4mocks-mcp"]`.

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

### Testar com um agente

> Use o 4Mocks para gerar uma pessoa de Maceió com a semente 42. Depois gere os oito casos de CPF em AL com a mesma semente. Mostre a única diferença entre `cpf.raw` e `cpf.bad_checksum`.

O CPF passa de `77249752219` para `77249752210`. Só o último dígito muda. O segundo caso deve ser rejeitado com `invalid_checksum`.

## Instalar como biblioteca

Para executar sem rede após a instalação, use o executável do pacote instalado. Escolha o comando correspondente ao seu projeto.

```sh
npm install https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz
```

```sh
python -m pip install https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl
```

O executável fica em `node_modules/.bin/4mocks-mcp` ou em `bin/4mocks-mcp` no ambiente virtual Python. Para verificar os downloads, consulte `SHA256SUMS` nos [arquivos da versão](https://github.com/EricMariano/4mocks/releases/tag/v0.1.0).

## Desenvolver e abrir o laboratório

Na raiz do projeto, escolha o ambiente que vai usar. A comparação entre implementações e o roteiro automatizado usam os dois.

**Python 3.11 ou superior**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -e ./python
.venv/bin/python examples/form.py
```

Abra [o gerador](http://127.0.0.1:4040/) ou [o laboratório](http://127.0.0.1:4040/cadastro). A interface de demonstração usa apenas o servidor local Python. Para encerrar, pressione Ctrl+C no terminal.

**Node.js 22 ou superior**

```sh
npm --prefix node ci
npm --prefix node run build
node node/dist/server.js
```

O último comando inicia o servidor MCP por stdio e aguarda um cliente. Instalações a partir dos pacotes prontos dispensam o build.

### Prévia da página pública

A [página do 4Mocks](https://ericmariano.github.io/4mocks/) permite experimentar CPF e as duas variantes de CNPJ com as sementes de 0 a 99. O [fluxo do GitHub Pages](.github/workflows/pages.yml) gera as amostras com a biblioteca Python e publica apenas os arquivos estáticos. Para conferir a página em [localhost](http://127.0.0.1:4055/), execute os comandos abaixo na raiz do projeto.

```sh
PYTHONPATH=python/src python3 website/build.py
python3 -m http.server 4055 --bind 127.0.0.1 --directory build/pages
```

## Geradores

As seis categorias contemplam os campos da [referência 5Devs](https://www.5devs.com.br/). A implementação, os dados e a interface são locais. As chaves de saída seguem o contrato em inglês do 4Mocks. Todas as respostas incluem `seed`, `generator_version` e `synthetic: true`.

| Aba | `kind` | Campos de `profile` |
|---|---|---|
| Empresa | `company` | `company_name`, `cnpj`, `state_registration`, `opening_date`, `phone`, `website`, `email` e endereço completo |
| Pessoa | `person` | `name`, `cpf`, `rg`, `email`, `birth_date`, `sex`, `zodiac_sign`, `phone`, `mobile`, `mother_name`, `father_name` e endereço completo |
| Endereço | `address` | `postal_code`, `street`, `number`, `complement`, `neighborhood`, `city`, `uf` |
| Veículo | `vehicle` | `plate`, `renavam`, `type`, `year`, `brand`, `model`, `color`, `fuel`, `city`, `uf` |
| Cartão | `card` | `number`, `brand`, `expiration`, `cvv`, `holder` |
| Úteis | `utils` | `ipv4`, `ipv6`, `mac`, `browser`, `os`, `device`, `timezone`, `uuid_v1`, `uuid_v4`, `base64`, `plain_text` |

Use `uf` ou `city` para as primeiras quatro categorias. Uma UF seleciona sua capital. A cidade aceita acentos opcionais e diferenças de caixa. Se nenhum dos dois for informado, a semente escolhe uma das 27 capitais. A mesma localização e semente geram o mesmo endereço em Pessoa, Empresa e Endereço.

Os perfis usam `mask=false` e `date_format="iso"` por padrão. Use `mask=true` para pontuação e `date_format="br"` para dia/mês/ano. Só empresas recebem `cnpj_type`, com opções `numeric` (padrão) e `alphanumeric`.

Na interface, clique em um valor para copiá-lo. **Gerar novo** sorteia a semente e **Copiar JSON** inclui os metadados de reprodução. A aba Úteis também codifica e decodifica texto UTF-8 no navegador. A aba API contém exemplos GET das rotas locais `/api/empresa`, `/api/pessoa`, `/api/endereco`, `/api/veiculo`, `/api/cartao` e `/api/uteis`. [Experimente um CNPJ alfanumérico em Maceió](http://127.0.0.1:4040/api/empresa?uf=AL&seed=42&mask=true&cnpj_type=alphanumeric). A API de demonstração usa o mesmo JSON da biblioteca e só escuta em 127.0.0.1.

## Configurar o MCP a partir do código local

Os servidores Python e Node.js oferecem as mesmas três ferramentas por stdio. O cliente inicia o servidor ao conectar. A demonstração HTTP pode permanecer desligada. O executável instalado por ambos os pacotes se chama `4mocks-mcp`.

### Testar em uma sessão local do Codex

Com o ambiente Python pronto, execute na raiz do projeto. A opção `-c` vale só para essa sessão e preserva o arquivo de configuração global.

```sh
codex -c "mcp_servers.fourmocks.command='$PWD/.venv/bin/4mocks-mcp'"
```

Peça ao agente para usar `generate_document` do 4Mocks com `type=cpf` e `seed=42`. O resultado esperado é `772.497.522-19`.

### Clientes com configuração JSON

Escolha uma entrada na configuração local do cliente e substitua o caminho pelo diretório absoluto do checkout.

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

Os mesmos schemas são anunciados por `tools/list`. Exemplos de parâmetros de `tools/call` por linha, com os documentos de referência da semente 42 na tabela abaixo.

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

## Uso direto

**Python**

```python
from fourmocks import generate_document, generate_profile, generate_test_cases

cpf = generate_document(type="cpf", seed=42)
numeric = generate_document(type="cnpj_numeric", seed=42)
alpha = generate_document(type="cnpj_alphanumeric", seed=42)
person = generate_profile(kind="person", city="Maceió", seed=42)
vehicle = generate_profile(kind="vehicle", uf="AL", mask=True, seed=42)
suite = generate_test_cases(field="cpf", uf="AL", seed=42,
                            include=["cpf.raw", "cpf.bad_checksum"])
for case in suite["cases"]:
    profile = {**suite["base_profile"], suite["field"]: case["value"]}
```

**Node.js** com o pacote instalado. Na raiz deste checkout, importe de `./node/dist/index.js` após o build.

```js
import { generateDocument, generateProfile, generateTestCases } from "4mocks";

const cpf = generateDocument({ type: "cpf", seed: 42 });
const numeric = generateDocument({ type: "cnpj_numeric", seed: 42 });
const alpha = generateDocument({ type: "cnpj_alphanumeric", seed: 42 });
const person = generateProfile({ kind: "person", city: "Maceió", seed: 42 });
const vehicle = generateProfile({ kind: "vehicle", uf: "AL", mask: true, seed: 42 });
const suite = generateTestCases({
  field: "cnpj", seed: 42, uf: "AL",
  policy: { required: false, input_format: "masked", cnpj_types: ["numeric"] }
});
for (const item of suite.cases) {
  const profile = { ...suite.base_profile, [suite.field]: item.value };
}
```

## Cenários, política e erros

Cada caso fornece `id`, `value`, `expected` e `reason`. O perfil base usa o documento sem máscara e CNPJ numérico. Os casos de CPF começam com `raw` e `masked`. Os de CNPJ começam com `numeric_raw`, `numeric_masked`, `alpha_raw` e `alpha_masked`. Ambos seguem com `empty`, `short`, `long`, `bad_character`, `bad_checksum` e `repeated`. Os IDs levam o prefixo do campo, como `cpf.raw`. O erro de dígito altera só o último algarismo do CPF ou do CNPJ alfanumérico, conforme os [vetores de aceite](fixtures/casos-de-aceite.json).

- `include` seleciona IDs únicos do mesmo campo. A lista deve ter ao menos um item. A ordem e os valores da suíte original são mantidos.
- `required` começa em `true`. Se for `false`, o valor vazio passa com `optional_empty`.
- `input_format` aceita `raw_or_masked` (padrão), `raw` ou `masked`. A máscara deve ser canônica.
- `cnpj_types` aceita `["numeric", "alphanumeric"]` (padrão) ou uma dessas opções em lista. Só se aplica a CNPJ.
- `reject_repeated_digits` permanece `true`. A prioridade é vazio, caracteres e posição das letras, comprimento, máscara, repetição, verificadores, tipo e formato.

Uma rejeição esperada é um caso válido. Uma chamada inválida no MCP retorna `isError` e texto JSON com `code`, `field` e `message` em português, conforme o [schema de erros](python/src/fourmocks/error.json). Exemplos incluem `UNSUPPORTED_CITY`, `LOCATION_MISMATCH` e `UNKNOWN_CASE`. A biblioteca expõe `GenerationError` para erros de domínio.

## Reprodução e verificação

Guarde os argumentos e a versão do gerador. A semente vai de 0 a 4294967295. Quando omitida, use a devolvida na resposta. O gerador v1 aplica SHA-256 a `v1|seed|campo|indice` e usa os primeiros quatro bytes em ordem big-endian para selecionar cada valor. Máscaras e filtros preservam as escolhas. Os [documentos](fixtures/documents-v1.json) e [cenários](fixtures/suites-v1.json) de 0, 42 e 4294967295 têm referências fixas.

```sh
npm --prefix node test
.venv/bin/python -m unittest discover -s python/tests -v
.venv/bin/python -m unittest discover -s tests/parity -v
.venv/bin/python examples/verify.py
```

O último comando compara as seis rotas com os dois servidores MCP e executa o [roteiro de demonstração](examples/README.md). Veja o resultado em `build/demo.json`. Para gerar os pacotes locais a partir dos fontes, execute os comandos abaixo.

```sh
mkdir -p dist
.venv/bin/python -m pip wheel --no-deps -w dist ./python
(cd node && npm pack --pack-destination ../dist)
```

## Fontes e limites

- As 27 capitais e UFs seguem o [mapa do IBGE](https://geoftp.ibge.gov.br/cartas_e_mapas/mapas_do_brasil/politico/brasil_politico5000k_2023.pdf). As referências de DDD estão na [tabela da Anatel](https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?documentoPath=344143.pdf&filtro=1&numeroPublicacao=344143&pub=original). O [catálogo UTF-8](python/src/fourmocks/catalog.json) mantém ordem fixa e combinações fictícias de nomes, empresas e logradouros.
- Os documentos testam formato e dígitos verificadores. O CNPJ segue o [manual da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj/manual-dv-cnpj.pdf). CEP, RG e inscrição estadual são exemplos de formato, sem validação postal ou estadual. Endereços, telefones e números podem coincidir com dados reais. Desative entregas, chamadas e mensagens.
- A categoria Cartão usa somente [números de teste da Stripe](https://docs.stripe.com/testing). Não realize cobranças. Os IPs usam faixas de documentação [IPv4](https://www.rfc-editor.org/rfc/rfc5737) e [IPv6](https://www.rfc-editor.org/rfc/rfc3849). UUIDs simulados e previsíveis servem para testes, nunca para segredos.
- A validação é local. Falhas de rede, indisponibilidade, duplicidade ou rejeição de outro campo deixam o teste inconclusivo. O protótipo HTTP serve apenas à demonstração local.

Consulte o [plano](docs/plano-mvp.md), a [integração contínua](.github/workflows/ci.yml) e o [histórico de mudanças](CHANGELOG.md).

## Licença

O projeto e os pacotes Python e Node.js usam a [licença MIT](LICENSE).
