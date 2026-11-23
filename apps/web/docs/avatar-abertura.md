# Foto nas avaliações e livros da abertura

## Comportamento

A avaliação própria usava somente iniciais. Agora `ReviewAvatar` apresenta a foto já carregada no perfil pela API, usando a mesma URL protegida do restante da conta. Sem foto ou se o arquivo falhar, apresenta as iniciais. O nome ao lado continua sendo o texto acessível; a imagem é decorativa.

O cache da avaliação preserva seu ID na carga e na gravação. A página de detalhes usa esse ID para evitar duplicatas. Esta etapa adicionou a foto à avaliação própria. A identificação na lista pública foi acrescentada depois e segue a [visibilidade do perfil](../../../docs/11-avaliacoes.md).

Na abertura, até cinco livros do catálogo público são escolhidos a partir de uma semente aleatória guardada em `sessionStorage` (`orelha.home.selection.v1`). A escolha fica estável ao navegar e recarregar na mesma aba; uma nova sessão pode trazer outra seleção. Catálogos pequenos não repetem livros e ficam centralizados. A escolha não representa popularidade ou número de leitores.

O leque se abre em 640 ms, com atraso de até 110 ms entre capas. Mouse e teclado levantam a capa com uma transição de 320 ms e sombra discreta, sem zoom ou movimento contínuo. A preferência de movimento reduzido desativa a animação e os deslocamentos interativos. O layout móvel mantém a composição compacta existente.

## Arquivos

- `src/components/review-avatar.tsx`: foto, iniciais e imagem indisponível.
- `src/components/catalog.tsx`: autoria da avaliação própria e deduplicação por ID.
- `src/components/store-provider.tsx`, `src/components/library.tsx` e `src/lib/demo-state.ts`: ID da avaliação no estado.
- `src/components/home-intro.tsx` e `src/lib/featured-books.ts`: seleção estável por sessão e posições das capas.
- `src/app/restored-storefront.css`: movimento e recorte circular da foto.

## Verificação delimitada

- Reprodução inicial: o teste da foto falhou porque a avaliação não tinha elemento de imagem.
- Três testes focados passaram: foto e fallback com avaliação pública sem duplicação; estabilidade da abertura ao navegar e movimento reduzido; seleção única e determinística sem alterar o catálogo de entrada.
- A repetição dos dois cenários de navegador para capturas também passou, incluindo verificação de ausência de overflow horizontal em 390 × 844.
- Build de produção e verificação TypeScript do Next passaram.
- Detector Impeccable: nenhuma ocorrência nos quatro alvos de interface alterados.
- Capturas em `../.impeccable/avatar-abertura/`: `avaliacao.png`, `desktop-home.png`, `desktop-hover.png` e `mobile-home.png`. Usam contas e catálogo simulados em um servidor HTTP de teste; não são dados pessoais nem execução contra o banco real.
- [Revisão Git e Graphify](../../../docs/orelha/reviews/avatar-abertura/review.html).

Não foi executada migração nem alteração no backend nesta etapa.
