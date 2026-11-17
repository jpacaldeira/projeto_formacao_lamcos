# Restauração dos painéis aprovados — 17/11/2026

Restauração do site Next.js existente a partir dos HTMLs aprovados e de sete capturas do usuário de 17/11. A capa continua conduzindo a descoberta; SVG, header arredondado, navy/creme, tipografia editorial, fade e continuidade do cartão mantêm a identidade escolhida. Não houve novo mundo visual nem rodada de design.

O [parecer visual independente](../../../docs/orelha/reviews/restauracao-paineis/revisao-visual.md) final registra `disposition: ship` e nenhuma correção visual material pendente neste escopo. A inspeção foi visual e estática, com amostragem de HTML/TSX/CSS; não constitui auditoria integral de código nem prova de animação em tempo real.

## Comportamento restaurado

| Área | Resultado e fontes principais |
| --- | --- |
| Abertura, header e pesquisa | “Só mais um capítulo.”, leque de capas, marca/SVG, pesquisa agrupada e carrinho externo preservados. `src/components/site-header.tsx`, `storefront.tsx`, `catalog.tsx` e `src/app/restored-storefront.css`. |
| Catálogo e cartões | Cartão completo e centralizado, inclusive nas extremidades; capa/título/autor imóveis, superfície contínua até o botão, scroll nativo e prateleiras compactas. Fade restrito às capas e ações móveis em fluxo quando o cartão está inteiro. `src/components/book-card.tsx`, `book-cover.tsx`, `catalog.tsx`, `src/app/globals.css` e `restored-storefront.css`. |
| Detalhes | Capa, sinopse, compra, ficha e avaliações recompostos no arranjo aprovado. `src/components/catalog.tsx` e `src/app/restored-storefront.css`. |
| Carrinho, checkout e pedidos | Lista rica com capas, sugestões, resumo separado, valores derivados do estado e parcelas até 3x. Acesso retorna à compra; aprovação/recusa são simuladas e levam a pedidos/biblioteca. `src/components/commerce.tsx` e `src/app/restored-commerce.css`. |
| Acesso e perfil | Painel editorial/formulário, faixa, avatar, nome e favoritos recuperados. Visitante de perfil privado não vê identidade, data de ingresso, favoritos ou avaliações. `src/components/account.tsx` e `src/app/restored-account.css`. |
| Configurações | Perfil/Conta/Compras/Suporte, salvar/descartar, prévias de favoritos, e-mail local, validação simulada de senha, pedidos e FAQ. Removida a aba Leitura vazia. `src/components/account.tsx`, `src/lib/demo-state.ts` e `src/app/restored-account.css`. |
| Biblioteca e menu adquirido | Busca, filtros, ordenação, progresso, avaliação e download da amostra conservados; menu próprio antes do leitor. `src/components/library.tsx` e `src/app/restored-reading.css`. |
| Leitor e arquivo local | Interface dedicada; Papel padrão, Orelha, Branco e Preto; aparência/progresso e arquivo local EPUB/PDF preservados. Duas páginas dependem do espaço disponível. `src/components/reader.tsx`, `local-document.tsx` e `src/app/restored-reading.css`. |

A importação dos estilos por domínio fica em `src/app/layout.tsx`. Dados e capas fictícias continuam em `src/lib/books.ts`; estado demonstrativo em `src/lib/demo-state.ts`. A restauração preserva a [continuidade do cartão](continuidade-cartao.md) já documentada.

## Capturas e validação registrada

As evidências desta seção foram produzidas pelo coordenador e pelos revisores da etapa; a passagem documental não reexecutou build, testes, detector ou Graphify.

- Build de produção com Webpack e verificação TypeScript: saída 0. Typecheck final após o ajuste do helper de captura: saída 0, confirmado pelo coordenador.
- Playwright em Chrome local: 35/35 testes, sem falhas, em 1,6 min. A revisão independente de código encontrou um P2 na identidade da prévia privada; o guard foi corrigido, recebeu cobertura e o mesmo revisor confirmou a resolução.
- [Manifesto de capturas](../.impeccable/panel-restoration/manifest.json): 44 PNGs, larguras de 1440 e 390 px, `errors: []`; a validação registrada não encontrou overflow horizontal da página. A matriz cobre início, catálogo, detalhes, comércio, acesso, perfil/visitante, quatro seções de configurações, biblioteca/menu, leitor/aparência/arquivo local e pesquisa/sugestões.
- Catálogo é capturado no viewport após scroll. A imagem `mobile-inicio.png` compõe quadros nativos de viewport fixo, pois o fullPage do Chrome distorcia livros fora da tela. O helper não altera CSS/DOM para a imagem. A matriz foi recapturada com um teste aprovado em 15,9 s, mantendo os 44 arquivos.
- As capturas usam movimento reduzido. O parecer final confirma fidelidade de tipo, material e fundo, com `#1b1b28` nas amostras; não extrapola a imagem estática para todas as transições ou navegadores.
- Detector Impeccable executado uma vez no fonte final: saída 0, um warning `border-accent-on-rounded` em `src/app/restored-commerce.css:121`. O topo creme de 3 px do resumo consta no HTML/captura aprovados e foi preservado por essa autoridade; não virou regra global.
- [Revisão Graphify](../../../docs/orelha/reviews/restauracao-paineis/review.html) regenerada após o helper: 1.184 nós e 2.710 relações, contra 1.153/2.641 na continuidade anterior; oito links conferidos, nenhum ausente. Extração estática de código; o aviso de `pypdf` ausente não bloqueou esse escopo. A visualização interativa carrega bibliotecas de CDN e precisa de rede.
- [Diff focado](../../../docs/orelha/reviews/restauracao-paineis/ajustes.diff): compara 17 fontes desta restauração com a cópia anterior à tarefa. Como a web já estava sem rastreamento no Git, `changes.diff` é acumulado contra HEAD e não isola esta etapa. O helper de testes também foi atualizado para as capturas.

Receipts da etapa: [verification.json](../../../docs/orelha/reviews/restauracao-paineis/verification.json), [changed-sources.json](../../../docs/orelha/reviews/restauracao-paineis/changed-sources.json) e [evidence-validation.json](../../../docs/orelha/reviews/restauracao-paineis/evidence-validation.json).

## Limites preservados

Dados, avaliações, acesso, perfil e compras continuam fictícios/locais. Não há API integrada, cobrança, credenciais reais, perfil público publicado ou recuperação de senha. Favoritos aceitam ausência (`0`/texto vazio); avatar tem prévia local e limite de 1 MB. A validação de senha é apenas simulada e não armazena senha.

EPUB/PDF são arquivos locais do usuário, sem upload; EPUB mantém scripts desabilitados e PDF preserva sua paginação original. Download é de amostra demonstrativa, sem proteção de edição comercial.

Não foram alterados backend, migrações ou a modificação preexistente em `.env.example`; `.obsidian/` não foi acessada. Não houve commit ou push. A revisão se limita ao ambiente local em Chromium e não alega conformidade WCAG completa.
