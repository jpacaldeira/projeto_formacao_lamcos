# CRUD de livros

O núcleo administrativo de livros usa a API existente do AdonisJS. Administradores e editores podem cadastrar metadados, manter autores/categorias, consultar e excluir logicamente. O pacote preparado em `Documentos/alterações futuras/livros-crud` foi reaproveitado e ajustado durante a integração.

## Arquivos e fluxo

`start/routes.ts` → middlewares `auth` e `catalog` → `books_controller.ts` + validator → `book_service.ts` → model/banco e `audit_logs` na mesma transação → transformer/resposta.

- `database/migrations/1793984400000_create_books_and_pivots_tables.ts`: cria `books`, `author_book` e `category_book`, com chaves compostas, ISBN único e CHECKs para valores comerciais, páginas e ano.
- `database/schema.ts`: gerado pelo Lucid; inclui `BookSchema` e preserva as classes anteriores, incluindo `CategorySchema`. Não editar manualmente.
- `app/models/book.ts`: acesso Lucid tipado pelo schema gerado.
- `app/validators/book.ts`: entrada, paginação, filtros e IDs. As listas de relações exigem números JSON; parâmetros da URL continuam aceitando conversão de texto para número.
- `app/services/book_service.ts`: promoção, requisitos de publicação, transação, relações e exclusão lógica.
- `app/controllers/books_controller.ts`: operações HTTP, busca e tratamento de erros.
- `app/transformers/book_transformer.ts`: campos públicos do cadastro, preço como número e IDs dos vínculos; mantém caminhos de arquivos e nota derivada fora da resposta.
- `app/services/category_service.ts`: reconhece explicitamente a FK `category_book_category_id_foreign` ao bloquear exclusão.
- `books.http`: exemplos de chamadas.
- `tests/functional/books.spec.ts`: testes HTTP e de integridade em PostgreSQL.

O formato atual de categorias foi mantido: nome/slug com 255 caracteres, descrição opcional e sem timestamps. As diferenças do SQL novo nessas colunas não foram aplicadas nesta etapa.

## Rotas

Todas exigem token Bearer de `admin` ou `editor`.

| Método | Rota | Resultado |
|---|---|---|
| GET | `/api/v1/books` | Lista paginada, 200 |
| POST | `/api/v1/books` | Cria livro, 201 |
| GET | `/api/v1/books/:id` | Consulta livro, 200 ou 404 |
| PATCH/PUT | `/api/v1/books/:id` | Atualização parcial, 200 ou 404 |
| DELETE | `/api/v1/books/:id` | Exclusão lógica, 204 ou 404 |

Na criação, são obrigatórios `title`, `synopsis`, `language`, `pageCount`, `publicationYear`, `publisher`, `price` e `status`. Os demais campos graváveis são `isbn`, `subtitle`, `promoPrice`, `format`, `authorIds` e `categoryIds`.

`status` aceita `draft`, `published` ou `unavailable`; `format` aceita `epub`, `pdf` ou nulo. ISBN é opcional e único quando preenchido. Preços vão de 0 a 999999.99 e têm até duas casas decimais; o service grava DECIMAL como string de duas casas. A promoção pode ser nula e, quando presente, deve ser menor que o preço normal. Editar só `price` também considera a promoção já existente.

`authorIds` e `categoryIds` são opcionais no cadastro. No PATCH, omitir uma lista preserva seus vínculos; enviar uma lista substitui o conjunto; `[]` limpa. IDs inexistentes e listas inválidas retornam 422. Objetos extras como `id`, `averageRating`, `deletedAt`, `coverPath` e `ebookPath` são descartados.

A listagem aceita `page`, `perPage` (máximo 100), `search` (título/subtítulo/ISBN), `status`, `format`, `authorId` e `categoryId`. Ordena por título e ID; inclui IDs dos vínculos e metadados de paginação.

## Publicação e arquivos

Um livro em `published` precisa ter capa, e-book, formato e pelo menos um autor e uma categoria. A validação considera o estado final de cada PATCH, mesmo quando o status não foi enviado. Limpar os vínculos de um publicado exige também mudar seu status para `draft` ou `unavailable`.

O upload de capa/e-book está disponível nos endpoints documentados em `07-upload-livros.md` e no botão Arquivos do painel. Cadastre como `draft` ou `unavailable`, envie os arquivos e vincule autor/categoria antes de publicar. Tentativas de publicação incompleta retornam 422 com `BOOK_PUBLICATION_INCOMPLETE`. Os caminhos permanecem internos e não podem ser fornecidos pelo cliente. A resposta inclui `coverUrl` e `hasEbook`; o e-book não tem URL pública. Com arquivo enviado, seu formato é gerenciado pelo upload.

## Exclusão e auditoria

DELETE preenche `deleted_at`; as demais rotas passam a responder como se o livro não existisse. A linha, o ISBN e as pivôs são preservados. Assim, o ISBN continua reservado e os vínculos continuam impedindo a exclusão de autores e categorias. Restauração e remoção física não fazem parte desta etapa.

Create/update/delete gravam ator, ação, livro e estados dos vínculos na mesma transação. Se a auditoria falhar, todas as mudanças são revertidas. Um PATCH vazio retorna 422; ISBN repetido retorna 409.

## Preparação e testes

Os tipos de `books.status` (`draft`, `published`, `unavailable`) e `books.format`
(`epub`, `pdf` ou `null`) são definidos também em `database/schema_rules.ts`.
Assim, gerar `database/schema.ts` novamente preserva as opções permitidas no
TypeScript. A regra existente de `users.role` segue o mesmo padrão. O recurso
de resposta de livros deriva esses tipos do model, em vez de usar `string`.
Esses tipos ajudam na compilação; a validação em execução continua sendo feita
pelos validators e pelas restrições CHECK já existentes no PostgreSQL.

No ambiente de desenvolvimento, após obter estes arquivos, executar dentro de `apps/backend`:

```bash
node ./ace.js codegen
node ./ace.js migration:run
npm run typecheck
npm run lint
```

Os testes funcionais precisam de banco separado: o bootstrap migra e limpa tabelas. No Codespaces, criar `livraria_test` uma vez a partir da raiz, se ele ainda não existir:

```bash
docker compose exec postgres createdb -U livraria livraria_test
```

No arquivo local `apps/backend/.env.test`, manter as configurações de conexão do ambiente e selecionar explicitamente o banco de testes e uma porta livre para a API:

```dotenv
DB_DATABASE=livraria_test
PORT=3334
APP_URL=http://127.0.0.1:3334
SESSION_DRIVER=memory
```

Somente depois de conferir que a configuração de testes usa esse banco, rodar em `apps/backend`:

```bash
node ./ace.js test
```

Os testes cobrem permissões, filtros/paginação, descarte de campos internos, nulos, dinheiro, ISBN reservado, vínculos parciais, IDs inexistentes/mistos, requisitos de publicação, exclusão lógica, FKs, CHECKs e reversão quando a auditoria falha.

Na integração, o PostgreSQL 16 utilizado para verificação foi um cluster descartável em `.orelha`, ligado apenas a `127.0.0.1` em porta temporária. Nenhum banco do usuário foi utilizado. A ferramenta local de binários é [embedded-postgres](https://github.com/leinelissen/embedded-postgres); ela não é dependência da API.
