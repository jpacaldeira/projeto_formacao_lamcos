# Integração do CRUD de livros

Base: `78577b0`. Implementação autorizada pelo usuário após a revisão do pacote em `Documentos/alterações futuras/livros-crud`. Usar o SQL `drawSQL-pgsql-export-2026-11-05.sql` como referência para livros e pivôs.

## Escopo e decisões

- Reaproveitar os arquivos preparados de migration, model, validator, controller, service e transformer. Integrar `/api/v1/books` no grupo `auth` + `catalog`.
- Manter a estrutura atual de categorias (limites, descrição opcional, sem datas). Ajustar a identificação da FK para a pivô `category_book`.
- Livros e suas pivôs seguem o SQL novo; ISBN opcional único, valores monetários DECIMAL(8,2), listas de IDs opcionais e exclusão lógica preservando vínculos e ISBN.
- Incluir CHECKs de preço, promoção, páginas e ano. IDs das listas precisam ser números JSON distintos; IDs da URL e filtros continuam aceitando a conversão normal de strings.
- `published` exige capa, e-book, formato, pelo menos um autor e uma categoria. Validar o estado final também em PATCH; o fluxo de upload fica para a próxima etapa do roadmap e caminhos internos continuam fora da entrada/saída.
- Gerar BookSchema e CategorySchema com o Lucid em PostgreSQL isolado. Não escrever o schema gerado manualmente.
- Verificar testes HTTP, transações e constraints em banco descartável, além de typecheck/lint. Preservar o banco de desenvolvimento, `.env*` e `.obsidian`.
- Trabalho na worktree atual fora de main. Commit e push desta nova etapa aguardam pedido específico.

## Etapas

1. Preparar banco de verificação isolado e testes que demonstrem rotas ausentes e as correções necessárias.
2. Integrar o pacote, corrigir publicação/IDs/constraints/FK e gerar o schema.
3. Executar a suíte, typecheck/lint e revisão independente; corrigir falhas comprovadas.
4. Documentar endpoints e limitações, gerar revisão Git/Graphify e explicar os arquivos alterados.

## Foco da revisão

Garantir autenticação/permissões, inexistência de caminhos internos no payload, preservação/substituição de vínculos no PATCH, promoção válida após edição parcial, publicação com estado completo, ISBN reservado após soft delete, remoção lógica em todas as rotas, erro de categoria vinculada com HTTP 409 e atomicidade de livro/pivôs/auditoria.
