# Continuidade do cartão — 17/11/2026

Corrigidos dois caminhos que cortavam a animação: a troca de livro desmontava o anterior imediatamente, e o scroll global fechava todos os painéis. Agora o anterior termina sua saída de 180 ms, e a expansão permanece enquanto ponteiro ou foco continuam nela. Escape e movimento reduzido têm fechamento imediato.

O fundo e as ações são filhos absolutos do mesmo cartão que contém capa, título e autor. O scroll nativo desloca tudo junto nos dois eixos. O trilho tem 144 px de recorte adicional e margem negativa equivalente, preservando o espaçamento compacto. Foram removidos o portal e o reposicionamento por coordenadas; não foi adicionada dependência ou API experimental. Header, identidade, degradê e posição dos textos foram preservados.

Fontes: `src/components/book-card.tsx`, `src/components/catalog.tsx` e `src/app/globals.css`. A regressão está em `tests/card-scroll.spec.ts`.

## Verificação focada

- Quatro testes de motion, toque, scroll e troca de livro passaram em 20,9 s. O teste de scroll mede quadro a quadro a distância de 10 px entre capa e fundo, incluindo rolagem horizontal suave.
- Três testes adicionais de fileiras compactas e cartão contínuo passaram em 14 s. Typecheck passou.
- Capturas: `.impeccable/book-continuity/vertical.png`, `troca.png` e `.impeccable/book-motion/mobile.png`.
- Revisão independente de código: sem achado material neste escopo. Detector manual Impeccable: `[]`, uma execução na fonte final.
- [Revisão Graphify](../../../docs/orelha/reviews/continuidade-cartao/review.html): 1.153 nós e 2.641 relações. `ajustes.diff` isola esta correção; `changes.diff` contém a web acumulada, ainda sem commit. A comparação usa o grafo da etapa cartão único.

Verificação em Chromium local, sem alegar auditoria de todos os navegadores. A aplicação continua demonstrativa, sem integração adicional com a API. Não houve commit ou push.
