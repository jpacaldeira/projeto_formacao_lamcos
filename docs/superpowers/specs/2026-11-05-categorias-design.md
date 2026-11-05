# Desenho — CRUD de categorias

Status: desenho aprovado pelo usuário em 2026-11-05. Nenhuma alteração no backend foi iniciada; o plano de implementação está em `docs/superpowers/plans/2026-11-05-categorias-plan.md`.

## Intenção

Implementar o CRUD de categorias como a próxima etapa da API da livraria e como exercício das camadas que já existem no CRUD de autores. O escopo é o backend AdonisJS; livros, telas e outras áreas do roadmap ficam para etapas próprias.

## Estado atual e requisitos observados

- O backend usa AdonisJS 7, Lucid, VineJS, PostgreSQL e rotas sob `/api/v1`.
- O CRUD de autores separa migration, model, validator, controller, service e transformer. As rotas do catálogo exigem autenticação e o middleware `catalog`, que permite `admin` e `editor`. Escritas são auditadas na mesma transação.
- Ainda não há tabela, model, controller ou rotas de categorias; também não existem livros nem a pivô `book_category`.
- O documento `docs/02-entidades-para-o-diagrama.md` define `categories` com `id`, `name` único, `slug` único, `description`, `parent_id` opcional e `display_order`. A regra é no máximo dois níveis, sem autorreferência direta, e exclusão bloqueada quando houver subcategorias ou livros.
- O diagrama não lista `created_at` nem `updated_at` para categorias. O usuário escolheu seguir o diagrama sem essas colunas; o histórico ficará em `audit_logs`.

## Objetivos

- Disponibilizar criar, listar, consultar, editar e excluir categorias em `/api/v1/categories`.
- Preservar a organização e o contrato de resposta do CRUD de autores sempre que compatíveis com as regras de categoria.
- Aplicar unicidade real no PostgreSQL, validar a hierarquia dentro de transações e registrar criação, edição e exclusão na auditoria.
- Produzir uma revisão Git e Graphify que compare a etapa de categorias com o estado atual do harness, sem atribuir mudanças preexistentes do Orelha a esta etapa.
- Explicar os arquivos e os comandos de migração em português, sem aplicar a migration ao banco automaticamente.

## Fora do escopo

- Livros, `book_category`, associação de livros a categorias, páginas web/mobile e endpoints de árvore aninhada.
- Reordenar categorias em lote ou criar múltiplas categorias numa operação.
- Adicionar timestamps ou outros índices de consulta além do índice da relação pai/filho e das estruturas únicas exigidas.
- Commit, push ou execução da migration contra o banco do usuário.

## Abordagens consideradas

1. **Repetir a estrutura do CRUD de autores — escolhida pelo usuário.** Manter as camadas separadas e colocar hierarquia, transação e auditoria no service. Favorece consistência e facilita estudar o fluxo existente.
2. **Concentrar as regras no controller.** Reduz a quantidade de arquivos, mas mistura HTTP, persistência, integridade e auditoria no controller; não segue a organização já usada no projeto.

Para a listagem, também foi escolhida uma coleção plana paginada. Uma resposta de árvore aninhada poderia facilitar um futuro menu, mas mistura apresentação com o CRUD e exigiria definir comportamento adicional de paginação.

## Decisões confirmadas pelo usuário

- Repetir o padrão em camadas de autores.
- Na criação, gerar um slug do nome quando o cliente não enviar um; aceitar slug manual.
- Ao renomear, preservar o slug atual se um novo slug não for explicitamente enviado.
- Listar em páginas planas, incluindo `parentId` na resposta.
- Tratar nomes como únicos sem diferenciar maiúsculas/minúsculas.
- Não adicionar `createdAt` e `updatedAt`.

## Desenho proposto

### Persistência e modelo

- Criar `categories` com chave `id` serial, `name` varchar(255), `slug` varchar(255), `description` text nullable, `parent_id` integer nullable e `display_order` integer não negativo com default `0`.
- Criar uma FK autorreferente de `parent_id` para `categories.id`, explicitamente com `ON DELETE RESTRICT`.
- Garantir nome único ignorando caixa por índice único de expressão em `LOWER(name)`. O validator remove espaços nas pontas antes de gravar. Garantir slug único com constraint única. Não adicionar índice para `display_order`.
- Adicionar índice B-tree em `parent_id` para localizar filhos e aplicar a regra de exclusão/hierarquia.
- Como `database/schema.ts` é gerado pelo Lucid após `node ace migration:run`, o model seguirá o padrão de `AuthorSchema`. A migration será criada, mas sua execução no banco fica para o usuário.

### Slug

- O slug automático será minúsculo, sem diacríticos, com palavras separadas por hífens e caracteres fora de `[a-z0-9-]` removidos.
- Se dois nomes diferentes resultarem no mesmo slug automático, gerar um sufixo estável (`-2`, `-3`, ...). Slug manual deve seguir o mesmo formato e não pode duplicar outro registro.
- Em edição, mudar o slug somente quando o campo `slug` for enviado explicitamente.

### Hierarquia e exclusão

- Raízes têm `parentId = null`; uma categoria filha só pode apontar para uma raiz.
- Rejeitar pai inexistente, autorreferência, pai que já seja filho e qualquer mudança que coloque uma raiz com filhos abaixo de outro pai. Assim, não há caminho para ciclos ou três níveis.
- A edição e a criação usam transação e lock das categorias envolvidas para validar a hierarquia junto da gravação.
- Recusar a exclusão de uma categoria com filhos com HTTP 409. A FK também impede exclusões concorrentes que violem essa regra.
- A proteção contra livros vinculados será concluída quando a etapa de livros criar `book_category` com FK `ON DELETE RESTRICT`. A exclusão de categoria mapeará uma violação de FK para HTTP 409, preservando essa regra futura; o teste real desse vínculo depende da pivô ainda não existente.

### API

- Agrupar as cinco rotas de recurso sob autenticação e `catalog()` como em autores; somente `admin` e `editor` acessam também a leitura.
- `GET /api/v1/categories`: validar `page`, `perPage` (máximo 100) e `search`; pesquisar nome/slug e ordenar por `display_order`, nome e `id`; retornar paginação no envelope atual.
- `GET /api/v1/categories/:id`: retornar 404 com código `CATEGORY_NOT_FOUND` se não existir.
- `POST`: exigir nome; receber slug opcional/manual, `description` opcional/nula, `parentId` opcional/nulo e `displayOrder` opcional, inteiro não negativo.
- `PATCH`: aceitar os mesmos campos opcionalmente, exigir ao menos um campo e preservar slug se omitido.
- `DELETE`: retornar 204 quando remover; retornar 409 quando houver filhos ou quando uma FK futura bloquear por livros.
- Respostas usam camelCase no JSON e transformer para não expor formato interno do banco. Duplicidades únicas retornam conflito HTTP 409 com código identificável.

### Fluxo e auditoria

- Controller valida entrada e parâmetros, delega regras de negócio ao service e transforma a resposta.
- Service executa criação, edição e exclusão com Lucid em uma transação; `recordAudit` grava ator, ação, tipo `categories`, id e valores anteriores/novos antes do commit.
- A auditoria de leitura não será adicionada.

### Revisão Graphify desta etapa

O HEAD é `56839d3`, mas o harness Orelha ainda tem arquivos locais não commitados. Antes de editar o backend, primeiro adicionar `tools/orelha/review_graphs.py` a `.graphifyignore`; depois gerar um grafo-base real da árvore de trabalho atual em `.orelha/stages/categorias/base/graphify-out/graph.json`, usando as exclusões do projeto e `GRAPHIFY_BACKEND=none`. Assim, tanto o grafo-base quanto o final deixam a ferramenta de revisão fora da comparação estrutural.

Estender `tools/orelha/review_graphs.py` com `--base-graph <arquivo>` e `--scope apps/backend`: o commit `56839d3` continua sendo a base do diff Git, enquanto `--base-graph` fornece o estado estrutural inicial sem as mudanças preexistentes do harness. O relatório deve guardar uma cópia `base-graph.json`, indicar o caminho e a natureza desse snapshot e listar/diffar apenas arquivos do escopo informado. Isso permite uma revisão fiel da etapa sem criar commit no repositório.

## Verificações e limitações

- Conferir migration, camadas, rotas, permissões, regras de hierarquia, códigos de conflito e conteúdo da auditoria por revisão do diff.
- Gerar revisão Graphify real a partir do grafo-base citado e registrar os arquivos de backend, o diff Git e o delta estrutural.
- Não executar `node ace migration:run` automaticamente. Depois da implementação, o usuário precisará executar a migration no ambiente escolhido para criar a tabela e atualizar `database/schema.ts` antes de rodar o typecheck.
- O Graphify não comprova sozinho regras transacionais nem middleware dinâmico do Adonis; o relatório deve indicar o que veio da extração estática e o que foi conferido no código.

## Aprovação

Revisão independente do desenho: não restaram dúvidas bloqueadoras. A ordem da captura Graphify foi ajustada para excluir a ferramenta antes de salvar o grafo-base.

Desenho aprovado pelo usuário em 2026-11-05. O plano ainda precisa ser revisado antes da execução.
