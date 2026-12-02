# Contrato da interface consolidada

## Direção herdada

**Tese:** a capa e o livro conduzem a descoberta. Consolidar as telas aprovadas em uma jornada de leitura, sem introduzir uma nova marca ou painel corporativo.

**Identidade:** azul escuro #1b1b28, creme #fff5d6, superfícies #272635; Georgia/serif nas capas e nos títulos editoriais de perfil, detalhes e comércio; UI funcional Arial/Helvetica/sans. Símbolo SVG aprovado no chat preservado byte a byte.

**Jornada:** catálogo público → detalhes → carrinho → acesso demonstrativo se necessário → checkout simulado → pedido aprovado → biblioteca → menu do livro com avaliação/download da amostra → leitor dedicado. Voltar ao menu mantém posição; sair da conta não apaga a demonstração.

**Primeira tela:** cabeçalho flutuante e arredondado, com marca à esquerda, pesquisa agrupada ao centro e carrinho externo ao grupo da pesquisa/conta à direita. No celular, pesquisa em segunda linha. Abertura editorial “Só mais um capítulo.”, leque de capas e convite “Encontre sua próxima leitura” levam à âncora do catálogo. Resultados de pesquisa abrem diretamente, sem a abertura.

**Forma:** extensão dos layouts aprovados. Cartões inteiros e centralizados, incluindo primeiro/último, com preço e botão legíveis. Prateleiras compactas, sem altura reservada para expansão no desktop. A expansão é filha do próprio cartão e acompanha o scroll nativo; o recorte do trilho tem espaço extra com margem negativa compensatória, mantendo capa/título/autor imóveis e o ritmo entre fileiras. O fundo e o preço não são reposicionados por JavaScript. A sobreposição parcial ao cabeçalho da próxima prateleira é permitida. No toque, cartões inteiros mantêm preço e link em fluxo; cartões parciais mostram capa e metadados, com ações ocultas até entrarem inteiros. Setas e foco trazem o cartão à vista. Sem zoom na capa.

**Continuação da prateleira:** fade progressivo de opacidade, nitidez e saturação nas capas que entram e saem; o efeito de borda não cobre título, autor ou preço. Setas controlam o deslocamento, sem barra de rolagem visível. Movimento reduzido remove transições e animação de expansão.

**Demais painéis:** detalhes conservam capa/sinopse/compra; carrinho reúne lista rica, sugestões e resumo separado. Perfil conserva faixa, avatar e favoritos; configurações contêm Perfil/Conta/Compras/Suporte com ações úteis, prévias e FAQ. A antiga aba Leitura foi removida; aparência continua no leitor dedicado.

**Alcance:** mesmos tokens, capa, botão, campo, cabeçalho e dados em todas as telas. Leitor tem chrome próprio e quatro temas independentes, com Papel padrão. Demo é explícito; nenhum controle promete integração ainda ausente.

## Limites de produto

- Catálogo, autores, avaliações e texto das amostras são fictícios.
- Compras e perfil são locais ao navegador; senhas e cartões não são salvos. Isso não é autorização real e não deve ser publicado como loja pronta.
- Favoritos são opcionais. Avatar aceita PNG/JPEG/WebP de até 1 MB, com prévia antes de salvar. A prévia de visitante de um perfil privado oculta foto, iniciais, nome, data de ingresso, favoritos e avaliações; não publica um perfil real.
- Conta permite editar o e-mail local e experimentar validação de senha fictícia, sem alterar credenciais ou armazenar a senha. Compras e Suporte explicam os limites e ligam aos pedidos locais.
- Arquivos locais usam epub.js e PDF.js, sem upload. EPUB não permite scripts no iframe. PDF mantém a apresentação original; não prometer alteração de fonte/refluxo do PDF.
- Revisão de acessibilidade usa navegador/teclado/labels e responsividade, sem alegar auditoria WCAG completa.
- Integração com API, pagamentos reais, perfis públicos, download protegido das edições, recuperação de senha e dashboards continuam fora desta entrega.

## Evidência e ajustes

Diagnóstico independente A/B dos protótipos: padronizar marca/header e estado; ampliar texto funcional; corrigir expansão e próximos passos após compra. Detector inicial retornou 28 sinais de qualidade, com sobreposição e falsos positivos; não eram 28 bugs independentes.

Revisão estática independente da nova fonte levou a guard de livros adquiridos, tratamento de EPUB inválido, cancelamento de checkout ao sair, retorno interno validado e consistência dos livros iniciais. Também foram ajustados resize de PDF e conclusão ao abrir painéis.

As capturas finais e o resultado dos testes ficam documentados na revisão da etapa. No Windows deste ambiente, o processo CSS do Turbopack falhou; os scripts usam o Webpack suportado pelo Next.js.

A correção da abertura e das prateleiras de 16/11/2026 está em [correcao-inicio.md](correcao-inicio.md), com a revisão independente e os limites da verificação. Logo, paleta e demais fluxos permanecem na identidade aprovada.

A correção do fundo contínuo no cartão expandido está em [cartao-unico.md](cartao-unico.md), com capturas, testes e revisão Graphify.

A correção de continuidade e saída de 17/11/2026 está em [continuidade-cartao.md](continuidade-cartao.md). Ela substitui o fechamento automático durante scroll e o portal usados anteriormente.

A [restauração dos painéis aprovados de 17/11/2026](restauracao-paineis.md) recompõe o site inteiro a partir dos HTMLs e sete capturas do usuário, preservando a continuidade acima. O relatório registra 44 capturas, validações locais e parecer visual independente `ship`, limitado ao escopo restaurado.
