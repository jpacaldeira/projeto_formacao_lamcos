# Verificação — integridade do backend

Worktree: `codex/categories-crud`, base `531bf8f98496b2d312c1387ae097252def731b92`.

## Correção de local

O trabalho anterior no checkout de Documents foi desfeito: removidos os três arquivos criados naquela tentativa, branch antiga restaurada para `main` e branch local vazia removida. As alterações preexistentes foram preservadas. A análise anterior foi substituída por `docs/auditoria-backend-2026-11-11.md`, refeita nesta worktree.

## Evidências

- RED HTTP: **2/2 falharam** antes das correções (nome longo retornava 500; defaults ausentes). Log local ignorado: `.orelha/integrity-verification/logs/1794420872930-integrity-5-tests.log`.
- RED unitário: **29 passaram e 2 falharam** (500 na unicidade e conversão indevida da FK da auditoria). Log: `.orelha/integrity-verification/logs/1794420929104-unit-4-tests.log`.
- GREEN completo: **131/131 passaram**, incluindo sete testes novos. Log: `.orelha/integrity-verification/logs/1794421059056-full-4-tests.log`.
- PostgreSQL **16.15** descartável, loopback/porta aleatória, dados sintéticos, diretório exclusivo desta etapa. **11 migrations revertidas** e servidor encerrado; `postmaster.pid` ausente ao conferir.
- Nenhuma conexão com o banco de desenvolvimento; nenhum arquivo de ambiente lido ou alterado pela implementação. A mudança preexistente em `.env.example` foi preservada.
- **33/33 unitários passaram sem PostgreSQL**, com configuração sintética apontando para porta 1. Confirma que o bootstrap unitário não prepara/resetta tabelas.
- **Typecheck passou**. Primeira execução apontou dois erros nos testes novos; ambos corrigidos.
- **Lint final passou**. Houve um ajuste de formatação no teste unitário após corrigir sua anotação de tipo.
- As onze migrations e o schema foram conferidos: **sem diff em migration/schema**. FKs de catálogo, pedidos, licenças e dados pessoais de leitura já existem; não foi criada uma relação artificial em auditoria polimórfica.
- Graphify **0.9.102**, Python **3.12.10**, `--scope apps/backend`: base **850 nós/1828 relações**, final **857 nós/1856 relações**, delta **7 nós/28 relações**, **13 arquivos de backend**.
- Conferidos `review.html` e seus sete links locais; nenhum `source_file` privado no grafo. O HTML foi conferido no disco; a parte interativa não foi inspecionada num navegador.
- Revisão independente estática realizada sobre o diff e testes; parecer e limitações registrados ao final deste arquivo.

## Arquivos alterados

O [README da revisão](../../../../orelha/reviews/integridade-backend/README.md) enumera os 13 arquivos do backend e o [diff](../../../../orelha/reviews/integridade-backend/changes.diff) inclui também os três arquivos novos de testes. A auditoria e o plano estão fora do escopo estrutural do backend.

## Limites e decisões

- Não houve alteração de frontend, dependências, política de e-mail/token, migrations ou estrutura das tabelas. Sem commit/push.
- Nome continua nullable conforme o contrato anterior; apenas o limite foi alinhado à coluna.
- Cadastro continua respondendo 200 e usa os mesmos defaults de banco, agora explícitos na instância enviada ao transformer.
- A constraint específica de e-mail usa 422 para acompanhar o validator; demais erros únicos não são convertidos.
- A tradução de FK para `AUTHOR_HAS_BOOKS` ocorre somente no delete físico. Erros posteriores da auditoria propagam e causam rollback.
- A guarda usa a configuração primária resolvida e aceita nomes dedicados `livraria_test` e `livraria_<etapa>_test`; isso reduz acidentes, mas não substitui isolamento e credenciais exclusivas. URIs, connectionString e réplicas ambíguas são recusadas.
- Testes de handler/classificação usam erros de driver simulados para controlar falhas. A suíte de integração existente cobre FKs reais, bloqueio de exclusão e rollback de criação/upload. O teste novo com mock não comprova sozinho um rollback real no delete quando a auditoria falha; esse cenário específico não foi executado como integração.
- Constraints compostas para relacionar licença ao mesmo usuário/livro do pedido foram somente documentadas como defesa adicional contra escritas externas; nenhum caminho inconsistente da API foi reproduzido.
- Atomicidade conta/token, limitação do cadastro, resiliência da mídia e requisitos do futuro frontend foram documentados e adiados.
- Graphify não representa integralmente middleware, IoC, transações ou todo corpo de função. Testes e diff complementam o grafo; conteúdo privado e ambientes foram excluídos.

## Parecer independente

Revisão somente leitura: **nenhum defeito acionável identificado nas correções examinadas**. Foram conferidos cadastro/defaults, limite do nome, classificação das constraints, tipos gerados, exclusão de autores, guarda, bootstrap e os três testes novos. Confirmado que a guarda precede Ace e que a auditoria permanece fora do catch de exclusão.

O revisor não executou checks nem banco; verificou a FK de `author_book` para `authors`, mas não refez a matriz completa de relações. Destacou a limitação do mock de auditoria descrita acima. O acesso inicial via Git foi bloqueado no sandbox; a revisão efetiva foi concluída por leitura absoluta dos arquivos e do diff, sem alterações no checkout.
