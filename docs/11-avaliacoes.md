# Avaliações e moderação

Cada leitor pode avaliar um livro com nota de 1 a 5 e comentário opcional de até
1.000 caracteres. Existe uma avaliação por usuário/livro, editável e removível pelo
autor. Atendimento e administrador podem ocultar com motivo e restaurar a
visibilidade, sem editar nota/comentário nem excluir registros de leitores.

## Preparação

Após esta etapa ser enviada à branch e recebida no Codespaces, pare a API com
`Ctrl+C` e execute:

```bash
cd /workspaces/projeto_formacao_lamcos/apps/backend
node ./ace.js migration:run
npm run dev
```

A migration `1794254400000_create_reviews_table.ts` cria `reviews`. O schema é
gerado pelo Lucid; `schema_rules.ts` preserva `moderationStatus` como
`'visible' | 'hidden'`. Não há dependência ou configuração de ambiente nova.
Não recrie o banco nem reverta migrations de desenvolvimento.

## Rotas

Prefixo `/api/v1`:

| Método | Rota | Acesso/resultado |
|---|---|---|
| GET | `catalog/books/:id/reviews` | Público, visíveis do livro publicado/não excluído |
| GET | `library/:bookId/review` | Reader, avaliação própria ou `data:null` |
| POST | `library/:bookId/review` | Reader + licença ativa, criação201 |
| PATCH | `library/:bookId/review` | Reader + licença ativa, edição200 |
| DELETE | `library/:bookId/review` | Reader, exclui a própria,204 |
| GET | `reviews` | Admin/support, listagem administrativa |
| POST | `reviews/:id/hide` | Admin/support, motivo obrigatório |
| POST | `reviews/:id/restore` | Admin/support, restaura visibilidade |

As rotas próprias e administrativas exigem token e conta ativa. Conforme o
enunciado, somente o perfil reader cadastra/edita avaliações. Perfis internos não
recebem essa capacidade por possuir uma licença. A moderação permite administrar
as avaliações, mas não escrever em nome do leitor.

Criação: `{"rating":5,"comment":"Boa leitura"}`. `rating` é número JSON inteiro,
não string; comentário é aparado, nullable e opcional. PATCH aceita um ou ambos
os campos. `comment:null` limpa; omitido preserva. Corpo vazio/sem campos
reconhecidos retorna422 `EMPTY_REVIEW_UPDATE`.

Identidade e livro vêm do token/rota, datas do servidor. Enviar `userId`, `bookId`,
`moderationStatus`, `hiddenReason`, `id` ou datas no corpo não altera esses campos.
POST duplicado retorna409 `REVIEW_ALREADY_EXISTS`, mesmo se a avaliação estiver
oculta; deve-se editar ou excluir a existente. Exclusão física retorna204 e nova
tentativa404. Outro leitor opera somente sobre a própria avaliação, nunca sobre a
do primeiro usuário.

Criar/editar exige licença ativa, mas permite livro indisponível/excluído
logicamente ou arquivo temporariamente ausente. Depois de perder a licença, o
autor ainda pode consultar e remover a avaliação anterior; não pode editar nem
criar outra sem reativar a licença. Essa decisão preserva a possibilidade de
retirar o próprio comentário. Revogação não remove avaliações existentes da média.

## Moderação, média e privacidade

Ocultar recebe `{"reason":"Motivo da ocultação"}`, aparado,1 a2000 caracteres.
Restaurar não precisa de corpo. Ambas retornam200 com a avaliação e registram
ação `update` em `audit_logs`, incluindo estados anterior e posterior. Uma
avaliação oculta continua oculta se o autor editar: apenas a moderação restaura.
Repetir moderação registra outra ação, inclusive ao atualizar o motivo.

`books.average_rating` já existia; agora é recalculado como média aritmética das
avaliações **visíveis**, com duas casas decimais. Retorna `null` quando nenhuma é
visível, distinguindo ausência de nota de uma nota zero (que não é permitida).
Representações da API de livros passam a incluir `averageRating` numérico/null,
incluindo catálogo, biblioteca e gestão. Ex.: notas5 e2 resultam em3,50; ocultar
a nota5 deixa média2; remover a última visível resulta emnull.

Criação, edição, exclusão, ocultação e restauração recalculam a média na mesma
transação. O lock do livro serializa as mutações de avaliações daquele título.
Fluxo pessoal: dono `FOR NO KEY UPDATE` → livro `FOR UPDATE` → licença `FOR SHARE`
(quando exigida) → avaliação `FOR UPDATE`. Moderação: livro → avaliação → auditoria.
Uma falha de auditoria reverte moderação e média juntas. A ordem é compatível com
os locks de pedidos/licenças e não bloqueia o KEY SHARE das FKs da auditoria.

A listagem pública retorna `id`, `rating`, `comment`, `createdAt`, `updatedAt`
e `reader`. Para uma conta ativa com perfil público, `reader` contém
`id`, `fullName` e `avatarUrl`. A rota do avatar verifica a visibilidade do
perfil em cada acesso. Para os demais perfis, `reader` é `null` e a avaliação
continua anônima. O comentário público é renderizado como texto. A avaliação
própria usa os dados da conta autenticada.

Livro fora do catálogo público retorna 404. O autor e a equipe autorizada veem
a representação com usuário, livro, status e motivo de moderação. As respostas
das avaliações usam `Cache-Control: private, no-store`.

Listagens são paginadas (`page`, `perPage`, padrão20/máximo100), ordenadas por ID
decrescente. Staff pode filtrar por `bookId` e `moderationStatus`. Links de
paginação preservam filtros. Datas em UTC com milissegundos. Não há telas nesta
etapa: testar pela API.

## Arquivos alterados

No backend: migration `database/migrations/1794254400000_create_reviews_table.ts`,
`database/schema.ts` gerado, `database/schema_rules.ts`, `app/models/review.ts`,
`app/validators/review.ts`, `app/services/review_service.ts`,
`app/controllers/reviews_controller.ts`, `app/transformers/review_transformer.ts`,
`app/transformers/book_transformer.ts`, `start/routes.ts` e registros/tipos gerados
em `.adonisjs/`. Exemplos em `reviews.http`; testes em
`tests/functional/reviews.spec.ts`. Guias/índices e revisão Orelha completam a etapa.

## Testar manualmente

Use `apps/backend/reviews.http`, com tokens de leitor e atendimento e um livro
licenciado. Não versione tokens reais.

1. GET próprio:200 com null antes da primeira avaliação. POST nota5:201; repetir409.
2. PATCH nota4/comentário e conferir `averageRating` no livro. Nota6 ou comentário
   de1001 caracteres:422 sem alteração.
3. Outro leitor com licença cria nota2: média3. Sem licença, criação/edição404.
4. Atendimento oculta a primeira com motivo:200 e média2; listagem pública só
   contém a segunda. Leitor/editor na moderação:403. Sem motivo:422.
5. Autor edita a avaliação oculta: continua oculta. Atendimento restaura: aparece
   novamente e média recalculada.
6. Autor exclui:204. Mesmo após revogação, pode consultar/remover sua avaliação.
   A última avaliação visível excluída deixa média null.

O banco tem CHECK nota1..5, enum/status/motivo coerentes, unique composto e FKs
RESTRICT. Os testes usam banco isolado, nunca o banco de desenvolvimento. Evidência
da etapa em `docs/orelha/reviews/avaliacoes/VERIFICACAO.md`.
