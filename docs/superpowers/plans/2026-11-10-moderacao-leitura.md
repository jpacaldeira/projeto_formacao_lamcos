# Moderação visual e arquivos do leitor

Pedido: moderação no painel existente; não listar usuários nesta etapa. Garantir download apenas do formato anexado e permitir leitura simples na página.

- [x] Moderação: admin/support; filtros livro/situação, motivo obrigatório, ocultar/restaurar; editor conserva catálogo.
- [x] Download: formato da resposta atual validado, um arquivo por ação; verificados PDF, EPUB e substituição com tela antiga. Duplicação de dois formatos em um clique não reproduzida.
- [x] Leitura: PDF via visualizador nativo quando disponível; EPUB como texto dos capítulos; conteúdo e blobs limpos ao fechar/sair. PDF não renderizou no navegador embutido de testes, limitação indicada na interface e guia.
- [x] Revisão independente com dois achados de recursos EPUB: tamanhos ZIP falsos e multiplicação de capítulos. Corrigidos com limites e regressões. ZIP falsificado reproduzido antes da correção.
- [x] Suíte final: 114/114 testes, banco isolado encerrado; moderação, EPUB, downloads e logout verificados no navegador.
- [x] Lint/typecheck/build finais concluídos com código 0. Graphify real gerado; sete links e hash da biblioteca conferidos.

Sem novas tabelas/regras de domínio. Sem commit/push/merge nesta etapa. Download duplicado entre dois formatos foi relatado, mas a causa ainda não foi reproduzida: backend atual armazena apenas um e-book por livro.
