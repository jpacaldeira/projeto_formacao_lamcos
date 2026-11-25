# Marcações, destaques e notas

A API permite que cada leitor guarde várias marcações particulares em seus livros
licenciados. `bookmark` é um marcador de posição; `highlight` é um destaque de
trecho. Ambos aceitam uma nota opcional e uma cor.

No leitor web, selecione um trecho de um livro da biblioteca e abra **Notas e
marcadores**. Use **Salvar destaque** para guardar a seleção. O campo **Nota
opcional** pode ficar em branco. Ao reabrir o livro, os destaques aparecem no
texto. PDFs escaneados sem camada de texto permitem marcadores de página.

Para um trecho de PDF, o leitor usa posições como `page:3:text:12`, com a página
e o deslocamento no texto. Marcações antigas em `page:3` continuam apontando
para a página. No EPUB, o leitor usa localizadores CFI para o trecho.

## Preparar o banco

Depois de receber esta implementação na branch do Codespaces, pare a API com
`Ctrl+C` e execute no backend:

```bash
cd /workspaces/projeto_formacao_lamcos/apps/backend
node ./ace.js migration:run
npm run dev
```

A migration `1794250800000_create_annotations_table.ts` cria `annotations` e o Lucid
gera `AnnotationSchema` em `database/schema.ts`. Não é necessário recriar o banco,
reverter migrations, alterar o `.env` ou instalar dependências. O override de
`database/schema_rules.ts` mantém `type` como `'bookmark' | 'highlight'` ao regenerar.

## Rotas

Todas têm o prefixo `/api/v1/library/:bookId` e exigem token e licença própria ativa.

| Método | Sufixo | Resposta |
|---|---|---|
| GET | `/annotations` | 200, lista própria paginada |
| POST | `/annotations` | 201, marcação criada |
| GET | `/annotations/:id` | 200, marcação própria desse livro |
| PUT/PATCH | `/annotations/:id` | 200, marcação atualizada |
| DELETE | `/annotations/:id` | 204, exclusão física |

Index aceita `page` (padrão 1), `perPage` (padrão 20, máximo 100) e `type`
(`bookmark`/`highlight`). Retorna `data` e `metadata`, em ordem de ID decrescente.
Os links de paginação preservam filtro e tamanho da página. Sem registros,
`data` é uma lista vazia, com status 200.

Exemplo de resposta de um marcador:

```json
{
  "data": {
    "id": 1,
    "userId": 4,
    "bookId": 2,
    "type": "bookmark",
    "startPosition": "12",
    "endPosition": null,
    "highlightedText": null,
    "note": "Reler depois",
    "color": "#FACC15",
    "createdAt": "2026-11-09T18:00:00.123Z",
    "updatedAt": "2026-11-09T18:00:00.123Z"
  }
}
```

## Dados e validação

POST exige `type`, `startPosition` e `color`.

- `startPosition`: texto aparado de 1 a 2048 caracteres.
- `endPosition`: texto aparado de 1 a 2048 caracteres, obrigatório no destaque e
  nulo/omitido no marcador.
- `highlightedText`: texto aparado de 1 a 10000 caracteres, obrigatório no destaque e
  nulo/omitido no marcador.
- `note`: texto aparado de 1 a 2000 caracteres, opcional; `null` remove a nota.
- `color`: hexadecimal de seis dígitos com `#`, por exemplo `#FACC15` ou `#aabbcc`.
  Não é um fragmento de CSS nem uma paleta fechada de nomes.

As posições são textos opacos, como no progresso. A API não verifica se a página
ou o CFI existe no EPUB/PDF, nem ordena posições ou confirma se o trecho informado
corresponde ao arquivo. O futuro leitor será responsável por produzir/resolver
essas localizações e renderizar o conteúdo como texto de forma segura.

PUT e PATCH aceitam atualização parcial, seguindo o padrão dos CRUDs existentes.
Campos omitidos são preservados; campos nullable aceitam `null`. A API valida o
resultado da mescla antes de salvar. Por exemplo, retirar `endPosition` de um
destaque retorna 422. Para converter um destaque em marcador, envie os campos juntos:

```json
{"type":"bookmark","endPosition":null,"highlightedText":null}
```

Corpo vazio ou contendo somente campos desconhecidos retorna 422
`EMPTY_ANNOTATION_UPDATE`. `type`, `startPosition` e `color` não aceitam `null`.
Erros de campos retornam 422 `VALIDATION_ERROR`; incoerência por tipo retorna
`ANNOTATION_HIGHLIGHT_REQUIRED` ou `ANNOTATION_BOOKMARK_FIELDS`, também 422.

O banco mantém CHECKs de tipo, posição inicial não vazia, cor e coerência entre
tipo/final/trecho, além de FKs RESTRICT. O índice composto `(book_id,user_id)`
facilita consultas, mas **não é unique**: várias marcações no mesmo livro e
posição são permitidas. Repetir POST cria outra marcação; use PUT/PATCH para editar.

## Privacidade, licença e sincronização

Usuário vem do token, livro vem da rota e datas vêm do servidor. `userId`, `bookId`,
`id`, `createdAt` e `updatedAt` enviados no corpo não trocam identidade ou recurso.
Todas as consultas/mutações filtram usuário, livro e, quando aplicável, ID.
Nem administrador, editor ou atendimento recebem acesso a marcações de outra conta.
Contas internas com licença própria podem gerenciar suas próprias marcações.

Sem token: 401. Conta inativa: 403. Livro sem licença ativa: 404
`LIBRARY_BOOK_NOT_FOUND`. Marcação ausente, alheia ou de outro livro: 404
`ANNOTATION_NOT_FOUND`. Duas contas com licença para o mesmo livro veem listas
independentes; os IDs da outra pessoa continuam retornando 404. Dois tokens da
mesma conta identificam o mesmo leitor; compare `data.id` em `/api/v1/account/profile`.

Livro indisponível/excluído logicamente e arquivo ausente não bloqueiam a anotação
de quem mantém licença. Revogação/reembolso bloqueia todas as operações sem apagar
registros; nova licença ativa recupera os dados. DELETE é físico, só para o dono
com licença ativa; depois dele, consulta/edição/exclusão daquele ID retorna 404.

Em conflitos, a última gravação processada no servidor prevalece. O serviço
serializa mutações pelo dono (`FOR NO KEY UPDATE`), verifica/bloqueia a licença
(`FOR SHARE`) e bloqueia a anotação ao editar/excluir (`FOR UPDATE`). Essa ordem é
compatível com comércio/progresso e impede mutações autorizadas depois de uma
revogação concorrente confirmada. Edições parciais partem do estado atualizado
após adquirir o lock e preservam campos omitidos.

Datas usam UTC e milissegundos, em vez da precisão de segundos do SQL. Horário do
aparelho não arbitra conflitos e não há sincronização offline. Respostas usam
`Cache-Control: private, no-store`. Marcações pessoais não geram auditoria
administrativa a cada operação.

## Onde o código foi alterado

| Arquivo no backend | Responsabilidade |
|---|---|
| `database/migrations/1794250800000_create_annotations_table.ts` | Tabela, índice e constraints |
| `database/schema_rules.ts` | Enum persistente do tipo |
| `database/schema.ts` | Schema gerado pelo Lucid |
| `app/models/annotation.ts` | Model que herda o schema |
| `app/validators/annotation.ts` | Corpo, parâmetros, paginação e filtros |
| `app/services/annotation_service.ts` | Licença, privacidade, transações e regras por tipo |
| `app/controllers/annotations_controller.ts` | Ações HTTP e respostas |
| `app/transformers/annotation_transformer.ts` | Campos retornados e datas UTC |
| `start/routes.ts` | Rotas autenticadas; PATCH possui nome próprio |
| `.adonisjs/` | Tipos e registros gerados pelas rotas/controller |
| `tests/functional/annotations.spec.ts` | Testes HTTP, concorrência e integridade |
| `annotations.http` | Exemplos para executar manualmente |

Guias/índices: este documento, README da raiz, índice do Orelha e revisão desta etapa.

## Testar

Use `apps/backend/annotations.http`, preencha os tokens e escolha um livro da
própria biblioteca. Não use valores reais de token em commits.

1. Liste antes de criar: 200 e `data:[]`. Crie marcador e destaque: 201; guarde cada
   `data.id`. É permitido ter vários registros para o mesmo livro.
2. Consulte um ID próprio: 200. Edite nota/cor e confira que posição/tipo foram
   preservados. Limpe a nota com `null`.
3. Crie destaque sem trecho/final ou envie cor inválida: 422, sem gravar.
4. Use token de **outra conta**: sem licença para o livro, 404. Com licença própria,
   a lista retorna 200 com os dados dela, mas consultar/editar/excluir um ID seu
   continua retornando 404.
5. Exclua uma marcação própria: 204; consulte novamente: 404.
6. Revogue a cortesia ou reembolse a compra via `commerce.http`: todas as rotas
   passam a 404 sem apagar registros. Reativar a licença recupera os remanescentes.

Os testes automatizados exigem banco separado, nunca o banco de desenvolvimento.
Resultados e limites em `docs/orelha/reviews/anotacoes/VERIFICACAO.md`.

