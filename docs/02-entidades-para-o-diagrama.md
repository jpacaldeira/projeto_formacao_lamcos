# Proposta inicial de entidades para o diagrama SQL

> Este documento registra as escolhas do desenho inicial. O [modelo implementado](20-documentacao-projeto.md#modelo-de-dados-implementado) usa os nomes de tabelas e vínculos das migrations atuais.

Resumo do que o descritivo pede, organizado por tabela. Nomes de tabelas e colunas são sugestões em inglês e snake_case; as decisões marcadas com (decisão) são minhas e podem ser mudadas, mas vale justificá-las, o descritivo incentiva isso.

## users
id, full_name, email (único), password (hash), role, avatar_path (opcional), is_active, created_at, updated_at, deleted_at.
- role: admin, editor, support, reader (decisão: coluna enum no usuário, suficiente para 4 perfis fixos)
- exclusão por inativação (soft delete)

## authors
id, name (obrigatório), bio, nationality, photo_path, birth_date, created_at, updated_at.
- exclusão física, bloqueada se houver livros vinculados

## categories
id, name (único), slug (único), description, parent_id (FK para categories, opcional), display_order.
- máximo de 2 níveis; categoria não pode ser pai de si mesma
- exclusão bloqueada se houver livros ou subcategorias

## books
id, title, subtitle, isbn (único, opcional), synopsis, language, page_count, publication_year, publisher, price, promo_price (opcional), cover_path, ebook_path, format (epub, pdf), status (draft, published, unavailable), average_rating, created_at, updated_at, deleted_at.
- promo_price menor que price
- publicar exige capa, arquivo, ao menos um autor e uma categoria
- arquivo nunca em URL pública
- average_rating guardado no livro e recalculado a cada avaliação (decisão)

## book_author (pivô)
book_id, author_id. Chave primária composta.

## book_category (pivô)
book_id, category_id. Chave primária composta.

## orders
id, order_number (único), user_id, status (pending, paid, refused, cancelled, refunded), payment_method (card, pix), total_amount, refund_reason, created_at, updated_at.
- sem exclusão; pedido pago é imutável

## order_items
id, order_id, book_id, unit_price.
- unit_price é o snapshot do preço no momento da compra

## licenses
id, user_id, book_id, origin (purchase, courtesy), order_id (opcional), status (active, revoked), granted_at, revoked_at.
- único em (user_id, book_id)
- cortesia só concedida por admin
- sem exclusão física

## reading_progress
id, user_id, book_id, position (CFI no EPUB ou número da página no PDF), percentage, last_device, updated_at.
- único em (user_id, book_id)
- conflito resolvido por last write wins, usando updated_at

## annotations (marcações)
id, user_id, book_id, type (bookmark, highlight), start_position, end_position, highlighted_text, note, color, created_at, updated_at.
- privadas do leitor; exclusão física pelo próprio leitor

## reviews
id, user_id, book_id, rating (1 a 5), comment (até 1000 caracteres), moderation_status (visible, hidden), hidden_reason, created_at, updated_at.
- único em (user_id, book_id)
- só quem tem licença ativa avalia
- atendimento oculta, leitor exclui a própria

## audit_logs
id, user_id (quem fez), action, entity_type, entity_id, old_values (json), new_values (json), created_at.
- cobre catálogo, reembolsos, licenças de cortesia e moderação

## auth_access_tokens
Criada pelo próprio starter do AdonisJS. Não precisa desenhar, mas pode aparecer no diagrama ligada a users.

## Relacionamentos resumidos

- users 1:N orders, licenses, reading_progress, annotations, reviews
- books N:N authors (book_author), books N:N categories (book_category)
- books 1:N order_items, licenses, reviews, annotations
- orders 1:N order_items; orders 1:N licenses (opcional, por causa da cortesia)
- categories 1:N categories (auto-relacionamento)

## Pontos para registrar como dúvida ou decisão

O descritivo pede que dúvidas de regra de negócio sejam documentadas. Algumas que já aparecem:

- O carrinho é uma tabela no banco ou fica só no cliente? O texto não define. Mais simples: no cliente, e o pedido é criado ao finalizar.
- O que conta como livro "concluído" no painel do leitor? Sugestão: percentual igual ou maior que 95 (decisão a validar).
- Reembolso tem prazo máximo? Não é dito.
- O preço usado no pedido é o promocional quando existe? Presumo que sim.
