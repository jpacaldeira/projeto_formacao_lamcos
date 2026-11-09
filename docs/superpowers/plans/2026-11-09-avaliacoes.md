# Avaliações — plano e contrato

> **For agentic workers:** executar nativamente com `superpowers:executing-plans`, revisão independente final e Graphify.

**Goal:** fechar API de avaliações, moderação e média dos livros.
**Architecture:** migration/model/schema, Vine, serviço transacional, controller/transformers e rotas, sem pacotes novos.
**Tech Stack:** Adonis7, Lucid, PostgreSQL, Vine, Japa.
**Spec:** seção3.8 do descritivo, SQL05/11 e pedido aprovado na conversa.

## Decisões técnicas

- GET público `catalog/books/:id/reviews`: só livro publicado não excluído, só avaliações visíveis; paginado20/max100, ordem IDdesc. Não expor userId/email/motivo ou dados pessoais de leitores.
- Recurso próprio `library/:bookId/review`: GET200(data:null antes de criar), POST201, PATCH200, DELETE204. Perfil reader somente. Criação/edição exigem licença ativa, sem restringir status/softdelete do livro; GET e DELETE próprios permitidos mesmo após revogação, permitindo consultar/remover avaliação antiga.
- rating: número JSON inteiro1..5; comentário nullable/aparado até1000, null limpa. PATCH parcial, vazio/sem campo reconhecido422. Identidade, datas, moderação e livro não vêm do payload.
- Uma por user/book, POST duplicado409 inclusive ocultas. Oculta continua oculta após editar. Exclusão física somente pelo autor; staff não altera nota/comentário nem exclui.
- Staff admin/support: GET `reviews` paginado com filtros bookId/moderationStatus; POST `reviews/:id/hide` com reason1..2000; POST `reviews/:id/restore`. Moderação auditada atomicamente com atualização da média. Editor/leitor403.
- Média aritmética apenas das visíveis, arredondada2casas em books.average_rating; null sem avaliações visíveis. Recalcular em criação/edição/exclusão/ocultação/restauração na mesma transação. Expor averageRating numérico/null nas representações de livro. Revogação de licença não apaga a avaliação existente nem altera a média.
- Locks pessoal: dono NO KEY UPDATE → livro FOR UPDATE → licença FOR SHARE (create/edit) → review FOR UPDATE. Staff livro → review, audit FK compatível com dono. Serializa concorrência e média por livro, compatível com comércio.
- Migration com FK RESTRICT, unique(book_id,user_id), índicebook_id, CHECKs nota/enum/motivo. Timestampms; enum persistente em schema_rules. Padrão do projeto para erros.
- API/HTTP/docs, sem telas, sem commit/push e sem atualizar main. Preservar .env* e .obsidian.

## Review Focus

Isolamento/autoria, payload malicioso, moderação não burlada ao editar, média/rollback/concorrência, perda de licença, livro excluído, listagem pública não vaza motivo/dono.

## Tarefas

- [x] Testes primeiro: CRUD/licença/perfis/duplicata/notas/moderação/média/público; observar RED.
- [x] Implementar camadas/migration, gerar schema real, testar concorrência e rollback; suíte completa, typecheck/lint/build.
- [x] Guia/HTTP, revisão independente e Graphify contra38d8b5f, validar artefatos/diff; concluir sem commit/push.
