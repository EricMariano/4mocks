# Desenvolvimento e testes

[← 4Mocks](../README.md)

## Ambiente local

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

Para testar com um agente, [conecte o cliente MCP ao código local](mcp.md#configurar-o-mcp-a-partir-do-código-local).

## Gerador e API local

Com `examples/form.py` em execução, abra o [gerador](http://127.0.0.1:4040/). Veja os [campos de cada categoria](referencia.md#geradores).

Clique em um valor para copiá-lo. **Gerar novo** sorteia a semente e **Copiar JSON** inclui os metadados de reprodução. A aba Úteis também codifica e decodifica texto UTF-8 no navegador.

A aba API contém exemplos GET das rotas locais `/api/empresa`, `/api/pessoa`, `/api/endereco`, `/api/veiculo`, `/api/cartao` e `/api/uteis`. [Experimente um CNPJ alfanumérico em Maceió](http://127.0.0.1:4040/api/empresa?uf=AL&seed=42&mask=true&cnpj_type=alphanumeric). A API de demonstração usa o mesmo JSON da biblioteca e só escuta em 127.0.0.1.

## Prévia da página pública

A [página do 4Mocks](https://ericmariano.github.io/4mocks/) permite experimentar CPF e as duas variantes de CNPJ com as sementes de 0 a 99. O [fluxo do GitHub Pages](../.github/workflows/pages.yml) gera as amostras com a biblioteca Python e publica apenas os arquivos estáticos. Para conferir a página em [localhost](http://127.0.0.1:4055/), execute os comandos abaixo na raiz do projeto.

```sh
PYTHONPATH=python/src python3 website/build.py
python3 -m http.server 4055 --bind 127.0.0.1 --directory build/pages
```

## Testes e pacotes

Com os dois ambientes prontos, execute os testes a partir da raiz do projeto.

```sh
npm --prefix node test
.venv/bin/python -m unittest discover -s python/tests -v
.venv/bin/python -m unittest discover -s tests/parity -v
.venv/bin/python examples/verify.py
```

O último comando compara as seis rotas com os dois servidores MCP e executa o [roteiro de demonstração](../examples/README.md). Veja o resultado em `build/demo.json`. Para gerar os pacotes locais a partir dos fontes, execute os comandos abaixo.

```sh
mkdir -p dist
.venv/bin/python -m pip wheel --no-deps -w dist ./python
(cd node && npm pack --pack-destination ../dist)
```

Consulte o [plano do MVP](plano-mvp.md), a [integração contínua](../.github/workflows/ci.yml) e o [histórico de mudanças](../CHANGELOG.md).
