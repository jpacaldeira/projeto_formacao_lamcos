# Correção da tela cheia e CSS do leitor

Data da verificação: 11/11/2026. Base: `bb39a4e`.

## Diagnóstico reproduzido

O botão executava `requestFullscreen()` no próprio `HTMLDialogElement`. No Chrome, a chamada real rejeitou com `TypeError: Dialog elements are invalid`, enquanto a interface mostrava “Não foi possível ativar a tela cheia neste navegador.” A mensagem ocultava um erro da implementação.

A [especificação da Fullscreen API](https://fullscreen.spec.whatwg.org/#dom-element-requestfullscreen) proíbe usar um elemento `dialog` como alvo. O suporte do navegador estava disponível.

## Alterações

- `apps/backend/public/leitor/index.html`: envolve todo o conteúdo da leitura em `div#reading-content`, mantendo o diálogo e sua identificação acessível.
- `apps/backend/public/leitor/app.js`: solicita tela cheia ao conteúdo; sincroniza botão e estado; Escape sai da tela cheia mantendo a leitura; fechar encerra ambos. O redimensionamento ignora sessões encerradas e captura erros síncronos e assíncronos. A mensagem de falha não atribui automaticamente o problema ao navegador.
- `apps/backend/public/leitor/styles.css`: aplica o CSS enviado pelo usuário. As únicas adaptações funcionais ao texto fornecido são os seletores `#reading-content:fullscreen`, o fundo branco e a cor do conteúdo nessa condição. A comparação após normalização pelo Prettier confirmou essa equivalência.
- `apps/backend/tests/unit/reader_panel.spec.ts`: quatro testes de regressão para alvo permitido, entrada/saída, Escape/fechamento, rejeição sem perda de leitura e sessão encerrada durante o redimensionamento.

`reader-engine.js` não precisou ser modificado. A correção de paginação do usuário foi preservada.

## Verificações executadas

- **15 testes unitários do leitor passaram**, incluindo os quatro casos novos e os testes existentes de progresso, cancelamento, download e proteção da sessão. Execução direta do Japa, sem bootstrap de banco.
- **Typecheck passou**: `node node_modules/typescript/bin/tsc --noEmit`, em `apps/backend`.
- **Lint dos arquivos JS/TS alterados passou**: `public/leitor/app.js` e `tests/unit/reader_panel.spec.ts`.
- **Chrome e Edge passaram na verificação em navegador**, usando o HTML/CSS/JS da aplicação, PDF de três páginas e EPUB com dois capítulos: entrar e sair da tela cheia, navegar, Escape mantendo a leitura, fechar, salvar e retomar. O alvo real de `document.fullscreenElement` passou a ser `reading-content`.
- Verificados login, catálogo e largura de celular de 390 px, sem rolagem horizontal.
- Revisão independente do diff e da integração com o motor: nenhum achado P1/P2.
- Revisão Git dos arquivos alterados, sem erros de whitespace nos arquivos de implementação.

Os testes de navegador usaram respostas locais de API para dados e progresso. Não foram migrações, testes de permissões do backend ou validação de URLs assinadas reais. Nenhum banco do usuário foi usado. Tela cheia nativa foi conferida em navegadores desktop; o viewport de celular verifica o CSS, não um aparelho físico.

O diagnóstico, o servidor local temporário e as capturas brutas ficam em `.orelha/stages/correcao-tela-cheia/`, diretório ignorado. Todos os processos de navegador e do servidor temporário foram encerrados.

## Prévias verificadas

- [Catálogo com o CSS enviado](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/catalogo.png).
- [EPUB na tela cheia nativa](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/epub-tela-cheia.png).
- [Catálogo no viewport de celular](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/celular.png).

## Graphify

[Revisão visual](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/review.html), [mapa](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/graph.html), [fluxo de chamadas](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/callflow.html) e [diff do Git](../../../../orelha/reviews/correcao-tela-cheia-css-leitor/changes.diff).

O Graphify foi realmente executado: **850 nós e 1.828 relações** na base e no estado final. Não houve delta estrutural: o reparo muda o alvo da API e o corpo das funções sem acrescentar relações reconhecidas pelo extrator. O diff e os testes são a evidência dessa correção. A parte interativa do grafo usa bibliotecas por CDN.
