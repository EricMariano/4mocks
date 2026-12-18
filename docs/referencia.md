# Referência dos dados de teste

[← 4Mocks](../README.md)

Consulte os exemplos de uso [com um agente](mcp.md#ferramentas) ou [em Python e Node.js](bibliotecas.md).

## Geradores

As seis categorias contemplam os campos da [referência 5Devs](https://www.5devs.com.br/). A geração é local, sem consulta a cadastros, envio de mensagens ou coleta de telemetria. As chaves de saída estão em inglês. Todas as respostas incluem `seed`, `generator_version` e `synthetic: true`.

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

## Cenários, política e erros

Cada caso fornece `id`, `value`, `expected` e `reason`. O perfil base usa o documento sem máscara e CNPJ numérico. Os casos de CPF começam com `raw` e `masked`. Os de CNPJ começam com `numeric_raw`, `numeric_masked`, `alpha_raw` e `alpha_masked`. Ambos seguem com `empty`, `short`, `long`, `bad_character`, `bad_checksum` e `repeated`. Os IDs levam o prefixo do campo, como `cpf.raw`. O erro de dígito altera só o último algarismo do CPF ou do CNPJ alfanumérico, conforme os [vetores de aceite](../fixtures/casos-de-aceite.json).

- `include` seleciona IDs únicos do mesmo campo. A lista deve ter ao menos um item. A ordem e os valores da suíte original são mantidos.
- `required` começa em `true`. Se for `false`, o valor vazio passa com `optional_empty`.
- `input_format` aceita `raw_or_masked` (padrão), `raw` ou `masked`. A máscara deve ser canônica.
- `cnpj_types` aceita `["numeric", "alphanumeric"]` (padrão) ou uma dessas opções em lista. Só se aplica a CNPJ.
- `reject_repeated_digits` permanece `true`. A prioridade é vazio, caracteres e posição das letras, comprimento, máscara, repetição, verificadores, tipo e formato.

Uma rejeição esperada é um caso válido. Uma chamada inválida no MCP retorna `isError` e texto JSON com `code`, `field` e `message` em português, conforme o [schema de erros](../python/src/fourmocks/error.json). Exemplos incluem `UNSUPPORTED_CITY`, `LOCATION_MISMATCH` e `UNKNOWN_CASE`. A biblioteca expõe `GenerationError` para erros de domínio.

## Como reproduzir um resultado

Guarde os argumentos e a versão do gerador. A semente vai de 0 a 4294967295. Quando omitida, use a devolvida na resposta. O gerador v1 aplica SHA-256 a `v1|seed|campo|indice` e usa os primeiros quatro bytes em ordem big-endian para selecionar cada valor. Máscaras e filtros preservam as escolhas. Os [documentos](../fixtures/documents-v1.json) e [cenários](../fixtures/suites-v1.json) de 0, 42 e 4294967295 têm referências fixas.

## Fontes e limites

- As 27 capitais e UFs seguem o [mapa do IBGE](https://geoftp.ibge.gov.br/cartas_e_mapas/mapas_do_brasil/politico/brasil_politico5000k_2023.pdf). As referências de DDD estão na [tabela da Anatel](https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?documentoPath=344143.pdf&filtro=1&numeroPublicacao=344143&pub=original). O [catálogo UTF-8](../python/src/fourmocks/catalog.json) mantém ordem fixa e combinações fictícias de nomes, empresas e logradouros.
- Os documentos testam formato e dígitos verificadores. O CNPJ segue o [manual da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj/manual-dv-cnpj.pdf). CEP, RG e inscrição estadual são exemplos de formato, sem validação postal ou estadual. Endereços, telefones e números podem coincidir com dados reais. Desative entregas, chamadas e mensagens.
- A categoria Cartão usa somente [números de teste da Stripe](https://docs.stripe.com/testing). Não realize cobranças. Os IPs usam faixas de documentação [IPv4](https://www.rfc-editor.org/rfc/rfc5737) e [IPv6](https://www.rfc-editor.org/rfc/rfc3849). UUIDs simulados e previsíveis servem para testes, nunca para segredos.
- A validação é local. Falhas de rede, indisponibilidade, duplicidade ou rejeição de outro campo deixam o teste inconclusivo. O protótipo HTTP serve apenas à demonstração local.
