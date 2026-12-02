# Verificação — marcações e anotações

Base da etapa: `65afd9099e06627bdb7c43c9d97be59d0ed62d80`.
Implementação na árvore de trabalho `codex/categories-crud`, sem commit/push.

## Escopo

CRUD privado de marcadores/destaques/notas com licença ativa, paginação/filtro,
transações e validação do estado completo na edição parcial. Migration/schema/model,
validator, service, controller, transformer, rotas, tipos gerados, guia e HTTP.

O descritivo PDF (seção3.7), SQL05/11 e esqueleto externo foram consultados como
referência. Não foram interpretados como autorização para avançar avaliações ou UI.

## Evidência

- PostgreSQL **16.15** isolado, com porta/credenciais/chave sintéticas; sem usar o
  `.env` ou banco de desenvolvimento. Nenhuma dependência adicional instalada.
- RED antes da implementação: **9 testes falharam por rotas inexistentes**,
  log local ignorado `1794244799636-annotations-4-tests.log`.
- Primeira verificação da integração detectou nome de rota duplicado entre PUT e
  PATCH; PATCH recebeu nome explícito. Focused após correção: **9/9 passaram**,
  log `1794244937588-annotations-4-tests.log`.
- Acrescentados três testes de edições simultâneas, revogação em andamento e
  integridade no PostgreSQL. A primeira suíte completa teve91/92; a falha estava
  no teste que reutilizava um model de licença desatualizado após SQL direto.
  O teste agora recarrega o model antes de reativá-lo, sem alteração na aplicação.
- `npm.cmd run typecheck`: passou, exit0.
- `npm.cmd run lint`: passou, exit0.
- `npm.cmd run build`: passou, exit0 (execução fora do sandbox para cache SWC do Windows).
- Revisão independente, estática e somente leitura: **sem achados relevantes**;
  cobriu privacidade, IDs de outro livro, payload, null/type switch, exclusão,
  locks em relação ao comércio e paginação. O revisor não executou testes.

- Confirmação final: **92/92 testes passaram**, incluindo os **12 novos**.
  Log local ignorado: `.orelha/books-verification/logs/1794245198813-full-4-tests.log`.
  Todas as **10 migrations** foram aplicadas e revertidas no banco isolado;
  PostgreSQL encerrado ao fim. Typecheck e lint repetidos após ajuste do teste: exit 0.
- Graphify **0.9.102**, Python **3.12.10**, extração estática local: base
  **667 nós/1359 relações**, final **715 nós/1483 relações**; delta **48 nós/124 relações**.
- Validação de `review.html`: **7 links locais existentes**, diff com **21 arquivos**,
  sem caminhos privados/excluídos. Artefatos JSON/mapa/call-flow/diff presentes e
  enum gerado conferido. `git diff --check` passou.
- Validação dos arquivos e links no disco, sem inspeção visual interativa no navegador.

## Cobertura

Os12 testes novos cobrem todos os verbos sem token/conta inativa/sem licença;
marcador/destaque e várias marcações na mesma posição; CRUD e exclusão física;
leitores diferentes licenciados; perfis internos; IDs de outro livro; campos
forjados; filtro/paginação; limites de campos, nullable e type switch; livro
indisponível/excluído e arquivo ausente; revogação/regrant; criação/edição
simultâneas; mutações durante revogação; CHECKs/FKs e ausência de unique no par.

## Fluxo e limites

Rotas da biblioteca → auth/conta ativa → validators → controller → serviço
transacional (dono/licença/anotação) → model/tabela → transformer → resposta privada.

- Posições/trechos são texto fornecido pelo cliente, sem parser ou prova de
  correspondência com EPUB/PDF. Não há comparação da ordem de posições.
- Sem tela de leitura. O frontend futuro deve renderizar notas/trechos como texto.
- Last write wins é a ordem de processamento do servidor, sem relógio do aparelho
  ou sincronização offline. POST repetido pode criar outra marcação.
- Sem auditoria administrativa a cada anotação pessoal.
- DELETE exige licença ativa; revogação bloqueia todas as operações sem apagar os
  dados. Softdelete do livro mantém acesso com licença.
- O índice composto do SQL não é unique. Datas guardam milissegundos em vez de segundos.
- `.env.example` tinha mudança local preexistente; foi preservado. `.env*`,
  `.obsidian/`, arquivos privados, dependências e dados de teste ficam fora do grafo.
- Graphify é extração estática; contratos dinâmicos de Adonis/middleware exigem
  conferir rotas/código/diff. A parte interativa do HTML depende de bibliotecas CDN.
