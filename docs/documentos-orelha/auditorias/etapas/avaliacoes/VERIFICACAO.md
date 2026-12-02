# Verificação — avaliações

Base `38d8b5f14502d62ee7d759fe21e36a53060ab5fd`, worktree
`codex/categories-crud`. Sem commit/push e sem atualização da main nesta etapa.

## Escopo e evidência

Avaliação própria por leitor/livro, nota1..5, comentário opcional1000, licença ativa
para criar/editar, consulta/remoção do próprio conteúdo inclusive após revogação.
Moderação admin/support, motivo e auditoria; média apenas das visíveis na mesma
transação; consulta pública sem dados pessoais/motivos. Migration, enum persistente,
schema real, camadas, tipos, HTTP e guia em `docs/11-avaliacoes.md`.

- PostgreSQL **16.15** isolado, credenciais/porta/chave sintéticas; `.env` e banco
  de desenvolvimento não utilizados. Sem dependências novas.
- RED: **4 testes falharam** por rotas ausentes, log1794246147865-reviews-4-tests.log.
- GREEN focused: **4/4 passaram**, log1794246267099-reviews-4-tests.log.
- Acrescentados três testes de concorrência/duplicata/média, rollback da moderação
  por falha de auditoria e paginação/constraints reais.
- Suíte inicial:98/99, um teste antigo exigia ausência de averageRating na resposta.
  Atualizado para exigir null no livro sem avaliações e manter a verificação de que
  o cliente não grava a média. A proteção do payload de livros foi preservada.
- Build: passou, exit0, cache SWC nativo fora do sandbox do Windows.
- Revisão independente estática: **sem achados acionáveis**, cobrindo autorização,
  payload, média/rollback/concorrência/locks com comércio, dados públicos e paginação.
  O revisor não executou testes nem alterou arquivos.

- Suíte final: **99/99 passaram**, incluindo **7 testes novos**.
  Log local ignorado: `.orelha/books-verification/logs/1794246506945-full-4-tests.log`.
  As **11 migrations** foram aplicadas/revertidas e o PostgreSQL encerrado ao fim.
- Typecheck e lint finais: passaram, exit0. Build passou após ajustes de testes.
- Graphify **0.9.102**, Python **3.12.10**, extração estática local: base
  **715 nós/1483 relações**, final **770 nós/1626 relações**, delta55 nós/143 relações.
  **7 links locais e22 arquivos no diff** validados, enum persistente conferido,
  sem caminhos privados. `git diff --check` passou.
- Artefatos `review.html`, `graph.html`, `callflow.html`, JSONs e diff validados no
  disco. Sem inspeção visual interativa no navegador.

## Limites e decisões

- API e exemplos HTTP, sem UI. Frontend futuro deve tratar comentários como texto.
- Somente reader avalia, conforme seção3.8 do enunciado. Licença de perfil interno
  não concede capacidade de avaliar; admin/support moderam sem escrever pelo leitor.
- Média considera apenas visíveis, null sem notas; revogação não remove avaliações
  existentes. Autor pode retirar comentário mesmo sem licença, mas não editar.
- Editar oculta não remove a ocultação. Motivos não aparecem na listagem pública.
- Média e moderação auditada são atômicas; locks serializam mutações por livro.
- Timestamps UTC/milissegundos, sem sincronização offline por relógio de cliente.
- `.env.example` tinha mudança local preexistente; foi preservado. `.env*`,
  `.obsidian/`, dados privados/testes e dependências ficam fora da revisão.
- Graphify é estático; o fluxo dinâmico de middleware/Adonis deve ser confirmado
  em rotas e código. Bibliotecas interativas do HTML são carregadas por CDN.
