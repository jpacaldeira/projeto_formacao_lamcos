# Plano: consolidação web do Orelha

Spec: PRODUCT.md + DESIGN.md e decisões aprovadas no chat. Base Git: 2208ceb3ef3bc03548dcb8113eaf97181d9beb6a, branch codex/categories-crud. Estado preexistente: apps/backend/.env.example alterado, preservar.

1. [x] Criar Next App Router/TypeScript/Tailwind v4/shadcn, tokens e shell compartilhado.
2. [x] Unificar catálogo, busca agrupada, detalhe, carrinho, checkout e pedidos com estado consistente.
3. [x] Unificar login/cadastro demonstrativos, perfil e configurações; biblioteca → menu privado → leitor.
4. [x] Leitor com quatro temas, paginação/índice/busca/notas e EPUB/PDF locais; persistência local com validação de dados e sem segredos.
5. [x] Build/typecheck e testes de compra, acesso, persistência, leitor, teclado e responsividade. Revisão independente e detector Impeccable; um lote de correção. Evidência de 16/11/2026 em docs/verificacao.md: suíte 19/19 e toque 1/1 em execuções separadas, 20 PNG na revisão visual final, sem achado material para demonstração local.
6. [x] Copiar fontes revisadas para apps/web da worktree correta; revisão Git e Graphify, documentando limites.

Interfaces: tipos Book/Profile/Order/Progress e provider único. Carrinho aceita IDs únicos e exclui adquiridos; checkout atômico grava pedido/licenças locais e limpa carrinho. Login mantém retorno seguro somente a rotas internas. Persistência versionada localStorage contém dados demonstrativos, nunca senhas/tokens. Leitor salva posição por livro e temas independentes.

Verificação prevista: Playwright com Chrome local, desktop/mobile 320/390px, screenshots, sem dependência do banco. Typecheck e build de produção. EPUB/PDF são motores reais para arquivos locais, com conteúdo demo para explorar o fluxo sem arquivo. Download dos livros fictícios identificado como demonstração; não gerar arquivo falso com extensão EPUB/PDF.

Desvios de processo: nenhuma aprovação visual nova necessária porque usuário aprovou protótipos e autorizou ajustes. Sem commits/push. Sem testes redundantes para componentes cosméticos. Trabalho preparado em pasta gravável antes de copiar à worktree, pois sandbox bloqueia escrita naquela pasta. Graphify pode limitar chamadas React/Next dinâmicas; reportar alcance real.
