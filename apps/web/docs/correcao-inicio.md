# Correção da abertura e das prateleiras — 16/11/2026

O pedido recupera o header arredondado e flutuante, dá personalidade à entrada antes do catálogo e corrige a saída dos livros nas bordas. A abertura usa “Só mais um capítulo.”, um leque das capas fictícias e uma âncora para o catálogo. Pesquisa continua levando diretamente aos resultados. Logo, paleta e demais animações e fluxos foram preservados.

As prateleiras ficaram compactas: no desktop, a expansão aparece abaixo do autor em um portal fora do trilho de rolagem, sem reservar altura nem mover capa, título ou autor. O painel permanece dentro da janela nas bordas e pode cobrir parte do cabeçalho da próxima prateleira. O fade acompanha a porção visível de cada capa; metadados e ações não recebem esse efeito. As setas permanecem, com a barra de rolagem oculta.

No toque, preço e link dos cartões inteiros ficam disponíveis sem hover. Um cartão parcial mantém capa e metadados, mas oculta as ações até entrar por inteiro, preservando a altura da fileira. Setas e foco trazem o cartão à vista. Movimento reduzido desativa as transições e a animação de expansão.

## Evidência e limites

- Build de produção e typecheck concluídos com código 0. Suíte completa: **25/25 em 39,5 s**, incluindo regressão do preço parcial no toque. O novo teste falhou antes da correção e passou depois.
- Revisão independente das capturas e referências do usuário identificou um achado P2: fragmento de preço visível em cartão parcial no toque. A correção usa a presença do cartão no trilho para ocultar as ações com `visibility`, sem alterar a altura.
- A mesma revisão reavaliou `390-toque.png` e `1100-expansao-lateral.png`, confirmou o P2 resolvido, o painel desktop contido na janela e o ritmo compacto. Encerrou sem achado material pendente, com disposição **SHIP neste escopo**.
- Nove capturas em `.impeccable/home-review/`: abertura e catálogo em 1440/390/320px, expansão em 1440px, expansão lateral em 1100px e toque em 390px. A matriz automatizada verifica ausência de overflow horizontal.
- O detector do Impeccable teve uma execução com `[]` antes do ajuste pontual no toque; não foi executado novamente após esse ajuste. Isso não equivale a uma nova aprovação do detector sobre a versão final.

As fontes afetadas são `src/components/home-intro.tsx`, `src/components/catalog.tsx`, `src/components/book-card.tsx`, `src/components/site-header.tsx` e `src/app/globals.css`; a regressão está em `tests/home-refinement.spec.ts` e `tests/shelf-touch.spec.ts`. Esta etapa estende a identidade existente, sem alterar tokens nem definir um novo esquema de metadados de design.

A aplicação continua demonstrativa, com dados fictícios e estado local, sem conexão com a API AdonisJS. A verificação não constitui auditoria WCAG completa. O relato anterior permanece em [verificacao.md](verificacao.md); a cópia protegida por hashes e a revisão Git foram concluídas na worktree `categories-crud`. O build também passou nessa pasta. A mudança preexistente em `.env.example` foi preservada.

A [revisão Graphify](../../../docs/orelha/reviews/correcao-inicio-web/review.html) compara o grafo anterior (1125 nós/2557 relações) com o atual (1141 nós/2611 relações). A extração é estática; relações dinâmicas de React/Next podem não ser inferidas. Como a etapa anterior ainda não foi commitada, o diff Git usa a base da branch e inclui o web acumulado. O [patch desta rodada](../../../docs/orelha/reviews/correcao-inicio-web/ajustes.diff) compara os arquivos com a cópia preservada antes das correções. Nenhum commit, push ou migration foi realizado.
