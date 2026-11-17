# Setas e símbolo — 17/11/2026

A área de overflow transparente da prateleira anterior interceptava as setas das prateleiras seguintes. A reprodução confirmou o problema no segundo carrossel e nos posteriores, em desktop e toque. `src/app/restored-storefront.css` eleva apenas `.shelf-controls` a 72, acima dos cartões expandidos (71) e abaixo do header (80). O ritmo compacto e a expansão foram preservados.

`public/orelha-simbolo.svg` mantém o desenho aprovado, agora com páginas transparentes, contorno creme e preenchimento apenas na dobra, com sombra discreta. Capturas em `.impeccable/setas-logo/`; detector Impeccable executado uma vez: `[]`.

Build de produção e TypeScript passaram. Dez testes existentes de motion, scroll, layout e superfície contínua passaram. Os dois cenários de `tests/shelf-controls.spec.ts` verificam todas as prateleiras, ida e volta até os extremos, em 1440 e 390 px; controles desabilitados quando todos os livros cabem não precisam receber cliques.

[Revisão Git/Graphify](../../../docs/orelha/reviews/setas-logo/review.html). Extração estática de código; não substitui os testes de interação. A inspeção visual do símbolo foi feita no header e ampliado, sem alterar as demais telas.

Publicação em duas etapas solicitadas: a interface anteriormente aprovada foi salva primeiro na main em `03c5eec`; estas correções seguem em commit posterior na `codex/categories-crud`. A alteração preexistente de `.env.example` fica fora desses commits.
