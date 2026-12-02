# Cartão expandido com superfície única

> Histórico de implementação. A solução atual está em [continuidade-cartao.md](continuidade-cartao.md): expansão dentro do cartão, sem portal e sem fechamento automático durante scroll.

Correção de 16/11/2026: no desktop, o livro expandido tem um fundo contínuo da capa até o botão “Ver os detalhes”. Capa, título e autor mantêm a posição original. Uma única expansão fica ativa por vez.

Em `src/components/book-card.tsx`, a superfície é renderizada fora do trilho de rolagem, por um portal, e começa atrás do conteúdo original; o preço e a ação aparecem abaixo do autor. O evento compartilhado de abertura fecha a expansão anterior. Em `src/app/globals.css`, o painel fornece o único fundo e o contorno arredondado; a camada de fundo antiga do conteúdo é desativada durante a expansão e o bloco de ações fica transparente.

No toque, preço e ação continuam em fluxo nos cartões inteiros; cartões parciais aguardam entrar por inteiro. A identidade visual e os demais fluxos permanecem os documentados em [interface.md](interface.md).

## Evidências

- Sete testes direcionados passaram em 18,8 s; a recaptura dos dois cenários de superfície única passou em 7,7 s. Os builds do stage e da worktree passaram. A prévia final respondeu HTTP 200.
- Os testes de superfície única verificam que capa, título, autor, preço e ação cabem dentro do mesmo painel, que o título mantém sua posição e que o cartão lateral fica dentro da janela. Também verificam a remoção do fundo antigo, ações transparentes e fechamento por Escape.
- Capturas: [desktop de 1440 px](../../../../apps/web/.impeccable/unified-card/1440-cartao-unico.png), [lateral de 1100 px](../../../../apps/web/.impeccable/unified-card/1100-lateral-unificada.png) e [toque de 390 px](../../../../apps/web/.impeccable/home-review/390-toque.png).
- A revisão independente retornou `ship`, sem correção material pendente neste escopo. O detector manual retornou `[]` em uma execução; isso não constitui auditoria completa de acessibilidade.
- Revisão Git sem erros de whitespace. A [revisão Graphify](../../../orelha/reviews/cartao-unico/review.html) foi gerada com análise de código: 1.144 nós e 2.617 relações. O relatório inclui grafo, fluxo, comparação e diff. Como a web ainda estava sem rastreamento no Git, `changes.diff` é acumulado; `ajustes.diff` isola os dois arquivos de fonte desta correção. A comparação do grafo usa a etapa anterior como base.

Não há desvio material não reparado no cartão revisado. A verificação cobre esta interação e os cenários registrados; não amplia o alcance funcional da demonstração.

## Ajuste de rolagem — 17/11/2026

A expansão recolhe durante a rolagem vertical ou horizontal e o hover aguarda a rolagem terminar. O mouse sobre uma capa parcial não desloca mais o carrossel; as setas e o foco por teclado continuam trazendo o livro à vista. Ao mover o mouse novamente sobre um cartão inteiro, a expansão retorna. O foco do botão de detalhes volta ao livro se a expansão precisar fechar durante o scroll.

Correção em `src/components/book-card.tsx` e `src/components/catalog.tsx`. Verificação pontual: oito testes de scroll, expansão, bordas e toque passaram; typecheck passou. Sem novo build completo ou revisão Graphify nesta correção pequena; o grafo acima pertence à etapa anterior.
## Acabamento de hover e degradê — 17/11/2026

O fade usa máscaras graduais nas próprias capas, numa faixa de até 1,35 capa limitada a 34% da largura da fileira. Isso dissolve também parte da capa anterior, sem cobrir títulos, autores ou preços. Nitidez e saturação acompanham a proximidade da borda. As máscaras do livro selecionado se desfazem suavemente.

O cartão mantém um único fundo: a revelação combina opacidade e recorte em até 320ms; preço e ação acompanham a abertura. Ao sair, o fundo recolhe em 180ms, com um intervalo de tolerância de 80ms entre cartão e botão. Voltar com o mouse reverte a transição. O teclado preserva foco; Escape e scroll recolhem imediatamente para impedir desalinhamento. Movimento reduzido remove as transições. Não foi adicionada dependência.

Fontes: `src/components/book-card.tsx`, `src/components/catalog.tsx` e `src/app/globals.css`. Testes pontuais em `tests/book-motion.spec.ts`, mais a regressão de scroll: três passaram em 31,8s. Typecheck passou; detector manual do Impeccable retornou `[]` em uma execução. Capturas em `.impeccable/book-motion/desktop.png` e `mobile.png`. Esta é uma verificação focada de Chromium; não uma auditoria de todos os navegadores ou novo relatório Graphify.