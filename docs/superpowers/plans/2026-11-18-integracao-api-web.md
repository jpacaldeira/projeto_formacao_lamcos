# Conectar web à API — Implementation Plan

**Goal:** substituir a demonstração da web pelos contratos Adonis reais, preservando os painéis aprovados.
**Architecture:** Next como ponte de mesma origem para a API, cookie HttpOnly de acesso, store de dados remotos; carrinho e aparência locais sem credenciais. API mantém autoridade sobre acesso, preços, licenças, progresso e dados privados.
**Tech Stack:** Next/React/TypeScript, Adonis 7/Lucid/Vine/PostgreSQL, epub.js/PDF.js existentes.
**Spec:** pedido de 18/11/2026, apps/web/docs/integracao-api.md e decisões já aprovadas no chat.

## Global Constraints
- Não alterar identidade/layout; admin, Expo, relatórios e pagamentos reais fora desta etapa.
- Preservar .env.example preexistente; não ler .obsidian ou expor credenciais.
- Sem token no localStorage, retorno externo de autenticação ou arquivos privados públicos.
- Criar migrations necessárias; não executá-las no banco do usuário sem necessidade explícita.
- Verificações focadas em contratos e jornadas alteradas, sem repetir a suíte visual inteira.
- Sem commit/push nesta etapa sem novo pedido.

## Tasks
- [x] 1. Acesso e conta: proxy Next, cookie protegido, login/cadastro/logout reais, catálogo remoto e dados por conta.
- [x] 2. Contratos API: metadados de autores/categorias, favoritos/privacidade, perfil público e parcelas persistidas com FKs.
- [x] 3. Pedidos e biblioteca: compra simulada via API, status real, licenças, avaliações e download protegido.
- [x] 4. Leitura: arquivo real EPUB/PDF, posições reais, progresso e anotações sincronizados; arquivo local separado.
- [x] 5. Integração final, checks focados, revisão independente, Git/Graphify e instruções de execução.

## Interfaces e rulings
- Task1 produz api<T> RAW, payload<T>, listAll<T>, Store com books/bookById/refreshAccount; Tasks3/4 consomem esse contrato.
- Task2 mantém formato existente e acrescenta authors/categories e paymentInstallments/payments centavos; adapter converte preços decimais em centavos uma vez.
- Task4 usa proxy de arquivo assinado sem alterar query. Nunca envia amostra fictícia como progresso real.
- Modo padrão da web será API real. Falha de conexão mostra erro/recuperação, não dados fictícios.
- Migrações preparadas e documentadas; aplicação no banco não faz parte da verificação sem banco de teste isolado.

## Review Focus
401/403 e troca de conta sem vazamento; CSRF/arquivo assinado e streaming; preço/parcelas/transação; restore antes de salvar CFI/página; vazios, falha de rede e perda de licença.


## Registro de fechamento
- Implementação integrada na worktree codex/categories-crud, base bdfe5eb; sem commit/push.
- Backend: typecheck e quatro testes de unidade dos contratos passaram, sem banco.
- Web: sete cenários focados (API e arquivos locais) passaram em 1min; EPUB protegido/CFI passou separadamente em12.8s. Build final Webpack/TypeScript passou.
- Revisão independente identificou quatro achados materiais e confirmou todos resolvidos por leitura: cache privado,401,IDs reais e nota em troca de sessão.
- Git e Graphify executados; 1.265 nós/2.952 relações, oito links conferidos.
- Migration preparada mas NÃO executada; testes HTTP com PostgreSQL real não executados. Operador precisa aplicar a migration antes de iniciar a versão nova.
- Os testes antigos de demonstração não foram reescritos nem usados como prova desta integração.
