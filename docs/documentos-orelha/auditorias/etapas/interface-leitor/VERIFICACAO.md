# Verificação — interface do leitor

Base: `e0659ce`; implementação local em `codex/categories-crud`.

## Evidência

- Suíte completa: **106/106 testes passaram**, PostgreSQL 16.15 isolado. Log local ignorado: `.orelha/books-verification/logs/1794248182162-full-4-tests.log`.
- Verificação final após as correções: lint, typecheck, build e `git diff --check` concluídos com código 0. A primeira tentativa de lint coincidiu com remoção de diretórios temporários dos testes; a repetição após a suíte passou.
- Sete testes novos: entrega HTTP/proteção dos recursos pessoais; expiração/concorrência de sessão; cabeçalhos/payload; escape de conteúdo/capas; destino do download; falha de navegação; campo `id` no formulário.
- Navegador real em servidor e banco temporários: login, catálogo/detalhes, criação de pedido, aprovação simulada, biblioteca, progresso persistido, avaliação pública com média, criação de marcador, edição para destaque, download autenticado e logout com limpeza dos dados. Download observado como `livro-1.pdf` sintético.
- A recarga voltou ao login como esperado; os dados de progresso e avaliação continuaram após novo login.
- A revisão independente apontou a troca de seção/página antes de um GET concluído; corrigida e coberta por regressão. Reprodução isolada passou de falha para sucesso.
- A conferência visual revelou que o input `name="id"` ocultava `form.id`; corrigido usando `getAttribute('id')`, coberto por teste e confirmado no navegador.
- Servidor temporário e PostgreSQL de teste encerrados. Nenhuma migration nova ou alteração de regra de domínio.

## Graphify

Execução real, código somente, sem backend de linguagem:

```powershell
.\.orelha\graphify-venv\Scripts\python.exe tools/orelha/review_graphs.py interface-leitor --base e0659ce --scope apps/backend --scope README.md --scope docs/12-interface-leitor.md --scope docs/orelha/README.md
```

Base: 770 nós/1626 relações. Resultado: 802 nós/1706 relações. Fluxo com 16 seções e 15 diagramas Mermaid. Rotas e chamadas montadas dinamicamente pelo cliente podem não aparecer como conexões completas; o diff e a verificação no navegador complementam o grafo.

Abra [review.html](../../../../orelha/reviews/interface-leitor/review.html), [grafo](../../../../orelha/reviews/interface-leitor/graph.html), [fluxo](../../../../orelha/reviews/interface-leitor/callflow.html) e [diff](../../../../orelha/reviews/interface-leitor/changes.diff). Os artefatos excluem `.env*`, `.obsidian`, armazenamento e dependências.

Sete links locais da página de revisão conferidos; diff contém cliente, controller e testes da interface, sem arquivos privados.

## Limites

Layout provisório, posições manuais e um livro por pedido na interface. Moderação/reembolso/licenças administrativas continuam pelas APIs existentes. Testes visuais não cobriram todos os casos de erro/paginação; a suíte cobre os contratos e regressões registrados acima. Nenhum commit, push ou alteração de main nesta etapa.
