# Verificação — moderação visual e leitura

Base Git: `e65df54`, implementação local em `codex/categories-crud`.

## Testes

- Suíte final **114/114 passou**, PostgreSQL 16.15 isolado; 11 migrations de teste revertidas e banco encerrado. Log local ignorado: `.orelha/books-verification/logs/1794328515780-full-4-tests.log`.
- Lint, typecheck e build finais concluídos com código 0; sintaxe e revisão de diff conferidas. Sete links locais da página Graphify e hash SHA-256 da distribuição fflate verificados.
- Oito testes adicionados: três de moderação (perfis/comandos/filtros/escape), um de download com formato antigo na tela e quatro de EPUB (origem dos caminhos, extração limitada, tamanho ZIP falsificado e spine excessivo). Assets EPUB também foram incluídos no teste HTTP existente.
- Revisão independente identificou dois casos de abuso de recursos na prévia: tamanho original ZIP falso e referências excessivas/repetidas de capítulos. Correções: validar ambos os tamanhos e coerência de entradas armazenadas, conferir bytes extraídos, limitar capítulos/texto e rejeitar caminhos repetidos. ZIP com tamanho original falsificado foi reproduzido falhando antes e passando após a correção.

## Navegador

Servidor temporário com livros/contas/documentos sintéticos, sem usar banco de desenvolvimento:

- Atendimento entrou no painel e recebeu apenas Moderação, sem CRUDs de catálogo; ocultou com motivo e restaurou a avaliação. A lista mostrou situação e motivo correspondentes. Permissões de administrador/editor são cobertas pelos testes do cliente e da API.
- EPUB abriu em diálogo, mostrou texto e permitiu escolher o segundo capítulo. Um script e imagem externa presentes no capítulo sintético não foram inseridos na interface; o texto foi exibido.
- Downloads observados: livro PDF em `livro-1.pdf`, livro EPUB em `livro-2.epub`. O teste unitário conta exatamente um link acionado por ação para ambos os formatos.
- Substituído o anexo do livro #1 por EPUB com a tela antiga ainda mostrando PDF: a ação baixou `livro-1.epub`, confirmando que usa o formato atual da resposta.
- O relato original de dois formatos em um clique não foi reproduzido. A correção comprovada foi extensão incorreta quando o anexo muda com a tela aberta; não é afirmada uma causa não observada para o relato original.
- PDF criou o iframe com URL blob válida, mas o navegador embutido de teste não renderizou seu conteúdo. Isso é uma limitação da conferência visual, indicada no guia e no texto de ajuda da tela. O download PDF foi confirmado. Não foi incluído um motor PDF próprio.
- Logout de leitor/atendimento confirmado; servidor temporário e PostgreSQL encerrados.

## Graphify

Execução real, somente código, sem backend de linguagem. Base: 802 nós e 1706 relações. Final: 826 nós e 1762 relações. Fluxo com 16 seções e 15 diagramas Mermaid. Biblioteca vendorizada excluída da extração arquitetural; licença e hash registrados no repositório. Chamadas dinâmicas de frontend podem não aparecer como relações completas, portanto o grafo é complementar ao diff e aos testes.

Abra [revisão](../../../../orelha/reviews/moderacao-leitura/review.html), [grafo](../../../../orelha/reviews/moderacao-leitura/graph.html), [fluxo](../../../../orelha/reviews/moderacao-leitura/callflow.html) e [diff](../../../../orelha/reviews/moderacao-leitura/changes.diff).

Sem alterações no banco de dados da aplicação; sem commit, push ou atualização de main. A alteração local preexistente de `.env.example` foi preservada e não incluída nos artefatos.
