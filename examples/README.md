# Demonstração para o agente

Execute `.venv/bin/python examples/verify.py` a partir da raiz, com as duas bibliotecas instaladas e o build do Node pronto. O roteiro inicia em porta temporária, compara os seis geradores e submete os cadastros às duas versões da API. Para reproduzir visualmente, execute `.venv/bin/python examples/form.py` e abra [Testar cadastro](http://127.0.0.1:4040/cadastro).

1. Use o MCP Python e chame `generate_test_cases` com `{"field":"cpf","uf":"AL","seed":42}`. Repita com `field` igual a `cnpj`.
2. Para cada caso, comece com uma cópia nova de `base_profile`. Troque somente `profile[field]` pelo valor do caso. Selecione a aba e o caso no formulário ou envie o perfil JSON com POST para `/control` e depois `/fault`. As requisições são independentes. **Reiniciar** restaura o primeiro caso.
3. Registre servidor, modo, ID, semente, versão, política, valor gerado, valor efetivamente enviado, motivo, expectativa e resultado observado. Falhas de transporte ou de outro campo ficam inconclusivas.
4. Repita com o MCP Node. A versão de controle deve concordar nos 18 casos. Na versão **Falha no CPF**, somente `cpf.bad_checksum` diverge. O formulário aceita `77249752210`, que deveria rejeitar. Compare os dois relatórios de `build/demo.json`.

Não há máscara automática nesse formulário. As variantes mascaradas preservam a pontuação. A interface usa os exemplos congelados da semente 42. A execução automatizada solicita os dados a cada servidor via stdio. O formulário não persiste perfis, não dispara mensagens e não recebe o resultado esperado.
