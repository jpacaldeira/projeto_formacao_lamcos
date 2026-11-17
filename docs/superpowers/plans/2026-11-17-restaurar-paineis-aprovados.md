# Restaurar painéis aprovados — Implementation Plan

> Execução autorizada no pedido de 17/11/2026. Orelha, Impeccable e dispatching-parallel-agents; leitura e implementação por domínios independentes, integração e revisão finais pelo coordenador.

**Goal:** recuperar fidelidade dos HTML aprovados no site Next.js inteiro, preservando as interações reais já implementadas.
**Architecture:** componentes React existentes e CSS por domínio; fonte BookCover e cabeçalho comuns. Store local e Reader/LocalDocument preservados. Sem API, corporativo, commit ou push nesta etapa.
**Tech Stack:** Next.js, React, TypeScript, Tailwind 4, Radix/shadcn e Lucide existentes; sem nova dependência.
**Spec:** pedido do usuário e sete capturas de 17/11/2026, mais catalogo-livraria.html, detalhes-do-livro.html, carrinho-livraria.html, configuracoes-conta.html, perfil-leitor.html, login-livraria.html e biblioteca-leitor.html nos artefatos aprovados.

## Restrições

- Os painéis e screenshots aprovados governam o desenho; não abrir rodada de marca ou variantes.
- Manter SVG aprovado, header arredondado com pesquisa e carrinho externo, navy e creme, fade e movimentos já combinados.
- Cartão deve aparecer inteiro, centralizado e com preço/ação legíveis. Nenhum recorte de borda no primeiro/último cartão.
- Remover a aba Leitura vazia das configurações; aparência permanece funcional no leitor. Recuperar Perfil/Conta/Compras/Suporte e prévias de favoritos.
- Não fabricar integração, cobrança, dados privados, estatísticas ou promoções; estado e dados fictícios continuam identificados.
- Preservar arquivos locais EPUB/PDF e estados de compra, login, foco, reduced motion e mobile.
- Preservar .env.example e não acessar .obsidian.

## Execução

- [x] 1. Inventariar todas as telas e registrar a comparação com os painéis; manter cópia dos fontes anteriores.
- [x] 2. Restaurar autenticação, perfil e configurações — account.tsx + restored-account.css.
- [x] 3. Restaurar carrinho, checkout e pedidos — commerce.tsx + restored-commerce.css.
- [x] 4. Restaurar biblioteca, menu do livro e leitor — library.tsx/reader.tsx + restored-reading.css.
- [x] 5. Restaurar catálogo, covers, detalhes e composição compartilhada; corrigir corte real das bordas e centralização.
- [x] 6. Integrar CSS, rodar uma matriz útil de jornadas e capturas desktop/mobile, corrigir achados materiais em lote.
- [x] 7. Detector Impeccable uma vez, revisão independente final com evidências do usuário, documentação e Graphify.

## Foco da revisão

1. Fidelidade real aos painéis, não apenas testes verdes nem afirmações do implementador.
2. Primeiro/último cartão e botões próximos ao recorte do carrossel.
3. Mobile, zoom e nomes longos, sem scroll horizontal da página.
4. Compras: valores/parcelas, retorno de autenticação e cancelamento sem efeitos tardios.
5. Configurações não podem ter abas sem função; favoritar/salvar precisa refletir no perfil. Leitor não perde importação, temas ou progresso.

Verificações agrupadas em etapas importantes conforme preferência do usuário. Os domínios independentes não alteram arquivos uns dos outros. Uma revisão fresca da entrega integrada encerra a etapa.

## Fechamento registrado — 17/11/2026

Parecer visual independente final: `disposition: ship`, sem correção visual material pendente no escopo da restauração. Inspeção visual/estática por amostragem dos HTMLs e TSX/CSS, com 44 capturas desktop/mobile; não é auditoria integral de código nem de movimento em tempo real.

O registro da etapa contém build Webpack/TypeScript com saída 0, 35/35 testes Playwright e typecheck final com saída 0. Após corrigir apenas o helper de captura mobile, a matriz foi recapturada com um teste aprovado em 15,9 s. O P2 de privacidade encontrado na revisão de código foi corrigido, coberto e confirmado pelo mesmo revisor. Detector: uma execução, um warning preservado por corresponder ao topo creme explícito do resumo aprovado. Graphify final: 1.184 nós/2.710 relações.

Detalhes, fontes, capturas e limites estão no [relatório da restauração](../../../apps/web/docs/restauracao-paineis.md). A [revisão Graphify](../../orelha/reviews/restauracao-paineis/review.html) e o [diff focado](../../orelha/reviews/restauracao-paineis/ajustes.diff) distinguem esta restauração da web acumulada. Sem backend, migrações, commit ou push.
