# Sistema visual herdado

Fonte de autoridade: protótipos aprovados no chat, especialmente catalogo-livraria.html, carrinho-livraria.html e biblioteca-leitor.html, e sete capturas de 17/11/2026. Consolidação do mesmo mundo visual, sem nova identidade.

- Fundo #1b1b28; superfície #272635; creme #fff5d6; texto #eeeaf2; secundário #bcb7ca. Ação principal creme/azul; estados de erro e sucesso distintos.
- Header flutuante, arredondado e levemente translúcido, com margens laterais; logo à esquerda, pesquisa central, carrinho externo ao grupo da pesquisa com contador e conta à direita. Pesquisa em segunda linha no celular. SVG aprovado preservado.
- UI em Arial/Helvetica/sans; Georgia/serif nas capas editoriais, nos títulos de destaque de perfil, detalhes e comércio e no texto do leitor. Controles e metadados permanecem sans. Capas editoriais fictícias reaproveitadas, sem prometer livros reais.
- Cartões inteiros e centralizados, com título, autor, preço e ação alinhados ao centro; primeiro e último cartão têm espaço para a superfície e o botão completos. Capa estável; expansão inferior animada no desktop, abaixo do autor e dentro do mesmo cartão e trilho, com espaço de recorte compensado por margem negativa para preservar o ritmo compacto. O cartão expandido tem uma única superfície contínua da capa ao botão, mantendo capa/título/autor imóveis; apenas uma expansão fica ativa por vez, enquanto a anterior termina a saída suavemente. A expansão acompanha a rolagem nativamente e permanece enquanto houver ponteiro ou foco nela; fecha ao sair dessa área. Pode sobrepor parte do cabeçalho da próxima prateleira. No toque, preço e link dos cartões inteiros ficam visíveis; cartões parciais ocultam essas ações até entrarem por inteiro, preservando a altura da fileira.
- Fade progressivo nas capas que entram e saem das prateleiras, sem apagar metadados. Setas acessíveis e foco trazem o cartão inteiro à vista; barra de rolagem oculta. Sem zoom de capa.
- Detalhes: capa à esquerda; sinopse e compra à direita; ficha da edição e avaliações abaixo. Carrinho com lista rica de capas e dados, sugestões e resumo separado; o topo creme do resumo pertence ao painel aprovado, sem se tornar acento obrigatório de outros componentes. Biblioteca em grade; menu privado com avaliação e download da amostra precede leitor.
- Perfil: faixa de identidade, avatar sobreposto, nome editorial e superfícies de livro/autor favoritos. Configurações funcionais: Perfil/Conta/Compras/Suporte, com prévias dos favoritos e FAQ. Aparência é controlada no leitor; não há aba Leitura nas configurações. Favoritos e visibilidade ficam identificados como preferências locais, sem prometer perfil público real.
- Leitor: Papel (#f2e8d1/#24334b) padrão, Orelha azul, Branco e Preto. Barra própria. Duas páginas apenas em espaço suficiente; painéis não comprimem texto a ponto de prejudicar leitura.
- Motion de rotina 160–220ms. No catálogo, revelação contínua do cartão até 320ms, saída de 180ms e fade das capas de 300ms; sem zoom ou deslocamento de capa/título. Reduced motion remove animações. Teclado, foco, labels e mensagens de erro obrigatórios.

Modo Operate na loja/conta e Read no leitor. Telas implementadas em componentes compartilhados, Tailwind v4 e primitivas Radix/shadcn. Nenhum gold accent decorativo novo.

Restauração e evidências: [docs/restauracao-paineis.md](docs/restauracao-paineis.md).
