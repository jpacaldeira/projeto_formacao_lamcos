# Referência da API Orelha

Todas as rotas das tabelas usam o prefixo `/api/v1`. No ambiente local, a URL base costuma ser `http://localhost:3333/api/v1`. O [README](../operacao/README.md#como-rodar-a-api-localmente) explica como preparar o PostgreSQL, executar as migrações e iniciar o AdonisJS.

- Nas rotas protegidas, envie `Authorization: Bearer <token>`. Os papéis do token são `reader` (leitor), `editor` (edição), `support` (atendimento) e `admin` (administração). A API também exige que a conta esteja ativa.
- Envie `Content-Type: application/json` para corpos JSON e `multipart/form-data` para uploads. Deixe o cliente HTTP gerar o `boundary` do upload.
- Uma resposta JSON normalmente contém `data`. Listagens paginadas também retornam `metadata` e aceitam `page` e `perPage`. A primeira página é `1` e o máximo por página é `100`. Respostas `204` têm corpo vazio. Nas tabelas, os resultados usam `200` salvo indicação de outro status. Rotas GET também aceitam HEAD, com corpo omitido.

## Erros

Um erro usa `code` para decisões no cliente e `message` para exibição. Quando disponíveis, os detalhes por campo ficam em `fields`.

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Confira os dados enviados.",
  "fields": [{ "field": "email", "rule": "required", "message": "O campo email é obrigatório." }]
}
```

| HTTP | Exemplos de `code` | Quando ocorre |
| --- | --- | --- |
| `400` | `INVALID_JSON`, `INVALID_CREDENTIALS`, `BAD_REQUEST` | JSON malformado, e-mail ou senha incorretos no login ou requisição inválida. |
| `401` | `UNAUTHENTICATED` | Token ausente, inválido, expirado ou revogado em uma rota protegida. |
| `403` | `FORBIDDEN`, `ACCOUNT_INACTIVE`, `EBOOK_ACCESS_DENIED` | A conta não pode executar a ação ou o link de leitura perdeu a validade. |
| `404` | `ROUTE_NOT_FOUND`, `BOOK_NOT_FOUND`, `LIBRARY_BOOK_NOT_FOUND` | Rota ou recurso inexistente ou indisponível para a conta. |
| `409` | `CONFLICT`, `BOOK_ISBN_CONFLICT` | A ação conflita com o estado do recurso. O `code` permite distinguir a regra aplicada. |
| `413` | `PAYLOAD_TOO_LARGE` | O corpo excedeu o limite do servidor HTTP. |
| `416` | `RANGE_NOT_SATISFIABLE` | O intervalo de bytes é inválido. O cabeçalho `Content-Range` informa o tamanho do arquivo. |
| `422` | `VALIDATION_ERROR`, `INVALID_BOOK_FILE`, `UNPROCESSABLE_ENTITY` | Um campo ou arquivo não passou na validação ou o corpo não pode ser processado. |
| `429` | `RATE_LIMITED` | O login excedeu cinco tentativas por IP e e-mail ou o teto de cinquenta por IP, em um minuto. Respeite `Retry-After` em segundos. |
| `5xx` | `INTERNAL_ERROR` | A API envia uma mensagem genérica. Inclua o `x-request-id` ao relatar a falha. |

Os códigos de domínio que os módulos já retornam continuam disponíveis. Use o `code` para tratar um erro específico e o status HTTP como alternativa para códigos que o cliente desconhece.

## Autenticação e perfil

| Método | Rota | Acesso | Entrada e resposta |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Público | `fullName` obrigatório, `email` normalizado em minúsculas, `password`, `passwordConfirmation`. Cria uma conta `reader` e retorna `data.user` e `data.token`. |
| POST | `/auth/login` | Público | `email`, `password`. Retorna `data.user` e `data.token`. |
| GET | `/account/profile` | Conta autenticada | Retorna o perfil da própria conta. |
| PATCH | `/account/profile` | Conta autenticada | Campos opcionais `fullName`, `email`, `favoriteBookId`, `favoriteAuthorId`, `isPublic`, `showReadCount`. Envie `currentPassword` ao mudar o e-mail. A troca de e-mail revoga os tokens da conta. Use `null` para remover um favorito. |
| POST | `/account/password` | Conta autenticada | `currentPassword`, `password`, `passwordConfirmation`. Revoga os tokens da conta e retorna `204`. |
| POST | `/account/logout` | Conta autenticada | Revoga o token usado na requisição. Retorna `message`. |
| GET | `/readers/:id` | Público | Perfil de uma conta ativa e pública com favoritos e avaliações visíveis. Exibe a contagem de leituras quando a conta permite. |
| GET | `/readers/:id/avatar` | Público | Imagem da conta ativa e pública, se existir. |

## Catálogo público

| Método | Rota | Filtros e resposta |
| --- | --- | --- |
| GET | `/catalog/books` | Paginação, `search`, filtros `authorId`, `categoryId`, `minPrice`, `maxPrice` e ordenação opcional `sort=recent`. Retorna livros publicados. |
| GET | `/catalog/books/:id` | Detalhes de um livro publicado. |
| GET | `/catalog/books/:id/reviews` | Avaliações visíveis de um livro publicado, com paginação. |
| GET | `/catalog/authors` | Autores, com `search` e paginação. |
| GET | `/catalog/categories` | Categorias, com `search` e paginação. |

## Administração do catálogo e de contas

As operações abaixo valem para cada coleção do quadro seguinte. `PUT` e `PATCH` usam o mesmo contrato de atualização parcial.

| Método | Rota | Operação |
| --- | --- | --- |
| GET | `/<coleção>` | Lista paginada. |
| POST | `/<coleção>` | Cria um recurso e retorna `201`. |
| GET | `/<coleção>/:id` | Detalha um recurso. |
| PUT, PATCH | `/<coleção>/:id` | Atualiza e retorna o recurso. |
| DELETE | `/<coleção>/:id` | Remove ou desativa conforme a regra do módulo. Retorna `204`. |

| Coleção | Acesso | Filtros além da paginação | Campos do cadastro e regras |
| --- | --- | --- | --- |
| `/authors` | `admin`, `editor` | `search` | `name` obrigatório. Opcionais `bio`, `nationality`, `birthDate` (`AAAA-MM-DD`). [Autores](04-crud-autores.md) |
| `/categories` | `admin`, `editor` | `search`, `rootOnly` | `name` obrigatório. Opcionais `slug`, `description`, `parentId`, `displayOrder`. Use `parentId` para criar subcategorias. |
| `/books` | `admin`, `editor` | `search`, `status`, `format`, `authorId`, `categoryId`, `deleted` | Obrigatórios `title`, `synopsis`, `language`, `pageCount`, `publicationYear`, `publisher`, `price`, `status`. Opcionais `isbn`, `subtitle`, `promoPrice`, `format`, `authorIds`, `categoryIds`. O status pode ser `draft`, `published` ou `unavailable`. [Regras de publicação](05-crud-livros.md#publicação-e-arquivos) |
| `/users` | `admin` | `search`, `role`, `isActive` | Cadastro com `fullName`, `email`, `password`, `passwordConfirmation` e, opcionalmente, `role`, `isActive`. A edição aceita `fullName`, `email`, `role`, `isActive`. A exclusão desativa a conta. [Usuários](15-gestao-usuarios-avatares.md) |

| Método | Rota | Acesso | Entrada e resposta |
| --- | --- | --- | --- |
| POST | `/authors/:id/photo` | `admin`, `editor` | Campo `photo` no multipart. Retorna o autor. |
| DELETE | `/authors/:id/photo` | `admin`, `editor` | Remove a foto e retorna `204`. |
| GET | `/books/upload-limits` | `admin`, `editor` | Retorna `data.ebookMaxSizeMb`. |
| POST | `/books/ebook-metadata` | `admin`, `editor` | Campo `ebook` em multipart. Analisa metadados disponíveis e sugere vínculos de autoria. Retorna a análise para revisão antes de salvar a edição. |
| POST | `/books/:id/restore` | `admin`, `editor` | Restaura um livro excluído como indisponível. Retorna o livro. |
| POST | `/books/:id/block-access` | `admin` | `reason` obrigatório. Suspende leitura e download e marca o livro como indisponível. Retorna o livro. |
| POST | `/books/:id/unblock-access` | `admin` | Remove a suspensão. A publicação continua sendo uma ação separada. Retorna o livro. |
| POST | `/books/:id/cover` | `admin`, `editor` | Campo `cover` no multipart. Retorna o livro. |
| DELETE | `/books/:id/cover` | `admin`, `editor` | Remove a capa e retorna o livro. |
| POST | `/books/:id/ebook` | `admin`, `editor` | Campo `ebook` no multipart (`pdf` ou `epub`). Retorna o livro. |
| DELETE | `/books/:id/ebook` | `admin`, `editor` | Remove o e-book e retorna o livro. |
| GET | `/users/:id/avatar` | Titular ou `admin` | Imagem da conta, se existir. |
| POST | `/users/:id/avatar` | Titular ou `admin` | Campo `avatar` no multipart. Retorna o usuário. |
| DELETE | `/users/:id/avatar` | Titular ou `admin` | Remove o avatar e retorna `204`. |

Use `deleted=true` para listar os livros excluídos. O `DELETE /books/:id` é lógico e retorna `409` com `BOOK_HAS_ACTIVE_LICENSES` quando há licenças ativas. Mudar para `unavailable` remove a edição da loja e mantém os acessos existentes.

Fotos, avatares e capas aceitam JPEG, PNG ou WebP de até 2 MB. Para e-books, consulte o limite vigente em `/books/upload-limits`. As regras de substituição e armazenamento estão nos guias de [uploads](07-upload-livros.md) e [armazenamento](18-armazenamento.md).

## Pedidos e licenças

| Método | Rota | Acesso | Entrada e resposta |
| --- | --- | --- | --- |
| GET | `/orders` | `reader`, `admin`, `support` | Paginação, `status` e `userId` para a equipe. O leitor vê os próprios pedidos. Os itens incluem `bookTitle` quando o livro é encontrado. |
| GET | `/orders/:id` | `reader`, `admin`, `support` | Pedido e itens. O leitor pode consultar os próprios pedidos. |
| POST | `/orders` | `reader`, `admin` | `bookIds`, `paymentMethod` (`card` ou `pix`), `paymentInstallments` (opcional, até 3 no cartão). Cria pedido pendente e retorna `201`. |
| POST | `/orders/:id/simulate-payment` | `reader`, `admin` | `outcome` (`approved` ou `refused`). O pedido precisa pertencer à conta do token. Uma aprovação libera as licenças. |
| POST | `/orders/:id/cancel` | `reader`, `admin`, `support` | Cancela pedido pendente. O leitor pode cancelar os próprios pedidos. |
| POST | `/orders/:id/refund` | `admin`, `support` | `reason`. Reembolsa pedido pago e revoga os acessos da compra. |
| GET | `/licenses` | `admin`, `support` | Paginação e filtros `userId`, `bookId`, `status` (`active` ou `revoked`). |
| POST | `/licenses/courtesy` | `admin` | `userId`, `bookId`. Concede cortesia e retorna `201`. |
| POST | `/licenses/:id/revoke` | `admin` | Revoga uma cortesia e retorna a licença. |

O [guia de comércio](08-pedidos-licencas-biblioteca.md) inclui um exemplo completo de compra simulada.

## Biblioteca e leitura

Estas rotas exigem autenticação. O livro tem de estar na biblioteca da conta com uma licença ativa.

| Método | Rota | Entrada e resposta |
| --- | --- | --- |
| GET | `/library` | Livros da conta, com paginação. Use `includeReviews=true` para incluir as avaliações próprias. |
| GET | `/library/:bookId` | Detalhes do livro na biblioteca. |
| POST | `/library/:bookId/access` | Retorna `url` assinada, `expiresIn` (300 segundos), `format`, `pageCount`, `serverTime` e `progress`. O EPUB móvel usa a contagem da edição como referência para o indicador do livro inteiro. |
| GET, HEAD | `/library/:bookId/file` | Use a URL assinada completa e o token da conta que pediu o link. GET retorna o arquivo completo (`200`) ou parte dele com `Range` (`206`). HEAD retorna `204` sem `Range` ou `206` com um intervalo válido. |
| GET | `/library/:bookId/progress` | Retorna o progresso ou `data: null`. |
| PUT | `/library/:bookId/progress` | `position` no formato do livro (página de PDF ou CFI de EPUB), `percentage` entre 0 e 100, `lastDevice` e `capturedAt` opcional em UTC ISO 8601 com milissegundos. |
| GET | `/library/:bookId/annotations` | Paginação e filtro `type`. |
| POST | `/library/:bookId/annotations` | `type` (`bookmark` ou `highlight`), `startPosition`, `color` (`#RRGGBB`). Opcionais `endPosition`, `highlightedText`, `note`. Retorna `201`. |
| GET | `/library/:bookId/annotations/:id` | Consulta uma anotação da conta. |
| PUT, PATCH | `/library/:bookId/annotations/:id` | Atualiza os campos da anotação própria. Aceita `capturedAt` em UTC ISO 8601 com milissegundos. Edições atrasadas recebem a versão atual. |
| DELETE | `/library/:bookId/annotations/:id` | Remove uma anotação própria e retorna `204`. |

Consulte os exemplos de [progresso](09-progresso-leitura.md), [anotações](10-anotacoes.md) e [acesso ao arquivo](08-pedidos-licencas-biblioteca.md#acesso-ao-arquivo).

## Avaliações

| Método | Rota | Acesso | Entrada e resposta |
| --- | --- | --- | --- |
| GET | `/library/:bookId/review` | `reader` | Avaliação própria ou `data: null`. |
| POST | `/library/:bookId/review` | `reader` com licença | `rating` inteiro de 1 a 5, `comment` opcional de até 1000 caracteres. Cria uma avaliação por livro e retorna `201`. |
| PATCH | `/library/:bookId/review` | `reader` com licença | Atualiza `rating` e/ou `comment`. |
| DELETE | `/library/:bookId/review` | `reader` | Remove a avaliação própria e retorna `204`. |
| GET | `/reviews` | `admin`, `support` | Paginação e filtros `bookId`, `moderationStatus` (`visible` ou `hidden`). |
| POST | `/reviews/:id/hide` | `admin`, `support` | `reason`. Oculta a avaliação e retorna seu estado atualizado. |
| POST | `/reviews/:id/restore` | `admin`, `support` | Restaura a visibilidade e retorna seu estado atualizado. |

## Relatórios

Todas estas rotas exigem `admin`. Os filtros `from` e `to` aceitam `AAAA-MM-DD` e incluem as duas datas, no horário de Brasília.

| Método | Rota | Entrada e resposta |
| --- | --- | --- |
| GET | `/reports/sales` | `from`, `to`, `categoryId`. Totais e detalhamento diário. |
| GET | `/reports/sales.csv` | Mesmos filtros de vendas. Download de CSV UTF-8. |
| GET | `/reports/best-sellers` | `from`, `to`, `categoryId`, `sort` (`quantity` ou `revenue`). Até 50 livros de pedidos pagos. |
| GET | `/reports/reading` | Leituras iniciadas ou atualizadas nos últimos 30 dias, agrupadas por livro, e total de leitores distintos. |
| GET | `/reports/ratings` | Média de avaliações visíveis por livro, com paginação. |

O [guia do painel](16-fechamento-painel.md#relatórios-da-api) explica como os relatórios calculam receita, reembolsos e períodos.

## Exemplos para testar

Os arquivos `.http` em [`apps/backend`](../../../apps/backend) cobrem [conta e avatar](../../../apps/backend/users.http), [autores](../../../apps/backend/authors.http), [livros](../../../apps/backend/books.http), [pedidos e licenças](../../../apps/backend/commerce.http), [progresso](../../../apps/backend/reading_progress.http), [anotações](../../../apps/backend/annotations.http) e [avaliações](../../../apps/backend/reviews.http). Substitua o token e os IDs pelos valores do ambiente.

## Rotas fora da API versionada

| Método | Caminho | Finalidade |
| --- | --- | --- |
| GET | `/` | Resposta de verificação do Adonis. |
| GET | `/painel`, `/painel/styles.css`, `/painel/app.js` | Interface de demonstração do backend e seus recursos. |
| GET | `/leitor`, `/leitor/styles.css`, `/leitor/app.js` | Interface de demonstração do leitor web do backend. |
| GET | `/leitor/mobile`, `/leitor/mobile.js`, `/leitor/mobile.css`, `/leitor/mobile-annotations.js` | Interface do leitor usada pelo Expo em WebView. |
| GET | `/leitor/epub-reader.js`, `/leitor/fflate.js`, `/leitor/engine/:asset`, `/leitor/pdf-assets/:group/:asset` | Recursos do leitor servidos pelo backend. |
| GET | `/uploads/authors/*`, `/uploads/book-covers/*` | Fotos de autores e capas no driver local. O driver S3 gera URLs públicas da mídia. |

Em `apps/backend`, `node ace list:routes` lista os caminhos registrados e seus métodos.
