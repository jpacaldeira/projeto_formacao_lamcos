# Leitura pela URL assinada com retomada

Correção autorizada: a leitura anterior não abriu para o usuário e não atendia à retomada do item 5.4 do descritivo.

Referência lida: `descritivo-livraria-ebooks (1).pdf`, páginas físicas 1, 5 e 8: arquivo privado liberado por URL assinada curta, página PDF/CFI EPUB, posição enviada periodicamente e ao fechar.

- [x] URL assinada de cinco minutos com Bearer/licença/versões preservadas; formato, horário do servidor e progresso do dono incluídos na abertura.
- [x] PDF.js/epub.js locais usando URL assinada com Authorization; PDF em canvas, EPUB paginado com CFI.
- [x] Retomada, debounce, intervalo e fechamento; capturedAt opcional monotônico protege contra autosave atrasado; abertura cancelável.
- [x] Sandbox/CSP e normalização ZIP limitada antes de JSZip; scripts removidos e rede externa bloqueada.
- [x] Revisão independente identificou race de pagehide e falta de cancelamento; corrigidos com regressões. Fechamento também aguarda mudanças ocorridas durante uma gravação pendente.
- [x] Navegador: PDF abriu na página 2, avançou para 3 e reabriu na 3; EPUB avançou e reabriu na mesma página e CFI; cancelamento e nova abertura confirmados.
- [x] Suíte final 120/120; test bootstrap passou a migrar uma vez e truncar entre casos para evitar advisory locks circulando entre conexões. Apenas testes usam disable-locks.
- [x] Build/lint/typecheck/diff check finais aprovados. Graphify real gerado e verificação registrada em `docs/orelha/reviews/leitura-retomada/VERIFICACAO.md`.

Decisões: a URL assinada curta é a URL do arquivo, conforme o descritivo; mantida a proteção Bearer já existente. Interface permanece simples em `/leitor`; não iniciar migração para Next.js/mobile nem funcionalidades administrativas. Nenhuma migration, commit ou push nesta etapa.
