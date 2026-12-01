# Progresso de leitura

A API salva a posição e o percentual de leitura de um livro para o usuário
autenticado. Um par livro/usuário possui somente um registro. A interface de leitura
atual retoma página/CFI e salva automaticamente; consulte [leitura com retomada](14-leitura-retomada.md).

## Preparar no Codespaces

Depois que esta etapa estiver commitada e disponível na sua branch, pare a API
com `Ctrl+C`, atualize o checkout e, no backend, execute:

```bash
cd /workspaces/projeto_formacao_lamcos/apps/backend
node ./ace.js migration:run
npm run dev
```

A migration `1794240000000_create_reading_progress_table.ts` adiciona somente
`reading_progress`. Não recrie o banco nem reverta migrations existentes. O comando
também gera `ReadingProgressSchema` em `database/schema.ts`. Não há dependências
novas, alteração no `.env` ou necessidade de rodar o seeder novamente.

## Contrato

| Método | Rota | Comportamento |
|---|---|---|
| GET | `/api/v1/library/:bookId/progress` | Consulta somente o próprio progresso |
| PUT | `/api/v1/library/:bookId/progress` | Cria ou substitui a posição, percentual e dispositivo do próprio progresso |

Ambos exigem `Authorization: Bearer TOKEN`, conta ativa e licença própria ativa
para o livro. Administrador, editor e atendimento também precisam de licença
própria; não há uma consulta global de progressos.

Antes do primeiro salvamento, GET retorna `200 {"data":null}`. PUT retorna 200
tanto ao criar quanto ao atualizar. As respostas do recurso contêm:

```json
{
  "data": {
    "id": 1,
    "userId": 4,
    "bookId": 2,
    "position": "12",
    "percentage": 40,
    "lastDevice": "web",
    "updatedAt": "2026-11-09T16:00:00.123Z"
  }
}
```

O corpo completo de PUT possui três campos obrigatórios:

```json
{"position":"12","percentage":40,"lastDevice":"web"}
```

- `position`: texto de 1 a 2048 caracteres depois de remover espaços nas pontas.
  Para PDF, envie `"page:12"` ou o número em texto, como `"12"`, aceito por compatibilidade.
  Para EPUB, envie um CFI de posição, como `"epubcfi(/6/2[chapter1]!/4/2/1:0)"`.
  A API devolve `422 INVALID_READING_POSITION` se a estrutura for incompatível com
  o formato do livro. O leitor localiza a página ou o CFI dentro do arquivo.
- `percentage`: número JSON de 0 a 100, inclusive, com até duas casas decimais.
  `"40"`, como string, não é aceito. Retornar de 50 para 10 é permitido para reler.
- `lastDevice`: texto de 1 a 50 caracteres depois de aparar espaços. Exemplos:
  `web`, `mobile`, `tablet`. Não há uma lista fechada nem identificação confiável
  do dispositivo; é somente a informação fornecida pelo cliente.

Usuário vem do token e livro vem da rota. Enviar `userId`, `bookId`, `id` ou
`updatedAt` no corpo não troca a identidade, o livro nem o horário do registro.
GET e PUT enviam `Cache-Control: private, no-store`.

Há também o campo opcional `capturedAt`: instante UTC ISO com milissegundos,
como `2026-11-10T12:00:00.123Z`. A API rejeita datas inválidas e mais de 30 segundos
no futuro. O leitor web usa o relógio do servidor informado na abertura para
gerar esse instante quando a página muda.

## Última gravação e acesso

Com `capturedAt`, prevalece a posição capturada mais recentemente; uma requisição
antiga/duplicada que chegue depois retorna o estado atual sem sobrescrevê-lo.
Sem esse campo, mantém-se a última gravação processada pelo servidor. Não se
prioriza o maior percentual. As operações de salvamento do mesmo usuário são
serializadas na mesma ordem de locks usada em pedidos/licenças. Após aguardar uma
revogação concorrente, a gravação revalida a licença antes de salvar. A unicidade
do banco também impede dois progressos para o mesmo par livro/usuário.

`updatedAt` usa o instante `capturedAt` validado ou o horário do servidor quando
o campo é omitido, serializado em UTC e com milissegundos. O cliente visual também
serializa seus autosaves e agrupa posição, percentual e dispositivo em um único PUT.

Sem licença ativa, ambos retornam `404 LIBRARY_BOOK_NOT_FOUND`, mesmo se o livro
existir ou houver progresso antigo. Revogação/reembolso bloqueia leitura e escrita
sem apagar o registro. Reativar a licença permite recuperar o progresso anterior.
Livro indisponível/excluído logicamente continua acessível para quem mantém licença.
A existência física do e-book não é exigida para consultar/salvar a posição.

Sem token: 401. Conta inativa: 403. Parâmetro/corpo inválido: 422, sem alteração
parcial. Não existe DELETE; para reiniciar, envie posição inicial e percentual 0.
O progresso é pessoal e não gera um log de auditoria administrativa a cada gravação.

## Arquivos e fluxo

1. `start/routes.ts`: registra as duas rotas no grupo autenticado da biblioteca.
2. `app/validators/reading_progress.ts`: valida ID, posição, percentual e dispositivo.
3. `app/controllers/reading_progress_controller.ts`: usa a identidade autenticada,
   chama o serviço e formata erros/respostas.
4. `app/services/reading_progress_service.ts`: verifica licença e, em transação,
   cria/atualiza o registro com bloqueios para concorrência.
5. `app/models/reading_progress.ts`: herda o schema gerado e fixa o nome singular
   `reading_progress`, evitando a pluralização automática do Lucid.
6. `app/transformers/reading_progress_transformer.ts`: retorna percentual numérico
   e data UTC, sem depender da representação decimal do PostgreSQL.
7. `database/migrations/1794240000000_create_reading_progress_table.ts`: campos do
   diagrama, FKs RESTRICT, índice de livro, unique composto e CHECK 0–100.

## Testar manualmente

Use `apps/backend/reading_progress.http` com a extensão REST Client ou copie as
requisições para seu cliente HTTP. Escolha o `bookId` da própria biblioteca após
uma compra aprovada ou cortesia (exemplos em `commerce.http`).

1. Consulte antes do primeiro salvamento: 200 e `data:null`.
2. Salve posição `"12"`, percentual 40 e dispositivo `web`: 200.
3. Consulte novamente e confirme os campos. Atualize para outra posição e
   `mobile`; o `id` deve permanecer igual. Experimente diminuir o percentual.
4. Envie percentual 101: 422. Consulte e confirme que nada foi alterado.
5. Sem token: 401. Outro leitor sem licença: 404. Com licença própria, esse leitor
   consulta o próprio registro ou `null`, nunca o de outra pessoa.
6. Revogue a cortesia ou reembolse a compra: GET e PUT recebem 404. Uma nova
   licença ativa permite recuperar o registro anterior.

Os testes automatizados estão em `tests/functional/reading_progress.spec.ts`.
Eles exigem banco de testes separado e vazio; não execute a suíte no banco de
desenvolvimento. Veja a evidência e as limitações da etapa em
`docs/orelha/reviews/progresso-leitura/VERIFICACAO.md`.
