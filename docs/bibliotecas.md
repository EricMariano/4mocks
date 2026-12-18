# Usar o 4Mocks em testes

[← 4Mocks](../README.md)

Instale o pacote da linguagem que você usa. Os exemplos a seguir geram os mesmos documentos com a semente 42. Consulte os [campos disponíveis e as regras de validação](referencia.md).

## Python

Em um ambiente virtual com Python 3.11 ou superior, instale o pacote `4mocks`. O nome do módulo é `fourmocks`.

```sh
python -m pip install https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl
```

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

## Node.js

Use Node.js 22 ou superior com módulos ES.

```sh
npm install https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz
```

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

Se estiver trabalhando diretamente no repositório, importe de `./node/dist/index.js` após [compilar o projeto](desenvolvimento.md#ambiente-local).

## Uso offline

Depois de instalar, você pode importar a biblioteca sem rede. Para usar o MCP offline, indique o caminho absoluto do executável no [cliente MCP](mcp.md). O executável fica em `node_modules/.bin/4mocks-mcp` ou em `bin/4mocks-mcp` no ambiente virtual Python. Para verificar os downloads, consulte `SHA256SUMS` nos [arquivos da versão](https://github.com/EricMariano/4mocks/releases/tag/v0.1.0).
