# Verificação da etapa de usuários e avatares

Data: 2026-11-11. Base: `2eb5a1944614d9ab43e901594bcdcf7ddc20807f`.
Worktree: `categories-crud`, branch `codex/categories-crud`. Alterações ainda sem commit/push.

## Evidências executadas

- Runner: `node .orelha/users-verification/run.mjs full`. PostgreSQL exclusivo `livraria_users_test`, credenciais sintéticas, portas loopback temporárias, sem usar o banco do usuário. Aplicação e reversão das 12 migrations no ambiente descartável. **147 testes aprovados**, dos quais 16 cenários novos de usuários/avatares.
- Log final: `.orelha/users-verification/logs/1794425344066-full-4-tests.log` (local/ignorado pelo Git).
- `node .orelha/users-verification/run.mjs checks`: TypeScript `tsc --noEmit` aprovado. Log `1794425465798-checks-4-typecheck.log`.
- `npm run lint`, dentro de `apps/backend`: aprovado (exit 0).
- `git diff --check` nas alterações rastreadas, excluindo ambiente do usuário e relatórios gerados: aprovado. Arquivos novos de código/teste/migration conferidos também para espaços finais. Revisão do diff de login, modelo, rotas e schema, além dos novos serviços/controllers/validators.
- O PostgreSQL de testes foi encerrado; `postmaster.pid` ausente.

## Revisão independente e correção

Revisão do desenho sem ambiguidade bloqueadora. Revisão final independente identificou um P1: login mantinha uma conexão ocupada pela transação enquanto o provider tentava obter outra para o token, podendo esgotar o pool.

Regressão reproduzida antes da correção: com pool de uma conexão, dois logins retornavam 500 em vez de 200; 15 testes aprovados e 1 falhou (`1794425160865-users-4-tests.log`). Correção: provider por transação usando a mesma conexão, opções e validade de 7 dias, sem mutação global. A suíte completa de 147 testes passou depois da correção. Não houve uma segunda rodada independente; o achado foi fechado por reprodução, correção e regressão automatizada.

Também houve RED/GREEN inicial para rotas ausentes e para login pendente após inativação. Cobertura inclui autorização dos quatro perfis, concorrência administrativa, preservação de pedidos/licenças, revogação de tokens, unicidade, rollback de auditoria, acesso privado ao avatar e compensação de arquivos.

## Graphify real

```powershell
.orelha/graphify-venv/Scripts/python.exe tools/orelha/review_graphs.py usuarios-avatares --base 2eb5a1944614d9ab43e901594bcdcf7ddc20807f --scope apps/backend
```

Comando aprovado (exit 0), extração AST local com backend de linguagem desativado. Foram gerados `review.html`, `graph.html`, `callflow.html`, `delta.json`, `changes.diff`, resumo e ambiente. O HTML integrado foi lido e todos os destinos locais de navegação foram conferidos; contém os novos controllers, serviço, validator e provider no grafo. Nenhuma inspeção interativa no navegador foi alegada.

Os `source_file` dos nós/relações foram conferidos: sem ambientes, `.obsidian`, `.orelha`, dependências ou uploads. Graphify é estático: chamadas dinâmicas de middleware/IoC e testes sem símbolos podem não aparecer; o grafo não substitui a suíte e o diff. A parte interativa pode precisar de CDN/internet.

## Limites e próxima ação local

A migration `1794427200000_add_avatar_to_users_table.ts` ainda precisa ser executada pelo desenvolvedor no seu ambiente com `node ace migration:run`, dentro de `apps/backend` da worktree correta. Não foi aplicada ao banco do usuário.

O avatar verifica assinatura do formato, extensão e tamanho, sem decodificação completa/reprocessamento. Falha de limpeza de storage pode deixar arquivo órfão e é registrada. Avatares são privados: o futuro frontend precisa enviar Bearer ao carregá-los.

Não foram implementados seeders de livros/pedidos, S3/MinIO, relatórios/dashboard ou frontend. A alteração preexistente em `.env.example` foi preservada e excluída da revisão. Guia: `docs/15-gestao-usuarios-avatares.md`.
