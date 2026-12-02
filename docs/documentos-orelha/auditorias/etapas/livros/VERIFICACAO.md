# Verificação da integração de livros

Data: 2026-11-05. Base Git: `78577b0`. Resultado ainda na árvore de trabalho da branch `codex/categories-crud`.

## Entrega

Pacote `Documentos/alterações futuras/livros-crud` reaproveitado, com integração das rotas e geração real do schema. Referência de tabelas: `drawSQL-pgsql-export-2026-11-05.sql`.

Decisões aplicadas dentro da autorização do usuário:

- Categorias mantêm seu formato implementado; os limites menores, descrição obrigatória e timestamps do SQL novo não foram aplicados. A identificação da FK da pivô foi alinhada explicitamente a `category_book_category_id_foreign`.
- A migration cria livros e duas pivôs, aplica FKs RESTRICT, ISBN único e CHECKs de preço, promoção, páginas e ano.
- As listas de vínculos aceitam apenas números JSON distintos. Strings numéricas continuam permitidas nos parâmetros de URL e filtros.
- Publicação exige caminhos de capa/e-book cadastrados internamente, formato e vínculos com autor/categoria; o estado final também é validado em PATCH. O fluxo de upload é a etapa seguinte e continua responsável por garantir os arquivos físicos.
- Soft delete preserva ISBN e pivôs; restauração e remoção física ficam para escopo posterior.
- Nenhum commit/push ou migration em banco de desenvolvimento/produção foi realizado nesta etapa.

## Resultados observados

| Verificação | Resultado |
|---|---|
| PostgreSQL 16.15 real | Cluster descartável em `.orelha`, porta local temporária |
| Baseline sem rotas | 3 testes falharam com 404 |
| Pacote integrado antes das correções | 13 testes passaram, 4 falharam |
| Correções do CRUD | 17 testes de livros passaram |
| Suíte completa `node ace test` | 40 testes passaram |
| `npm run typecheck` | Passou, saída 0 |
| `npm run lint` | Passou, saída 0 |
| Migration de livros | Criação e reversão executadas com sucesso |
| Revisão independente | Nenhum achado que exigisse correção |

Os quatro testes de regressão reproduziram: resposta 500 para IDs mistos como `[1, "1"]`, publicação sem os requisitos e gravação direta de valores inválidos sem CHECKs. Após a correção, passaram na mesma instalação PostgreSQL.

A identificação antiga de FK em categorias já retornava 409: a substring `book_category` também ocorre dentro de `category_book_category_id_foreign`. A alteração torna a intenção explícita; não foi apresentada como uma falha reproduzida.

As verificações usaram configuração de processo explícita e banco `livraria_books_test`, sem ler credenciais do usuário nem conectar ao banco do Codespaces. O servidor foi encerrado com `pg_ctl stop -w`. Os binários de [embedded-postgres](https://github.com/leinelissen/embedded-postgres) e os logs permanecem somente na pasta local ignorada `.orelha`; a API não recebeu dependências novas.

O schema foi gerado pelo Lucid a partir das tabelas reais. Inclui `BookSchema`, `CategorySchema` e as classes de schema das pivôs, mantendo as classes anteriores. Os índices/manifestos do Adonis/Tuyau também foram regenerados.

## Cobertura e limites

Os testes HTTP cobrem autenticação/permissões, cadastro, filtros/paginação, descarte de campos internos, nulos, preços/promoção, ISBN opcional/único/reservado, relações parciais, IDs inexistentes/mistos, publicação e edição de publicados, soft delete, FKs, CHECKs e reversão total quando o banco recusa a auditoria.

A revisão independente considerou fora do escopo o upload/acesso e verificação física de arquivos, restauração/exclusão física e índices adicionais dependentes de medição. São limites explícitos desta etapa, documentados em `docs/05-crud-livros.md`.

O Graphify representa dependências estáticas e não comprova sozinho regras SQL, transações ou middleware dinâmico. Confirme essas regras pelo diff e pelos testes. [Review Git/Graphify](../../../../orelha/reviews/livros/review.html), [fluxo](../../../../orelha/reviews/livros/callflow.html), [grafo](../../../../orelha/reviews/livros/graph.html) e [diff](../../../../orelha/reviews/livros/changes.diff).
