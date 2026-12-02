# Pedidos, licenças e biblioteca

Esta etapa fecha a API de aquisição/acesso para permitir implementar progresso e
anotações depois. O usuário escolheu exemplos HTTP e documentação; o painel atual
continua sendo o catálogo administrativo. As novas interfaces serão desenvolvidas
separadamente. Não é preciso alterar o `.env` nem instalar pacotes novos.

## Preparar o banco de desenvolvimento

Após receber os arquivos, executar no backend do Codespace, com PostgreSQL rodando:

```bash
cd /workspaces/projeto_formacao_lamcos/apps/backend
node ./ace.js migration:run
node ./ace.js db:seed
npm run dev
```

A nova migration `1794070800000_create_orders_and_licenses_tables.ts` cria `orders`,
`order_items` e `licenses`. Não apaga dados existentes. Os schemas/modelos usam
Lucid; `database/schema_rules.ts` preserva os enums ao gerar `database/schema.ts`.

O seeder preserva usuários/senhas existentes. Os usuários demonstrativos são
`reader@livraria.test`, `admin@livraria.test` e `support@livraria.test`, com senha
inicial `DevAutores123!`, quando criados pelo seeder. O login retorna `data.token`
e `data.user.id`. Cada pessoa usa seu próprio token.

Antes da compra, cadastre/publique um livro pelo painel existente: capa e e-book,
autor e categoria são necessários. Os IDs dos exemplos são placeholders; substitua
pelos retornados pela sua API. As três novas tabelas começam vazias.

## Rotas e permissões

| Método | Rota `/api/v1/...` | Acesso e função |
|---|---|---|
| GET | `catalog/books` | Público; publicados, busca por título/autor, categoria/autor e preço |
| GET | `catalog/books/:id` | Público; detalhe de livro disponível na loja |
| POST | `orders` | Leitor/admin; criar pedido próprio pendente |
| GET | `orders` | Leitor: próprios; atendimento/admin: todos |
| GET | `orders/:id` | Mesmo isolamento da listagem |
| POST | `orders/:id/simulate-payment` | Leitor/admin; confirmar somente pedido próprio |
| POST | `orders/:id/cancel` | Dono leitor ou atendimento/admin; somente pendente |
| POST | `orders/:id/refund` | Atendimento/admin; reembolso integral de pago, com motivo |
| GET | `licenses` | Atendimento/admin; consultar licenças e status |
| POST | `licenses/courtesy` | Admin; conceder cortesia a usuário ativo |
| POST | `licenses/:id/revoke` | Admin; revogar cortesia |
| GET | `library` | Autenticado; somente licenças próprias ativas e seus livros |
| GET | `library/:bookId` | Autenticado; livro da própria biblioteca |
| POST | `library/:bookId/access` | Emitir URL assinada de cinco minutos para o arquivo |
| GET/HEAD | `library/:bookId/file` | Token do dono + assinatura válida + licença/versões atuais |

Editor não acessa pedidos nem a consulta global de licenças. Um usuário interno que
receba uma cortesia pode acessar sua própria biblioteca; isso não concede acesso
financeiro ou a bibliotecas alheias. Mesmo administradores precisam de licença
própria para usar o endpoint de leitura. Usuários inativos são barrados pelo auth.
Atendimento/admin podem reembolsar/cancelar pedidos de usuários inativos, preservando
histórico. Uma tentativa de consultar pedido de outro leitor retorna 404.

Listagens retornam `data` e `metadata`, com `page` e `perPage` (máximo100).
Pedidos aceitam `status` e, para atendimento/admin, `userId`; leitor não pode
trocar o dono com esse filtro. Licenças aceitam `userId`, `bookId` e `status`.
Loja aceita `search`, `authorId`, `categoryId`, `minPrice` e `maxPrice` (preço efetivo,
considerando promoção). Filtros são preservados nos links de paginação.

## Pedido e simulação

Criar: `{"bookIds":[1,2],"paymentMethod":"pix"}` ou `card`. Até100 IDs numéricos
distintos, ao menos um. Não há quantidades: uma licença de cada livro por usuário.
Usuário, status, preços, total e número do pedido são calculados no servidor.
Valores informados pelo cliente para esses campos não alteram o pedido.

Somente livros publicados, não excluídos, com arquivo disponível podem ser
adquiridos. Preço promocional é usado quando presente; o snapshot fica em
`order_items.unit_price`. Soma feita em centavos inteiros, até999999,99; total
zero é aceito. Alterações posteriores do catálogo não mudam os itens do pedido.

Simular: `{"outcome":"approved"}` ou `{"outcome":"refused"}`. Esses valores
são deliberadamente controlados pelo teste, sem gateway, número de cartão, CVV,
chave Pix ou qualquer cobrança. `approved` muda pending para paid e concede todas
as licenças na mesma transação; `refused` muda para refused e não libera livros.
Recusa/cancelamento são terminais; crie novo pedido para tentar outra compra.

Repetir o mesmo resultado de pagamento ou um cancelamento já efetuado retorna o
estado atual sem duplicar efeitos. Pedidos pagos não possuem edição/DELETE;
a operação especial de reembolso é a exceção prevista no enunciado.

Não é permitido comprar livro com licença ativa, inclusive cortesia. A condição
é verificada na criação e na aprovação. Dois pedidos pendentes podem conter o
mesmo livro; se um for pago primeiro, a aprovação do outro retorna409 e ele
continua pendente, podendo ser cancelado.

## Cortesia, reembolso e histórico

Cortesia recebe `userId` e `bookId`. Reembolso recebe `reason` não vazio, até2000
caracteres; nenhum prazo máximo foi acrescentado porque o enunciado não define.
Reembolso é integral: revoga as licenças ainda ligadas ao pedido. Licenças de
compra não são revogadas individualmente pela rota de cortesia.

O par usuário/livro é único mesmo após revogação. Uma compra/cortesia posterior
reativa a linha, atualiza origem/pedido e incrementa `access_version`. Mudanças
ficam registradas em auditoria. Pedidos antigos e itens permanecem preservados.
Um reembolso antigo repetido não revoga uma nova concessão de outro pedido.

`licenses.access_version` é o único campo técnico adicional ao diagrama recebido.
Ele invalida os links antigos mesmo quando a mesma licença é reativada em seguida.
FKs usam RESTRICT; CHECKs limitam enums, preços, origem/pedido e datas de revogação.
Os índices do SQL para pedidos/itens/licenças foram mantidos.

Operações são serializadas por usuário com `FOR NO KEY UPDATE`, compatível com
as leituras de FK da auditoria. Livros são bloqueados em ordem crescente. Alteração
de pedido/licenças e auditoria confirmam ou revertem juntas.

## Acesso ao arquivo

`POST library/:bookId/access` retorna `data.url` relativo à API e `expiresIn:300`.
Monte o endereço com a mesma origem/base da API; não substitua o host pelo caminho
interno do arquivo. O GET também exige `Authorization: Bearer SEU_TOKEN`.
Copiar somente o link para uma janela do navegador não envia esse header e retorna
401; o frontend deve buscá-lo com token, podendo usar Blob/renderizador próprio.

A assinatura contém dono, licença, versão de concessão e hash da versão do arquivo,
sem expor a chave/caminho privado. Expiração, revogação, inativação ou troca do e-book
impedem novos acessos com o link antigo. Cada GET/HEAD, inclusive Range, revalida o
estado atual. `Range: bytes=0-99`, intervalos abertos e sufixos são suportados; um
intervalo inválido/múltiplo recebe416. Resposta usa `private, no-store`, `nosniff` e
Content-Disposition attachment. Nenhuma rota pública do Drive foi ativada.

Compradores continuam lendo livros indisponíveis. A exclusão lógica de um livro com licença ativa retorna `409 BOOK_HAS_ACTIVE_LICENSES`. Se um livro já estava excluído com licença ativa antes da regra, a biblioteca continua respeitando a licença. O bloqueio administrativo vale também para esses cadastros.

Durante um bloqueio, a biblioteca mantém a edição com `book.accessSuspended: true`, a licença e o progresso. A API responde `403 BOOK_ACCESS_SUSPENDED` ao criar um link ou usar um link assinado válido, inclusive em requisições Range. Bloquear e liberar preservam o pagamento. Os arquivos já baixados permanecem no dispositivo.
Arquivo removido fisicamente fica indisponível até reposição; manter os arquivos
de livros vendidos é responsabilidade da gestão do catálogo/armazenamento.
Revogação impede novos downloads; não apaga cópias já obtidas, conforme o escopo
sem DRM do enunciado. O progresso foi integrado em `docs/09-progresso-leitura.md`;
marcações e anotações foram integradas em `docs/10-anotacoes.md`.

## Testar

O fluxo passa por `start/routes.ts`, middleware `auth`/`role`, controllers e
`validators/commerce.ts`. `CommerceService` concentra as transações de pedidos e
licenças; `LibraryService` resolve o acesso e assina URLs. Os transformers de
pedidos/licenças e a representação da biblioteca controlam os campos retornados.
`CatalogController` expõe somente a consulta pública dos livros publicados.
Os models `Order`, `OrderItem` e `License` herdam os schemas gerados pelo Lucid.

Use `apps/backend/commerce.http`: login, catálogo, pedido, aprovação/recusa,
biblioteca, URL de acesso, cancelamento, cortesia e reembolso. Preencha tokens e
IDs retornados. Confirme que outro leitor não acessa o pedido e que o reembolso
remove o livro da biblioteca e bloqueia o link anterior.

A suíte usa e limpa banco de testes; nunca rode contra `livraria` de desenvolvimento.
Configure um banco separado conforme `docs/05-crud-livros.md`. Nesta implementação
as verificações foram executadas em PostgreSQL descartável, sem usar seu `.env`.
