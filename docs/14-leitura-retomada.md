# Leitura com URL assinada e retomada

Corrige a prévia anterior, que dependia do plugin PDF do navegador e abria o EPUB no início. O item 5.4 do descritivo exige URL assinada de curta duração para o arquivo, retomada da posição e sincronização periódica/ao fechar. O item 3.7 define página para PDF e CFI para EPUB.

## Como testar

1. Em `/leitor`, entre com leitor que possua licença ativa. Abra um livro da biblioteca e clique **Ler PDF/EPUB na página**.
2. O PDF renderiza em canvas, com página anterior/próxima e campo para ir a uma página. O EPUB usa epub.js, com paginação e seletor de capítulo.
3. Avance algumas páginas. Aguarde **Progresso salvo** ou clique **Fechar leitura**, que aguarda o salvamento.
4. Reabra o livro. O PDF volta à página salva; o EPUB volta ao mesmo CFI (localizador do trecho). O formulário de progresso também acompanha a leitura automaticamente.
5. Recarregue/entre novamente e repita a abertura para conferir a posição armazenada na API. Se a licença for revogada, novas aberturas e salvamentos serão negados.

Não é necessário instalar dependências adicionais ou executar novas migrations para esta correção: bibliotecas do navegador são distribuídas localmente no repositório.

## Abertura protegida

`POST /api/v1/library/:bookId/access` verifica licença/arquivo e retorna:

```json
{"data":{"url":"/api/v1/library/1/file?...assinatura...","expiresIn":300,"format":"pdf","serverTime":"2026-11-10T12:00:00.000Z","progress":{"position":"12","percentage":40,"lastDevice":"web","updatedAt":"..."}}}
```

`progress` é `null` antes da primeira gravação. O leitor usa diretamente essa URL assinada para obter o documento e envia Bearer no cabeçalho. A URL permanece vinculada ao usuário, licença, versão da licença e versão do arquivo. Sem token, com outro leitor, assinatura alterada/expirada ou licença revogada, o acesso continua negado. A rota de arquivo não foi tornada pública.

A URL do **arquivo** expira em cinco minutos; a tela do leitor permanece em `/leitor`. Cada nova abertura solicita outra URL. A expiração não remove da memória um arquivo já carregado, coerente com o escopo sem DRM do projeto.

## Renderização e posições

- PDF.js renderiza o PDF sem depender de plugin/iframe do navegador. A posição é o número real da página do documento, limitado entre 1 e o total de páginas do arquivo (não o campo comercial `pageCount`).
- epub.js renderiza os capítulos e fornece CFI em cada mudança de localização. O percentual é uma estimativa por capítulo e página; o CFI preserva o trecho, mesmo com diferenças de paginação entre telas. Uma posição numérica EPUB antiga é interpretada como capítulo; CFI incompatível com um arquivo substituído recebe aviso e começa no início.
- O EPUB é extraído com limites e reempacotado antes do JSZip para não reutilizar tamanhos ZIP falsificados. Há limite de 1000 arquivos, 20 MiB por recurso, 64 MiB descompactados, além dos limites de texto/estrutura já existentes. Scripts/handlers e frames do livro são removidos; iframe não recebe `allow-scripts`; CSP bloqueia rede externa e formulários. Estilos, fontes e imagens internos podem ser usados.
- **Fechar leitura** libera o documento/worker/iframe; durante a abertura também é possível cancelar sem esperar o arquivo terminar de carregar.

## Salvamento e concorrência

A posição muda com a navegação. Há debounce de 800 ms, conferência periódica a cada dez segundos e salvamento aguardado ao fechar o livro. Erros ficam visíveis; em falha de conexão, fechar não descarta a posição silenciosamente. Ao encerrar a aba, há envio `keepalive` de melhor esforço; navegadores podem impedir requisições no encerramento, por isso também existem os salvamentos durante a leitura.

O campo opcional `capturedAt` no PUT de progresso registra o instante da mudança de página, em UTC. O cliente ajusta o relógio pelo `serverTime` da abertura e garante instantes crescentes por sessão. O serviço compara esse instante com `updated_at` sob os locks existentes: requisição atrasada/duplicada não sobrescreve posição mais recente. Horário inválido ou mais de 30 segundos no futuro é rejeitado. Clientes antigos sem `capturedAt` continuam usando o horário do servidor. Nenhuma coluna foi adicionada.

## Arquivos e bibliotecas

| Arquivo | Responsabilidade |
| --- | --- |
| `apps/backend/app/services/library_service.ts` | URL assinada, formato atual e horário do servidor |
| `apps/backend/app/controllers/library_controller.ts` | Progresso do dono na resposta de abertura |
| `apps/backend/app/services/reading_progress_service.ts` e `app/validators/reading_progress.ts` | Ordenação por instante capturado, mantendo compatibilidade |
| `apps/backend/public/leitor/app.js` | Ciclo de leitura, retomada, fila de salvamento e cancelamento |
| `apps/backend/public/leitor/reader-engine.js` | PDF.js/epub.js, navegação e localização |
| `apps/backend/public/leitor/epub-reader.js` | Validação e normalização limitada do ZIP |
| `apps/backend/app/controllers/reader_panel_controller.ts` e `start/routes.ts` | Assets locais dos visualizadores, com caminhos restritos |
| `apps/backend/public/leitor/vendor/reader-libraries.json` | Versões e hashes de bibliotecas/assets |

Fontes oficiais: [PDF.js](https://mozilla.github.io/pdf.js/examples/), [epub.js](https://github.com/futurepress/epub.js), [JSZip](https://github.com/Stuk/jszip), [fflate](https://github.com/101arrowz/fflate). Licenças acompanham os arquivos em `vendor/`. As bibliotecas são obtidas do registro npm; nenhuma CDN é necessária em execução.
