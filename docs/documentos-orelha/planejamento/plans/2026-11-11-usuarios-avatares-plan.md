# Plano — usuários e avatares

Design: `docs/superpowers/specs/2026-11-11-usuarios-avatares-design.md`. Base `2eb5a19`.
O usuário já autorizou começar a implementação nesta sessão. Execução pelo Orelha, writing-plans/executing-plans/TDD; revisão independente final.

## Tarefas

- [x] 1. Regressões HTTP e runner PostgreSQL exclusivo `.orelha/users-verification`; reproduzir rotas ausentes.
- [x] 2. Migration de avatar e disco privado; serviço/validators de usuário com PoLP, locks, auditoria e tokens atômicos.
- [x] 3. Controllers/rotas, edição do próprio perfil/senha e transformer de avatar sem expor chave.
- [x] 4. Exercitar concorrência, relações preservadas, rollback e arquivos; regenerar schema/índices no banco descartável.
- [x] 5. Typecheck/lint/suíte, revisão independente, documentação e Graphify `usuarios-avatares --base 2eb5a19 --scope apps/backend`.

## Foco da revisão

- Requisição de usuário comum não pode promover perfil, administrar terceiros nem obter seus avatares.
- Dois administradores concorrentes não podem remover todo acesso administrativo; conferir locks e revalidação dentro da transação.
- Inativação nunca remove pedidos/licenças; reativação não revive tokens; falha de auditoria reverte também a revogação.
- Senhas/hashes não podem aparecer em JSON/auditoria; e-mail próprio e senha exigem a senha atual.
- Upload novo é limpo após falha; arquivo antigo só é apagado depois do commit; disco não é público.

## Progresso/decisões

- Worktree confirmada; somente `.env.example` preexistente, preservado. Não haverá commit/push nesta etapa sem novo pedido.
- Criar nova migration sem aplicá-la ao banco do usuário; usar PostgreSQL isolado e dados sintéticos.
- Nulabilidade legada de nome/updated_at e divergências de categorias ficam fora desta etapa; nenhuma decisão anterior será reaberta.

- Revisão independente do desenho: nenhuma ambiguidade bloqueadora; reforçados conteúdo real da imagem, locks, compensação e exclusão de caminhos internos da auditoria.
- RED inicial: 12 testes falharam por rotas ausentes; GREEN inicial:12/12. Ampliação:14/15, reproduzindo login pendente que emitia token após inativação (200 em vez de403).
- Decisão: reler conta sob o mesmo lock antes de emitir token, incluindo revalidação de e-mail/senha se alterados. A expiração e o provider existente permanecem; o lock é mantido até concluir a inserção na mesma conexão/transação (ajuste após revisão final).

- Revisão independente final: P1 no login, que mantinha conexão da transação enquanto o provider tentava obter outra. Regra: um provider por transação, com as mesmas opções/expiração, sem mutar a instância compartilhada; elimina espera circular pelo pool. Custo: pequena extensão do provider do framework.
- RED do P1: 15/16; pool de uma conexão produziu [500,500] em vez de [200,200], log `1794425160865-users-4-tests.log`. GREEN final:147/147 na suíte completa, log `1794425344066-full-4-tests.log`.
- Typecheck aprovado em `1794425465798-checks-4-typecheck.log`; lint completo aprovado. Bancos descartáveis encerrados. Schema e registros gerados pelo framework, sem editar à mão.
- Documentação e exemplos HTTP adicionados. Git e Graphify concluídos; evidências e limites registrados em `docs/orelha/reviews/usuarios-avatares/VERIFICACAO.md`. Links locais do HTML e exclusões dos source_files conferidos; sem teste interativo do HTML no navegador.
