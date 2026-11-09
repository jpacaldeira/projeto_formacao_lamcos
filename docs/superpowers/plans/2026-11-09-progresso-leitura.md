# Progresso de leitura — plano de implementação

> **For agentic workers:** usar `superpowers:executing-plans`, com execução nativa e revisão independente ao final.

**Goal:** consultar e salvar a posição do próprio leitor, com licença ativa e um registro por livro/usuário.

**Architecture:** rotas autenticadas na biblioteca, validator Vine, controller, service transacional, model Lucid/schema gerado e transformer. Reaproveitar o desenho da migration futura, corrigindo validações e integração com as licenças existentes.

**Tech Stack:** AdonisJS 7, Lucid, VineJS, PostgreSQL, Japa. Sem dependências adicionais.

**Spec:** escopo abaixo, derivado do pedido aprovado na conversa, `docs/02-entidades-para-o-diagrama.md`, SQL de 05/11 e esqueleto futuro de progresso.

## Escopo e decisões de implementação

- `GET /api/v1/library/:bookId/progress`: licença própria ativa; `200 {data:null}` antes do primeiro salvamento, senão representação do registro.
- `PUT` na mesma rota: corpo completo `{position,percentage,lastDevice}`; cria/atualiza e retorna `200 {data:...}`. Sem exclusão/listagem global.
- `position`: texto opaco, aparado, de 1 a 2048 caracteres. Ex.: `12` para página PDF, CFI para EPUB. O leitor visual futuro validará/resolverá a posição real; esta API não simula um parser de EPUB/PDF.
- `percentage`: número JSON entre 0 e 100, com até duas casas decimais. Pode diminuir para reler. `lastDevice`: texto de 1 a 50 caracteres, sem enum inventado.
- Identidade vem somente do token; `bookId` vem da rota; `id`, `userId` e `updatedAt` do corpo não são usados. Datas vêm do servidor.
- Última gravação processada no servidor prevalece (last write wins). Escritas são serializadas pelo lock `FOR NO KEY UPDATE` do dono, como no comércio, antes de verificar a licença e atualizar/criar o registro. Não há sincronização offline por relógio do cliente.
- Licença ausente/revogada: `404 LIBRARY_BOOK_NOT_FOUND`, sem revelar progresso. Usuário inativo: `403`; sem token: `401`. Todos os perfis só operam sobre a própria licença.
- Livro indisponível/excluído logicamente mantém acesso com licença, como a biblioteca. Arquivo temporariamente ausente não apaga nem bloqueia o salvamento do progresso. Revogação preserva registro, mas bloqueia leitura/escrita; nova licença ativa recupera o registro anterior.
- Migration mantém campos, unique composto e índice de livro do SQL, FKs RESTRICT e CHECK 0–100. `updated_at` usa precisão de milissegundos (3), em vez de segundos (0), para salvamentos frequentes.
- Sem auditoria administrativa a cada salvamento pessoal; sem telas, marcações, avaliações, commit ou push nesta etapa. Preservar `.env*` e `.obsidian/`.

## Review Focus

- Requisições simultâneas iniciais não duplicam o par usuário/livro; reembolso/revogação não permite um salvamento autorizado após a revogação confirmada.
- Tentativas de forjar dono, livro e horário não afetam outros registros.
- Progresso preservado para livro indisponível/excluído e após revogação/reativação.
- Limites numéricos, strings vazias, payload incompleto e parâmetros inválidos recebem 422 sem alteração parcial.
- GET e PUT usam a mesma autorização e não dependem da existência física do arquivo.

## Tarefa 1 — API de progresso

**Files:** `tests/functional/reading_progress.spec.ts`; `database/migrations/1794240000000_create_reading_progress_table.ts`; `database/schema.ts`; `app/{models,validators,controllers,services,transformers}/reading_progress*.ts`; `start/routes.ts`.

**Interfaces:** service `show(userId,bookId)` e `save(userId,bookId,{position,percentage,lastDevice})`; model herda `ReadingProgressSchema`; transformer retorna `id,userId,bookId,position,percentage` numérico, `lastDevice,updatedAt` ISO.

- [x] Escrever testes HTTP para primeiro acesso, salvar/reler/atualizar, voltar percentual, isolamento, licença, concorrência e validações; rodar antes da implementação e observar 404 por rotas ausentes.
- [x] Integrar migration, regenerar schema em PostgreSQL isolado, implementar camadas/rotas e executar testes até passar.
- [x] Conferir CHECK, unique composto e rollback da migration em banco isolado; executar suíte completa, typecheck, lint e build.

## Tarefa 2 — entrega e revisão

**Files:** `apps/backend/reading_progress.http`; `docs/09-progresso-leitura.md`; `README.md`; `docs/orelha/README.md`; `docs/orelha/reviews/progresso-leitura/`.

- [x] Documentar configuração, contratos, exemplos e limites (posição opaca, relógio do servidor, sem leitor visual).
- [x] Revisão independente do diff desde `a32f056`; corrigir problemas materiais e verificar correções.
- [x] Gerar Graphify real da etapa, validar artefatos/links e conferir Git. Relatar resultados sem commit/push.
