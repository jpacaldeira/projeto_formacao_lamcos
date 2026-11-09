# Verificação de pedidos, licenças e biblioteca — 2026-11-06

Base `788c20a`, alterações locais em `codex/categories-crud`.
O usuário optou pela API e exemplos, sem novas telas nesta etapa.

## Evidências

- RED inicial: 54 testes anteriores aprovados, 6 novos falhando por endpoints 404.
  Logs locais: `.orelha/books-verification/logs/1793989392346-full-*`.
- Suíte ampliada final: **70 testes aprovados**, PostgreSQL 16.15 descartável,
  logs `1793990477252-full-*`. O cluster foi encerrado; não foi usado o banco do usuário.
- Migration nova executada e revertida junto às anteriores: 8 migrations no total.
  A primeira tentativa detectou colisão entre nomes de CHECK automático/customizado
  de licenses.origin; o CHECK de consistência passou a ter nome próprio.
- Typecheck e lint aprovados. Schema gerado do banco real com enums preservados
  em schema_rules.ts. Nenhum pacote ou variável de ambiente novo.
- Build aprovado, com arquivos do painel copiados para o backend compilado.
- Testes cobrem snapshots/centavos, valores de entrada, propriedade/perfis,
  pagamento/recusa/cancelamento, idempotência, reembolso/cortesia/reativação,
  acesso a arquivos com licença, assinatura, expiração, Range, troca de mídia,
  inativação, livros indisponíveis/excluídos e rollback por falha de auditoria.
- Concorrência HTTP exercitada: dois pedidos para o mesmo livro resultam em uma
  licença e apenas um pedido pago; duas aprovações do mesmo pedido não duplicam
  licença nem auditoria de pagamento.

## Revisão e correções verificadas

Uma revisão independente detectou risco de deadlock: FOR UPDATE no dono conflita
com KEY SHARE obtido pelas FKs de auditoria. Um teste dirigido reproduziu o
bloqueio da operação enquanto uma FK concorrente era mantida (15 aprovados e 1
falhando no teste dirigido, logs `1793990375897-commerce-*`). FOR NO KEY UPDATE
mantém a serialização sem bloquear essa FK. A suíte final inclui essa regressão.
O ciclo completo de deadlock entre duas ações administrativas foi identificado
por leitura; o teste reproduz o conflito de locks que o possibilitava.

Também foi reproduzida perda de filtros ao seguir a próxima página do catálogo
(total3 em vez2, logs `1793990270333-full-*`). Os links das quatro listagens
agora preservam filtros/perPage e o teste está aprovado.

## Limites

Pagamento é deliberadamente simulado por outcome approved/refused, sem cobrança
ou dados de cartão. Não se trata de integração de pagamento real.
Exemplos HTTP e documentação foram fornecidos; não foi executada interface visual
de loja/biblioteca. O painel existente permanece dedicado ao catálogo.

URLs são relativas à mesma API e exigem Bearer também no GET do arquivo; colar
somente a URL no navegador não autentica o usuário. O disco segue privado.
Não há DRM e a revogação não apaga cópias já baixadas.

O novo campo técnico licenses.access_version complementa o diagrama para invalidar
URLs após revogação e reativação. As regras estão em docs/08-pedidos-licencas-biblioteca.md.
Schema, source e testes compõem a revisão; .env*, uploads, dependências e .obsidian
foram excluídos dos artefatos. A alteração preexistente de .env.example foi preservada.
O Graphify é estático e não representa integralmente os locks/transações ou validação
de assinatura; o diff e as evidências de execução complementam o grafo.
