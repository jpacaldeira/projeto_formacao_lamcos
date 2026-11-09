# Marcações e anotações — implementação

> **For agentic workers:** usar `superpowers:executing-plans`, execução nativa no worktree existente e revisão independente final.

**Goal:** gerenciar marcadores, destaques e notas privadas dos próprios livros licenciados.

**Architecture:** migration/schema/model Lucid, validators Vine, serviço transacional, transformer e controller com rotas na biblioteca. Reusar o padrão de autorização/locks do progresso e do comércio. Sem novos pacotes.

**Tech Stack:** AdonisJS 7, Lucid, VineJS, PostgreSQL, Japa.

**Spec:** pedido aprovado na conversa, seção 3.7 do descritivo PDF, SQL de 05/11 e esqueleto externo de anotações. Decisões técnicas abaixo completam o contrato sem reabrir a aprovação de implementar a API.

## Contrato e limites

- GET/POST `/api/v1/library/:bookId/annotations`; GET/PUT/PATCH/DELETE no sufixo `/:id`. Index paginado por `page/perPage` (20, máximo100), filtro opcional `type`, ordem ID decrescente e links preservando filtros.
- Todo acesso requer conta ativa e licença própria ativa. Dono vem somente do token. Leituras/listagens sem licença:404; ID ausente/alheio/de outro livro:404. Perfis internos não têm acesso global.
- POST: `type:bookmark|highlight`, `startPosition` (texto aparado1..2048), `color` (#RRGGBB); `endPosition` (texto1..2048), `highlightedText` (1..10000) e `note` (1..2000) opcionais/nullable.
- Bookmark exige `endPosition/highlightedText` nulos ou omitidos. Highlight exige ambos preenchidos. Nota pode existir em ambos. Cor obrigatória sem paleta fechada. Posições opacas, sem interpretar PDF/CFI ou comparar sua ordem.
- PUT/PATCH aceitam atualização parcial no padrão dos CRUDs existentes. Validar resultado completo da mescla; mudar tipo exige estado final coerente. Campos omitidos preservados; null limpa os campos nullable. Atualização vazia/sem campos reconhecidos:422.
- Pode haver várias anotações no mesmo par livro/usuário, inclusive na mesma posição. Nenhum unique composto. DELETE físico,204, e nova tentativa404. Licença revogada preserva dados, bloqueia todas as operações, reativação recupera.
- Livro indisponível/excluído logicamente ou arquivo ausente não bloqueia quem mantém licença. Sem auditoria administrativa por anotação privada.
- Última gravação processada pelo servidor prevalece; datas UTC do servidor, milissegundos. Sem relógio do cliente/sincronização offline ou idempotência de criação; reenviar POST cria outra anotação.
- FK RESTRICT, índice composto do SQL, CHECKs de tipo, cor e coerência por tipo. Tipos do schema gerados com override persistente para `type`.
- Sem telas, avaliações, commit/push nesta etapa. Preservar `.env*` e `.obsidian/`.

## Review Focus

Isolamento mesmo com licença para o mesmo livro; ID de outro livro; bypass por payload; update parcial/type switch/null; revogação concorrente; paginação filtrada; múltiplas anotações e DELETE físico; preservação após softdelete/regrant; tipo gerado persiste ao regenerar schema.

## Tarefa 1 — recurso completo

**Files:** `apps/backend/tests/functional/annotations.spec.ts`; `database/migrations/1794250800000_create_annotations_table.ts`; `database/{schema,schema_rules}.ts`; `app/{models,validators,services,transformers}/annotation*.ts`; `app/controllers/annotations_controller.ts`; `start/routes.ts`.

**Interfaces:** serviço `index/show/create/update/destroy` recebe userId/bookId (id quando necessário), controllers obtêm userId do auth; resposta `data` e metadata nas listas; criação201,consulta/update200,delete204.

- [x] Testes primeiro: CRUD, privacidade, validação, licença, estados dos livros, paginação e concorrência; observar RED por rotas inexistentes.
- [x] Implementar migration/camadas e gerar schema em PostgreSQL isolado; conferir enum e constraints.
- [x] Suíte completa, typecheck, lint, build e rollback de migrations no banco isolado.

## Tarefa 2 — revisão e entrega

**Files:** `apps/backend/annotations.http`, `docs/10-anotacoes.md`, README/índice Orelha, `docs/orelha/reviews/anotacoes/`.

- [x] Exemplos HTTP, regras, fluxo e caminhos alterados.
- [x] Revisão independente contra base65afd90; resolver achados materiais e verificar ajustes.
- [x] Graphify real, validar artefatos/links/diff, registrar evidências e concluir sem commit/push.
