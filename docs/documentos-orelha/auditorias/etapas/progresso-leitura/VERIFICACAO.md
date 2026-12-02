# Verificação — progresso de leitura

Base Git da etapa: `a32f056d4cafdb538d4daaf41fdd4ca92f629c66`.
Implementação na árvore de trabalho `codex/categories-crud`, sem commit/push.

## Escopo entregue

GET/PUT autenticados em `/api/v1/library/:bookId/progress`, licença própria ativa,
upsert de posição/percentual/dispositivo, data UTC do servidor e persistência
transacional de um registro por usuário/livro. Migration/schema/model, validator,
service, controller, transformer, rotas, tipos gerados, exemplos HTTP e guia.

O esqueleto futuro ajudou a manter os campos/índices do SQL. As camadas ainda eram
placeholders; implementação/autorizações/concorrência/testes foram integrados nesta
etapa. O model declara explicitamente a tabela singular `reading_progress`.
O schema foi gerado pelo Lucid a partir da migration, sem edição manual.

## Evidência executada

- PostgreSQL nativo **16.15**, banco isolado de testes, host/porta/chave sintéticos.
  O `.env` e o banco de desenvolvimento não foram usados nem alterados.
- RED anterior à implementação: 8 testes falharam por 404 das rotas inexistentes
  (`1794242708589-reading_progress-4-tests.log`).
- A execução intermediária detectou pluralização automática do nome da tabela;
  corrigida no model. Outra execução detectou datas UTC com representações
  `Z`/`+00:00`; o transformer agora normaliza a UTC.
- Suíte completa: **80/80 testes passaram**, incluindo os 10 desta etapa.
  Confirmação final após ajustes de estilo/tipagem dos testes: **80/80** novamente.
  Log local ignorado: `.orelha/books-verification/logs/1794243286353-full-4-tests.log`.
- Todas as **9 migrations** foram aplicadas e revertidas no banco isolado; o
  PostgreSQL foi encerrado ao fim.
- Revisão independente, somente leitura, das camadas, testes, migration e
  integração com os locks do comércio: **sem achados relevantes**. O revisor
  não executou a suíte; a execução acima foi feita pelo implementador.

Os 10 testes novos cobrem autenticação/inativação/ID inválido; consulta inicial;
criação/atualização e releitura; isolamento e tentativa de forjar identidade/livro/data;
payload e limites; percentuais 0/100; posição textual; livro indisponível/excluído e
arquivo ausente; revogação/reativação; perfis internos; seis primeiras gravações
simultâneas; salvamento concorrente com revogação; CHECK, unique e FKs no PostgreSQL.

- `npm.cmd run typecheck`: passou, exit 0.
- `npm.cmd run lint`: passou, exit 0.
- `npm.cmd run build`: passou, exit 0. O SWC exigiu execução fora do sandbox devido
  às permissões do cache nativo do Windows; nenhuma dependência foi alterada.
- Graphify **0.9.102**, Python **3.12.10**, extração local de código sem backend
  de linguagem: base **637 nós/1277 relações**, final **667 nós/1359 relações**;
  delta **30 nós e 82 relações**. Artefatos em `review.html`, `graph.html`,
  `callflow.html`, `graph.json`, `delta.json` e `changes.diff`.
- Validação local de `review.html`: **7 links locais existentes**, diff com
  **20 arquivos** e sem caminhos privados/excluídos. `git diff --check` passou.
  Validados arquivos/links no disco; sem inspeção visual interativa no navegador.

## Caminho principal

`GET/PUT library/:bookId/progress` → autenticação/conta ativa → validação →
`ReadingProgressController` → `ReadingProgressService` → licença e transação →
model/schema/tabela → `ReadingProgressTransformer` → resposta privada da API.
As relações dinâmicas de middleware/roteamento devem ser confirmadas em
`start/routes.ts`; o grafo estático não substitui esse contrato nem o diff.

## Limites

- Não inclui leitor visual, tela no painel, marcações ou avaliações.
- Posição é texto opaco; não há parser de PDF/EPUB nem garantia de que uma página/CFI
  exista no arquivo. O exemplo CFI demonstra armazenamento, não renderização.
- Last write wins usa a ordem de processamento no servidor. Não compara horários
  dos aparelhos nem resolve sincronização offline. Percentual pode diminuir.
- Sem auditoria administrativa a cada salvamento pessoal. Histórico de licenças,
  compras e revogações continua na auditoria dos fluxos correspondentes.
- A precisão de `updated_at` foi ajustada para milissegundos; datas de dois
  salvamentos muito próximos podem coincidir. A decisão sobre qual gravação vence
  usa a serialização das transações, sem depender da unicidade dos timestamps.
- Locks por usuário são compatíveis com os fluxos existentes, mas serializam
  também salvamentos de livros diferentes do mesmo usuário.
- `.env.example` já tinha mudança local antes da etapa e foi preservado; `.env*`,
  `.obsidian/`, arquivos privados e dados de teste ficam fora dos relatórios.
