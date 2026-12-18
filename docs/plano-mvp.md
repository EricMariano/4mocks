# 4Mocks · MVP 0.1 · Dados e cenários de teste brasileiros para agentes de IA

**Projeto** — 4Mocks. O nome de distribuição é `4mocks` no npm e no PyPI. O módulo Python é `fourmocks` e o executável MCP é `4mocks-mcp` em ambas as distribuições.

**Distribuição** — Entregar um servidor MCP local em duas distribuições independentes, uma para Python e outra para Node.js com TypeScript. Cada distribuição também expõe as mesmas funções para uso direto em testes. O usuário instala apenas a que preferir.

**Fase 1 concluída** — O [projeto local 4Mocks](../README.md) expõe `generate_document` para CPF nos dois servidores MCP e nas duas bibliotecas. Com a semente 42, ambos retornam `77249752219` e a máscara `772.497.522-19`. A integração via `stdio` comparou 101 sementes, incluindo casos com zero inicial, e verificou a rejeição de entradas inválidas.

**Distribuição** — O [repositório público](https://github.com/EricMariano/4mocks) inclui os dois pacotes, a [licença MIT](../LICENSE) e os [testes no GitHub Actions](https://github.com/EricMariano/4mocks/actions/workflows/ci.yml). Os comandos de instalação usam URLs versionadas do GitHub Releases. A publicação nos índices npm e PyPI é uma etapa independente.

**Ampliação do escopo** — A pedido do usuário, os [campos do 5Devs](https://www.5devs.com.br/) entraram em `generate_profile` e no gerador local. A [tabela de campos](referencia.md#geradores) mapeia as seis categorias. CEP, RG e inscrição estadual são exemplos de formato. Os cartões usam números de sandbox. Essa entrega não inclui verificação cadastral nem processamento de pagamentos.

**Primeira demonstração** — Um agente recebe o pedido abaixo em um ambiente de teste isolado.

> Teste o cadastro de pessoa física de Maceió com CPF obrigatório. Use a semente 42. Depois teste empresas com os dois tipos de CNPJ. Para cada divergência, mostre o valor enviado, o resultado esperado e o observado.

O MCP fornece dados, regras e casos reproduzíveis. O agente usa uma ferramenta de navegador ou um cliente de API para executar cada caso. O agente registra o resultado observado. A ferramenta de geração não acessa o produto testado.

## 1. O que entra na primeira versão

| Capacidade | Entrega de 0.1 | Critério de aceite |
|---|---|---|
| Documentos | CPF, CNPJ numérico e CNPJ alfanumérico, com ou sem máscara | Preserva zeros à esquerda e calcula os dois dígitos verificadores. O formato alfanumérico gerado contém ao menos uma letra. |
| Pessoa física | Nome, CPF, e-mail de teste, celular, cidade e UF | Um perfil de Maceió usa AL e DDD 82. Há exemplos com acentos e nomes compostos. |
| Pessoa jurídica | Razão social fictícia, CNPJ, e-mail de teste, telefone, cidade e UF | O tipo de CNPJ é selecionável. O perfil pode ser reutilizado em um cenário. |
| Localidades | Catálogo local das 27 capitais com UF e DDD | Uma UF seleciona sua capital. Uma cidade fora do catálogo devolve erro com orientação. Nenhuma substituição silenciosa. |
| Cenários | Cadastro de PF e PJ com variações do documento | 8 casos de CPF e 10 de CNPJ, com identificador, valor, expectativa e motivo. |
| Repetição | Semente inteira e versão do gerador na resposta | Com as mesmas entradas e a mesma versão, Python e Node retornam objetos JSON equivalentes. |

**Ficam para depois** — Validação postal e estadual, CNH, pagamentos reais, cenários de idade e duplicidade, geração em massa, exportação SQL, hospedagem HTTP pública e execução própria de navegador. Duplicidade exige conhecer o estado do sistema. CEP exige uma base com cobertura e licença verificadas.

## 2. Contrato das ferramentas

Nomes e chaves em inglês, descrições e instruções para o agente em português. Documentos e telefones são strings. As três ferramentas aceitam `seed` opcional entre 0 e 4.294.967.295. Sem ela, o servidor escolhe uma e a devolve para reprodução. A fase 1 anuncia somente `cpf` no schema de `generate_document`. As duas variantes de CNPJ entram na fase 2.

| Ferramenta | Entrada proposta | Saída específica |
|---|---|---|
| `generate_document` | `type` obrigatório entre `cpf`, `cnpj_numeric` e `cnpj_alphanumeric` | `type`, `raw` e `masked` com o mesmo documento |
| `generate_profile` | `kind` entre `person`, `company`, `address`, `vehicle`, `card` e `utils`. Opcionais `uf`, `city`, `mask`, `date_format` e `cnpj_type` para empresa | `profile` com os campos do cadastro. Documento sem máscara por padrão. CNPJ numérico por padrão. |
| `generate_test_cases` | `field` obrigatório entre `cpf` e `cnpj`, opcionais `uf`, `city`, `policy` e `include` | `base_profile`, `field`, `policy` resolvida e `cases`. Cada caso substitui um único campo do perfil. |

Todas as respostas de sucesso incluem `seed`, `generator_version` e `synthetic: true`. Cada caso inclui `id`, `value`, `expected` e `reason`. O agente copia o perfil base para cada execução e atribui `profile[field] = value`. O perfil base de CNPJ usa a variante numérica. A variante alfanumérica vem dos casos.

### Exemplo de uso pelas três interfaces

Os exemplos abaixo descrevem a API planejada para a fase 4.

**Python**

```python
from fourmocks import generate_test_cases

suite = generate_test_cases(
    field="cpf", uf="AL", seed=42,
    include=["cpf.raw", "cpf.bad_checksum"]
)
```

**Node.js**

```js
import { generateTestCases } from "4mocks"

const suite = generateTestCases({
  field: "cpf", uf: "AL", seed: 42,
  include: ["cpf.raw", "cpf.bad_checksum"]
})
```

**MCP** · Parâmetros de uma chamada a `tools/call`

```json
{
  "name": "generate_test_cases",
  "arguments": {
    "field": "cpf",
    "uf": "AL",
    "seed": 42,
    "include": ["cpf.raw", "cpf.bad_checksum"]
  }
}
```

As três chamadas devem devolver os mesmos dados de domínio. O primeiro caso deve passar. No segundo, somente o último dígito do CPF muda. O restante do cadastro permanece igual. Filtrar casos não altera seus valores.

## 3. Como decidir o resultado esperado

A política padrão está em [casos-de-aceite.json](../fixtures/casos-de-aceite.json). Os 18 exemplos são vetores fixos para os testes internos, independentes da semente. O gerador produz novas entradas para os mesmos identificadores.

- **Obrigatoriedade** — `required` vale `true` por padrão. Se for `false`, o caso vazio passa com motivo `optional_empty`.
- **Máscara** — `input_format` aceita `raw_or_masked`, `raw` ou `masked`. Um valor válido fora do formato configurado falha com `format_not_allowed`.
- **Tipo de CNPJ** — `cnpj_types` aceita uma lista não vazia com `numeric`, `alphanumeric` ou ambos. Um tipo íntegro desabilitado falha com `type_not_allowed`. Aplicar apenas a CNPJ.
- **Dígitos repetidos** — Rejeição fixa na versão 0.1. O campo `reject_repeated_digits` da política resolvida documenta a regra.
- **Prioridade** — Avaliar vazio, caracteres e posição das letras, comprimento, máscara malformada, repetição, dígitos verificadores, tipo permitido e formato permitido, nessa ordem. Reconhecer apenas a máscara canônica. Remover caracteres indiscriminadamente esconderia erros.

O resultado esperado cobre a **validação local do documento**. Uma rejeição por e-mail duplicado, indisponibilidade ou consulta externa torna o teste inconclusivo. Executar em formulário reinicializado ou banco isolado. Ao testar uma máscara automática, registrar também o valor efetivamente submetido.

## 4. Arquitetura e paridade

```text
contracts/         schemas de entrada, saída e erros
fixtures/          vetores de aceite e respostas esperadas por seed
data/              nomes, empresas, capitais, UF e DDD versionados
python/            núcleo Python, adaptador MCP, pacote e testes
node/              núcleo TypeScript, adaptador MCP, pacote e testes
tests/parity/      comparação entre processos e interfaces
examples/          formulário local de demonstração e instruções do agente
```

Manter dois núcleos pequenos custa mais manutenção. Em troca, um projeto Python não precisa instalar Node.js e vice-versa. Distribuir os mesmos catálogos e contratos dentro dos dois pacotes. Adicionar os SDKs MCP apenas na camada de transporte. Os [SDKs oficiais de Python e TypeScript](https://modelcontextprotocol.io/docs/sdk) são a base da integração.

O diagrama mostra a organização prevista conforme o projeto crescer. Os contratos e o catálogo ficam em `python/src/fourmocks`. O build do Node copia os mesmos arquivos JSON para sua distribuição. Os SDKs foram fixados em `mcp==1.30.0` no Python e `@modelcontextprotocol/sdk@1.32.2` no Node.js.

### Reprodutibilidade desde o primeiro commit

1. Fixar a ordem dos catálogos e a codificação UTF-8. Comparar as entradas normalizadas, sem depender da localidade do sistema.
2. Para cada escolha, calcular SHA-256 do texto `v1|seed|campo|indice`, com números decimais sem preenchimento e caminhos de campo estáveis, como `document.cpf.base`. Interpretar os quatro primeiros bytes como inteiro sem sinal em ordem big-endian e usar o resto da divisão pelo tamanho da lista. Cada índice começa em zero.
3. Derivar dígitos e caracteres de caminhos independentes. Formatação e filtros não consomem novas escolhas. Gerar casos inválidos por mutações controladas de um documento correto.
4. Congelar exemplos revisados para as sementes 0, 42 e 4294967295. Comparar objetos ignorando a ordem das chaves, preservando tipos e a ordem dos casos. Alteração intencional dos resultados exige nova versão do gerador.

### Transporte, erros e privacidade

- Servir por `stdio`. Reservar a saída padrão ao protocolo. Expor os esquemas em `tools/list` e responder com JSON em `structuredContent` e uma representação textual compatível com a [especificação de ferramentas MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Rejeitar chaves desconhecidas, sementes fracionárias, listas de casos vazias ou incompatíveis e parâmetros conflitantes. Diferenciar erro de chamada de um caso gerado cujo resultado esperado é rejeição.
- Padronizar erros de domínio como `LOCATION_MISMATCH`, `UNSUPPORTED_CITY` e `UNKNOWN_CASE`, com campo e orientação em português. Testar os erros de protocolo separadamente.
- Gerar localmente, sem consultas cadastrais, telemetria ou registro dos valores. Usar e-mails em `example.com`. Números sintéticos podem coincidir com registros ou telefones reais. Bloquear envios de e-mail, SMS e chamadas no ambiente de demonstração.

## 5. Lista de implementação

As fases 2 a 6 somam uma estimativa inicial de **9 a 11 dias úteis de trabalho**, sem contar o tempo para publicar. O desenvolvimento segue a ordem abaixo. Cada fase tem um teste de conclusão para Python e Node.js.

### Organização local

- [x] Criar a pasta `~/Projects/4mocks`.
- [x] Transferir o projeto local, o plano e os vetores de aceite para o diretório de trabalho definitivo em `~/Projects/4mocks`.
- [x] Recriar o ambiente virtual e instalar as dependências do Node no destino. Executar o teste de paridade e atualizar os caminhos usados pelos clientes MCP antes de adotar o novo checkout.

### Fase 1 · Primeiro fluxo completo · Concluída

- [x] Criar o repositório Git local, os manifestos dos dois pacotes e o lockfile do Node.js.
- [x] Fixar os SDKs do MCP e compartilhar o contrato JSON de `generate_document` nos dois builds.
- [x] Gerar CPF com e sem máscara nas duas bibliotecas. Retornar a semente, a versão do gerador e `synthetic: true`.
- [x] Expor a ferramenta via `stdio`, anunciando schemas de entrada e saída e retornando JSON estruturado e em texto.
- [x] Testar o fluxo por um cliente MCP para 101 sementes, incluindo 0, 42 e 4294967295, além de entradas inválidas e reprodução após uma chamada sem semente.
- [x] Conferir o contrato no wheel Python e na listagem do pacote npm. Documentar instalação local, configuração MCP, importação e teste de paridade.

### Fase 2 · Documentos · 2 dias úteis

- [x] Versionar os [18 vetores de aceite](../fixtures/casos-de-aceite.json) junto ao código e usar a mesma fonte nos testes de Python e Node.js. Preservar os identificadores dos casos.
- [x] Adicionar `cnpj_numeric` e `cnpj_alphanumeric` à API `generate_document` e atualizar os schemas e as descrições MCP.
- [x] Implementar geração, máscara e dígitos verificadores das duas variantes de CNPJ. Preservar zeros à esquerda e garantir que o CNPJ alfanumérico gerado tenha pelo menos uma letra. Conferir os exemplos oficiais antes de fixar os resultados de referência. [Manual da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj/manual-dv-cnpj.pdf)
- [x] Criar validadores internos de CPF e CNPJ que devolvam motivos estáveis. Cobrir formato sem máscara, máscara canônica, comprimento, caracteres, posição das letras, dígitos repetidos e dígitos verificadores.
- [x] Rodar os vetores nos dois núcleos. Acrescentar cobertura para máscaras malformadas, documentos com zeros iniciais e letras em posições indevidas.
- [x] Testar geração e contrato via MCP para as três variantes. Comparar resultados para as mesmas sementes e conferir que os resultados de referência de CPF da fase 1 permanecem iguais.
- [x] Atualizar o README com um exemplo MCP e um exemplo de biblioteca para cada tipo de documento.

### Fase 3 · Perfis brasileiros · 2 dias úteis

- [x] Montar catálogos locais de nomes, razões sociais fictícias e 27 capitais com UF e DDD, com fontes e regras de uso registradas. Fixar ordenação e codificação UTF-8.
- [x] Definir os campos e o JSON Schema dos perfis PF e PJ. Compartilhar o contrato e as tabelas entre os builds e incluí-los nas distribuições.
- [x] Implementar `generate_profile` como função nas duas bibliotecas e como ferramenta MCP. Gerar documentos sem máscara, usar `example.com` nos e-mails e assumir CNPJ numérico para empresa quando o tipo for omitido.
- [x] Resolver UF e cidade de forma reproduzível. Quando a UF for informada, usar sua capital. Retornar erro para combinações incompatíveis, cidades fora do catálogo e `cnpj_type` em perfil de pessoa física.
- [x] Verificar as 27 capitais, acentos e nomes compostos nas duas implementações. Incluir Maceió com UF AL e DDD 82 como exemplo de referência.
- [x] Comparar perfis equivalentes nas bibliotecas e no MCP. Testar a reprodução com os mesmos argumentos e semente.

### Fase 4 · Cenários de teste · 2 a 3 dias úteis

- [x] Definir os schemas de `policy`, `include`, `base_profile`, `cases` e erros. Documentar os valores padrão, a ordem dos casos e a prioridade dos motivos.
- [x] Implementar os 8 casos de CPF e 10 de CNPJ. Gerar cada caso a partir do perfil base e variar exatamente o campo alvo. No teste de dígito verificador, alterar somente o último dígito.
- [x] Calcular `expected` e `reason` com a política resolvida. Cobrir preenchimento obrigatório ou opcional, máscaras permitidas, variantes de CNPJ aceitas e rejeição de dígitos repetidos.
- [x] Implementar seleção por `include`. Rejeitar listas vazias, identificadores desconhecidos e casos de outro campo. Verificar que filtrar a lista preserva os valores e a ordem relativa dos casos.
- [x] Expor `generate_test_cases` no MCP e nas duas bibliotecas. Padronizar os erros de domínio com orientação em português e distingui-los de um cenário esperado de rejeição.
- [x] Testar as políticas, os filtros, os IDs, os formatos e a equivalência das suítes. Manter exemplos fixos por semente para reproduzir divergências.

### Fase 5 · Demonstração com agente · 2 dias úteis

- [x] Criar um formulário local de cadastro PF/PJ cujo estado possa ser reinicializado. Preparar uma versão de controle e uma versão com defeito intencional que aceita CPF com dígito incorreto.
- [x] Preparar um roteiro de demonstração com PF de Maceió, seed 42 e as duas variantes de CNPJ. Desativar envios de e-mail, SMS e chamadas no ambiente de demonstração.
- [x] Fazer o agente gerar a suíte pelo MCP e submetê-la por navegador ou API. Reinicializar o estado entre os casos e registrar o valor efetivamente submetido quando houver máscara automática.
- [x] Registrar por caso o ID, a semente, a versão do gerador, a política, o valor enviado, a expectativa e o observado. Indicar casos inconclusivos quando houver falhas externas ao campo em teste.
- [x] Confirmar que o agente detecta o defeito com cada servidor e reproduz o mesmo resultado. Repetir com a versão de controle e verificar que o alerta desaparece.

### Fase 6 · Preparação e distribuição da versão 0.1 · 1 a 2 dias úteis

- [x] Configurar integração contínua para compilar, testar os dois núcleos, verificar o contrato MCP e executar a suíte de paridade. Incluir as versões mínimas declaradas no projeto, Python 3.11 e Node.js 22.
- [x] Montar wheel Python e pacote npm a partir de um checkout limpo. Conferir arquivos JSON, catálogos, tipos TypeScript, código compilado e executável `4mocks-mcp`.
- [x] Instalar cada artefato em um ambiente separado com somente o runtime correspondente. Após a instalação, inicializar o cliente e exercitar as três ferramentas offline. Testar também a importação da biblioteca.
- [x] Completar o README com instalação, configuração de cliente, exemplos das três ferramentas em ambas as linguagens, reprodução por semente e limites dos dados sintéticos.
- [x] Preparar a versão `0.1.0` e o changelog. Revisar os arquivos do repositório e dos pacotes.
- [x] Aplicar a licença MIT e conferir o texto e os metadados nas duas distribuições instaladas.
- [x] Criar o repositório GitHub e executar os testes no GitHub Actions.
- [x] Publicar os pacotes da [versão 0.1.0 no GitHub Releases](https://github.com/EricMariano/4mocks/releases/tag/v0.1.0). Em instalações limpas, testar as três ferramentas MCP com a semente 42 usando `npx` e `uvx`.
- [x] Preparar a [página pública do 4Mocks](https://ericmariano.github.io/4mocks/) com demonstração interativa, configuração do MCP e exemplos para agentes. Automatizar a publicação no GitHub Pages.
- [ ] Revalidar o nome `4mocks` no npm e PyPI, configurar as contas e publicar nos dois índices.

## 6. Critérios para liberar a versão 0.1

- [x] Uma instalação só com Python e outra só com Node.js iniciam o servidor e executam as três ferramentas sem acesso à rede depois da instalação.
- [x] Os 18 vetores fixos passam nos dois núcleos. Existem testes adicionais para máscara obrigatória, campo opcional, CNPJ restrito e parâmetros incompatíveis.
- [x] A integração contínua compara as duas bibliotecas e os dois servidores com as mesmas entradas. Nenhuma divergência de dados em 100 sementes consecutivas e nos três valores de referência.
- [x] Um cliente MCP consegue inicializar, listar ferramentas e consultar cada uma. A resposta estruturada corresponde ao schema anunciado.
- [x] O agente encontra o defeito intencional, reproduz o caso por versão e semente e confirma a correção sem falsos alarmes no formulário de controle.
- [x] O README em português documenta os limites dos dados sintéticos, configuração do MCP, exemplos diretos nas duas linguagens e como reproduzir um caso.

**Hospedagem** — O servidor MCP roda localmente e não requer uma API pública. A página do projeto usa o GitHub Pages.
