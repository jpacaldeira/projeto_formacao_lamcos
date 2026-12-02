# Upload de capa e e-book

Pedido: completar uploads no catálogo e permitir experimentar pelo painel.
Decisões técnicas delegadas ao agente; fluxo Orelha/execução nativa.

1. Testar por HTTP os novos endpoints: cover/ebook POST e DELETE, auth/permissões,
   validação, publicação, substituição, rollback/auditoria e armazenamento privado.
2. Usar Drive local separado: bookCovers público (JPG/PNG/WebP, 2 MB), ebooks
   privado sem rota de arquivos (PDF/EPUB, 20 MB). Multipart total 25 MB.
   Conferir extensão e assinatura; EPUB exige mimetype inicial sem compressão.
   Não extrair ZIP nem interpretar documentos. Não se trata de antivírus ou
   validação completa de PDF/EPUB.
3. Gravar arquivo com UUID, atualizar livro/auditoria sob lock na mesma transação,
   limpar upload novo em falha e antigo após commit. Falha de limpeza é registrada.
   Livro publicado mantém requisitos; remoção de mídia retorna erro até despublicar.
   Formato com e-book é determinado pelo arquivo e protegido contra alteração JSON.
4. Resposta adiciona coverUrl e hasEbook, sem caminhos/chaves privadas. Painel ganha
   diálogo de arquivos, capa na lista e envio multipart separado do cadastro JSON.
5. Executar suíte em PostgreSQL descartável, typecheck/lint/build, revisão independente
   e Graphify. Sem novas migrations. Sem commit/push até pedido específico.

Licenças, downloads do leitor/URLs assinadas e novas permissões da biblioteca serão
tratados com o módulo correspondente. Nenhuma rota pública de e-book será criada.
