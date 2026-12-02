# Auditoria corrigida do backend — worktree categories-crud

Data: 11/11/2026. Base inicial: `531bf8f98496b2d312c1387ae097252def731b92`.
Local: `C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main`. Branch: `codex/categories-crud`.

## Correção do contexto anterior

A primeira auditoria usou o checkout antigo em Documents, base `56839d3`, e não descrevia o estado desta worktree. As conclusões de que categorias, livros, comércio e leitura não existiam foram descartadas. A tentativa anterior criou somente uma branch local, dois documentos e um teste: esses três arquivos foram removidos, a pasta antiga voltou a `main` e a branch vazia foi removida. Nenhum código de aplicação ou tabela foi alterado naquela tentativa.

Esta análise substitui o relatório anterior e foi refeita a partir da worktree indicada pelo usuário. A alteração preexistente em `.env.example` foi preservada, sem leitura do seu conteúdo. Conteúdo pessoal excluído pelas instruções não foi acessado.

## O que existe nesta versão

- Cadastro, login, logout, perfil, quatro papéis e bloqueio de conta inativa.
- Autores e categorias; categorias com dois níveis, unicidade de nome/slug e validação de hierarquia.
- Livros, relações N:N, capa, e-book privado, publicação e exclusão lógica.
- Catálogo público, pedidos, itens, pagamento simulado, licenças, cortesia, reembolso e biblioteca.
- Link de leitura assinado, autenticação e verificação de licença no acesso, revogação/versionamento e Range.
- Progresso de leitura, marcações privadas, avaliações, moderação e média das avaliações visíveis.
- Auditoria de catálogo, operações de comércio/licença e moderação nas transações correspondentes.
- Páginas estáticas existentes de painel e leitor, servidas pelo backend. Não foram alteradas nesta tarefa.
- Onze migrations; migrations e schema gerado foram exercitados num PostgreSQL 16.15 descartável.

Fontes: [rotas](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/start/routes.ts), [migrations](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/database/migrations/1793984400000_create_books_and_pivots_tables.ts), [comércio](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/services/commerce_service.ts), [leitura](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/services/library_service.ts).

## Correções realizadas

| Problema | Correção | Evidência |
| --- | --- | --- |
| Nome acima de 255 caracteres chegava ao PostgreSQL e produzia 500 | Validator limitado à coluna atual | Regressão HTTP reproduziu 500 antes; passou depois; limite 255 aceito |
| Cadastro não devolvia defaults de perfil/status | `role=reader` e `isActive=true` definidos explicitamente pelo servidor | Regressão HTTP compara resposta de cadastro e perfil real; tentativa de enviar admin/inativo não altera o resultado |
| Violação concorrente da unicidade de e-mail virava 500 | Traduzir somente `23505/users_email_unique` para o mesmo contrato 422 de validação | Teste unitário reproduziu 500 antes; constraint não relacionada continua propagando |
| Registro Tuyau prometia `errors`, API retornava `fields` | `validationErrorType` configurado e registro regenerado pelo framework | Typecheck aprovado; registro gerado agora descreve `code`, `message` e `fields` |
| Falha de FK da auditoria podia virar `AUTHOR_HAS_BOOKS` | Erro de domínio gerado somente no delete físico; auditoria permanece fora dessa tradução | Regressão de classificação reproduzida antes; testes reais de bloqueio de autor/pivô continuam aprovados |
| Testes destrutivos conferiam apenas NODE_ENV | Guarda também confere configuração primária resolvida e nome de banco dedicado | Testes de ambiente, banco errado, URI, connectionString e réplicas ambíguas |
| Unitários preparavam/resetavam o banco | Preparação passou para as suítes HTTP/banco | Suíte completa aprovada; execução unitária sem servidor de banco conferida separadamente |
| Variantes secretas de ambiente podiam ser incluídas em commit | Ignore `.env*`, com exceções de exemplo/teste já versionados | `git check-ignore` confirmou produção/staging/backup; exemplos preservados |

Arquivos principais: [cadastro](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/controllers/new_account_controller.ts), [validator](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/validators/user.ts), [handler](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/exceptions/handler.ts), [serviço de autores](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/app/services/author_service.ts), [bootstrap](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/tests/bootstrap.ts), [guarda de testes](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/tests/helpers/database.ts) e [gerador](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/apps/backend/adonisrc.ts).

## Relações e integridade das tabelas

Não foi identificada FK básica ausente nas onze migrations revisadas. A matriz abaixo descreve a proteção declarada e exercitada no banco descartável; não é uma inspeção do banco de desenvolvimento do usuário.

| Tabela | Referências existentes | Proteção relevante |
| --- | --- | --- |
| auth_access_tokens | tokenable_id → users.id | CASCADE ao excluir o usuário |
| audit_logs | user_id → users.id | RESTRICT; o ator do histórico não desaparece fisicamente |
| categories | parent_id → categories.id | RESTRICT; índice de pai e unicidade de slug/nome normalizado |
| author_book | author_id → authors.id; book_id → books.id | RESTRICT nas duas FKs e PK composta |
| category_book | category_id → categories.id; book_id → books.id | RESTRICT nas duas FKs e PK composta |
| orders | user_id → users.id | RESTRICT; número de pedido único |
| order_items | order_id → orders.id; book_id → books.id | RESTRICT; único livro/pedido e preço não negativo |
| licenses | user_id → users.id; book_id → books.id; order_id → orders.id | RESTRICT; único livro/usuário; consistência de origem/pedido e revogação |
| reading_progress | user_id → users.id; book_id → books.id | RESTRICT; único livro/usuário e percentual de 0 a 100 |
| annotations | user_id → users.id; book_id → books.id | RESTRICT; consistência de campos por tipo e cor |
| reviews | user_id → users.id; book_id → books.id | RESTRICT; único livro/usuário; nota 1 a 5 e motivo de ocultação |

### O que não deve ser confundido com relação faltante

- Os models usam o schema gerado e os serviços fazem consultas explícitas. Adicionar `belongsTo`/`manyToMany` não cria uma FK no banco e não é necessário para corrigir os fluxos atuais.
- `audit_logs.entity_type/entity_id` é uma referência polimórfica: o ID pode ser de autor, categoria, livro, pedido, licença ou avaliação. Vinculá-lo somente a autores seria errado e impediria manter histórico após exclusão.
- Progresso, marcações e avaliações apontam para usuário/livro. A licença ativa é verificada pelos serviços; não deve haver cascade que apague esses dados ao revogar o acesso.
- Livros usam exclusão lógica e preservam relações, compras e licenças. O bloqueio de exclusão física é compatível com esse histórico.
- As pivôs reais são `author_book` e `category_book`. Nomes diferentes no documento inicial de modelagem são dívida documental, não motivo para renomear tabelas que já estão integradas.

### Pontos de banco que merecem atenção posterior

1. **Licença de compra e pedido correspondente:** as FKs garantem que pedido, usuário e livro existem, mas não garantem isoladamente que o pedido pertence ao mesmo usuário e contém aquele livro. O serviço atual cria esses dados na mesma transação e mantém a consistência. Se houver importação, SQL manual ou outro escritor, avaliar constraints compostas/triggers e auditoria dos dados existentes antes de qualquer migration. Não foi reproduzido um caminho da API que gere esse vínculo errado.
2. **Hierarquia de categorias:** a FK garante pai existente; as regras de dois níveis/ciclos estão no serviço, com locks. Escritas que contornem o serviço podem violar a hierarquia. Não foi adicionada uma regra nova ao banco sem avaliar a compatibilidade.
3. **Publicação de livros:** presença de capa/arquivo/autores/categorias é verificada no serviço. FKs comuns não impõem essa regra entre várias tabelas. Escritas externas precisam respeitar o mesmo fluxo.
4. **Índices:** os pares únicos das pivôs começam por autor/categoria, e muitos acessos filtram por book_id. Índices por book_id, por user_id na biblioteca/progresso e por entidade/data na auditoria podem ajudar com volume, mas não há medição de gargalo nesta tarefa. Falta de índice não equivale a relação inexistente.
5. **Schema do ambiente real:** migrations aprovadas num banco novo não provam ausência de divergência em um banco já existente. Não foi conectado o banco do usuário; qualquer conferência de estrutura nele deve ser somente leitura e ter escopo próprio.

## Problemas remanescentes, separados por impacto

### Antes de expor o sistema publicamente

- Cadastro ainda não possui limitador; login usa armazenamento em memória por IP. Definir limites e estratégia por ambiente sem escolher números arbitrários nesta correção.
- CORS de produção segue sem allowlist; é restritivo, mas um frontend em outra origem precisará da configuração correta.
- Preparar criação controlada do administrador real, persistência dos arquivos, backup/restauração e implantação.

### Resiliência e concorrência

- Conta e token continuam sendo criados separadamente. Uma falha na emissão pode deixar conta criada; correção transacional exige tratar a conexão real do provider de tokens, não apenas envolver o controller em transaction.
- Aviso de homônimo/serialização ainda podem falhar depois do commit; retries de POST podem ficar ambíguos.
- Limpeza de mídia registra falhas, sem fila persistente de retentativa/reconciliação.
- Slug automático de categorias está protegido por unicidade no banco, mas colisão concorrente pode retornar conflito em vez de tentar outro sufixo.

### Pontos para a integração com o frontend

- Recursos de livro devolvem `authorIds/categoryIds`; os CRUDs administrativos exigem admin/editor. Se a loja precisar de nomes e biografias, definir metadados públicos adequados em vez de abrir os CRUDs internos.
- URLs de capa/foto são relativas, conforme o contrato atual de mesma origem. Um frontend separado deve resolvê-las pela base da API ou receber URLs absolutas por decisão de integração.
- E-mail continua sensível a caixa no cadastro/login. Mudar a política pode afetar contas preexistentes; não foi alterada silenciosamente.
- Autocadastro e logout preservam os códigos de sucesso atuais para evitar quebra de contrato.
- OpenAPI, relatórios/CSV e gestão mais completa de conta continuam pendentes conforme o escopo futuro; os módulos de comércio/leitura já existem.

## Verificação desta etapa

- RED HTTP: 2 falhas antes da correção — nome longo retornava 500; cadastro omitia os defaults na resposta.
- RED unitário: 29 aprovados e 2 falhas — unicidade retornava 500; erro da auditoria era convertido em vínculo.
- GREEN: **131/131 testes aprovados**, PostgreSQL **16.15** em diretório exclusivo `.orelha/integrity-verification/data`, porta aleatória e dados sintéticos; **11 migrations revertidas** e servidor encerrado ao final.
- **Typecheck e lint aprovados.** O typecheck inicial encontrou dois erros apenas nos testes novos; ambos foram corrigidos.
- Migration/schema: nenhum arquivo de migration foi alterado e a regeneração não produziu diff no schema.
- Graphify **0.9.102**, Python **3.12.10**: base **850 nós/1828 relações**, final **857 nós/1856 relações**; diff limitado a **13 arquivos do backend** e ambientes excluídos.
- [Revisão Graphify](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/docs/orelha/reviews/integridade-backend/review.html), [diff](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/docs/orelha/reviews/integridade-backend/changes.diff) e [plano](C:/Users/jpedr/.codex/worktrees/categories-crud/projeto_formacao_lamcos-main/docs/superpowers/plans/2026-11-11-correcoes-integridade-backend.md).
- Revisão independente e execução unitária sem banco são registradas no arquivo de verificação ao concluir a etapa.

## Limites

Não houve mudanças em frontend, estrutura das tabelas, dependências, ambientes ou banco de desenvolvimento. Não foi feito commit/push. Não foi alegado que todos os problemas possíveis foram eliminados: as correções se limitam às falhas reproduzidas e à proteção da execução de testes. O Graphify é estático e não substitui os testes nem representa integralmente middleware, transações e autorização dinâmica.
