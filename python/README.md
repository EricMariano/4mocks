# 4Mocks para Python

[Exemplos](https://ericmariano.github.io/4mocks/) · [Documentação](https://github.com/EricMariano/4mocks#readme) · [Licença MIT](LICENSE)

Dados sintéticos brasileiros para testes locais em Python 3.11 ou superior. Use `4mocks-mcp` como comando de um cliente MCP por stdio ou chame a biblioteca diretamente.

Para iniciar o servidor via stdio com o pacote da versão 0.1.0, use

```sh
uvx --from https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl 4mocks-mcp
```

Para usar a biblioteca, instale o pacote com `python -m pip install https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl`.

```python
from fourmocks import generate_document, generate_profile, generate_test_cases

cpf = generate_document(type="cpf", seed=42)
empresa = generate_profile(kind="company", cnpj_type="alphanumeric", uf="AL", seed=42)
suite = generate_test_cases(field="cnpj", city="Maceió", seed=42)
```

Guarde a semente e a versão do gerador. Documentos e telefones podem coincidir com registros reais. Não use os dados para comunicação nem para cadastros reais.

Perfis disponíveis em `kind` incluem `person`, `company`, `address`, `vehicle`, `card` e `utils`. CEP, RG e inscrição estadual simulam formatos. Cartões servem apenas para testes em sandbox.
