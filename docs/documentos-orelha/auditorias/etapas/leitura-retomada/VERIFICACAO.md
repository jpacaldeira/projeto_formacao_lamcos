# Verificação — URL assinada e retomada

Base: `830af14`; implementação local em `codex/categories-crud`.

## Requisito e correção

Foi consultado o descritivo original, páginas físicas 1, 5 e 8 (seções 3.7 e 5.4): URL assinada de curta duração para o arquivo, retomada de página/CFI e envio periódico/ao fechar. O leitor anterior usava plugin PDF/blob e uma prévia textual EPUB, sem integrar o progresso.

Abertura agora retorna formato, progresso próprio e horário do servidor junto da URL assinada de 300 segundos. PDF.js usa essa URL e Bearer e renderiza em canvas; epub.js usa a mesma proteção e fornece CFI. Assinatura, licença, dono e versões continuam validados no servidor. Nenhum arquivo/rota foi tornado público.

## Verificação

- Suíte final: **120/120 passou**; log local ignorado `.orelha/books-verification/logs/1794330952061-full-4-tests.log`. PostgreSQL 16.15 isolado, 11 migrations de teste revertidas e servidor encerrado.
- Typecheck, lint, build e `git diff --check`: código 0.
- Seis testes novos: engine PDF pela URL/Bearer e retomada; abertura/progresso/fechamento do cliente; fila e posição final durante fechamento; cancelamento de engine pendente/tardio; resposta de abertura com progresso isolado; rejeição de progresso antigo/duplicado/futuro. O teste de assets HTTP também cobre as novas bibliotecas.
- Revisão independente apontou race no `pagehide` e ausência de cancelamento durante abertura. Corrigidos com `capturedAt` monotônico comparado sob lock no servidor, AbortController e descarte de engine tardio. Fechar também aguarda alterações de posição que cheguem durante o salvamento.
- A primeira suíte após as mudanças teve falha do Lucid ao liberar advisory lock de migration através do pool, antes de alguns testes. A preparação foi corrigida para migrar uma vez, truncar entre casos e usar `--disable-locks` somente nos comandos internos do banco isolado de testes. Configuração de migrations da aplicação não foi alterada. A repetição passou integralmente em 30 segundos.

## Navegador real

Servidor temporário e arquivos sintéticos, sem usar o banco de desenvolvimento:

1. PDF de três páginas, progresso já salvo em `2`: renderizou a página 2 no navegador embutido (que não renderizava o plugin anterior).
2. Avanço para página 3, fechamento e nova abertura: retomou **página 3 de 3**. Após novo login e cancelamento de uma abertura, abriu novamente na página 3.
3. EPUB longo de dois capítulos: avançou até **capítulo 1, página 3**, fechou e reabriu no mesmo trecho. CFI antes/depois idêntico: `epubcfi(/6/2!/4/18/1:0)`.
4. Iframe EPUB observado com sandbox `allow-same-origin`, sem `allow-scripts`; zero elementos script no documento renderizado. Conteúdo sintético continha script e imagem externa; não foi executado script.
5. Cancelamento durante abertura: diálogo fechou e controles da biblioteca voltaram a responder. Reabertura posterior bem-sucedida.
6. Logout e encerramento de servidor/PostgreSQL temporários confirmados.

## Artefatos

Graphify real, código somente: **826 nós/1762 relações → 846 nós/1818 relações**. Fluxo com 16 seções e 15 diagramas Mermaid. Bibliotecas minificadas/fontes/WASM são de terceiros e ficam fora da análise arquitetural/diff da revisão; manifesto e README de versões/hashes estão incluídos. Chamadas dinâmicas do navegador podem não aparecer completamente no grafo.

[Revisão](../../../../orelha/reviews/leitura-retomada/review.html) · [Grafo](../../../../orelha/reviews/leitura-retomada/graph.html) · [Fluxo](../../../../orelha/reviews/leitura-retomada/callflow.html) · [Diff](../../../../orelha/reviews/leitura-retomada/changes.diff).

Os 208 arquivos de leitura têm hashes em `apps/backend/public/leitor/vendor/reader-libraries.json` e licenças junto dos arquivos. Não há CDN em execução. Nenhuma migration nova, commit, push ou alteração de main nesta etapa. A alteração local preexistente de `.env.example` foi preservada e excluída dos relatórios.

## Limites

Percentual EPUB é estimado por capítulo/página; CFI identifica o trecho. `pagehide` é envio de melhor esforço do navegador; fechamento pelo botão aguarda salvamento. URL curta protege novos acessos ao arquivo, sem apagar bytes já carregados (não há DRM). CFI inválido para um arquivo substituído pode iniciar no começo. Marcações continuam disponíveis pelos formulários e API; esta correção trata abertura/retomada, não seleção de texto/anotações dentro do visualizador.
