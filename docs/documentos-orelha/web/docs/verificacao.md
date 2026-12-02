# Verificação da demonstração web

Data: 16/11/2026. Escopo: extensão dos protótipos aprovados do Orelha, preservando logo, tokens e identidade existentes. Este relatório consolida as evidências fornecidas pela implementação e pelas revisões independentes; a redação documental não executou testes adicionais.

## Resultados registrados

| Verificação | Evidência | Alcance |
| --- | --- | --- |
| Build de produção | Código de saída 0 | Compilação da aplicação Next.js com Webpack neste ambiente Windows. |
| Typecheck | Código de saída 0 | Verificação estática dos tipos. |
| Suíte de testes | 19/19 em 29,7 s | Última execução da suíte antes da inclusão do caso de toque. |
| Caso adicional de toque | 1/1 em 1,2 s | Contexto com `isMobile` e `hasTouch`, viewport de 390 × 1000. |
| Dependências de produção | `npm audit --omit=dev`: zero vulnerabilidades | Resultado após epub.js 0.3.93, override de `@xmldom/xmldom` 0.9.12 e PDF.js 6.5.438. |
| Revisão visual final | 20 PNG inspecionados; nenhum achado material | Disposição: SHIP para demonstração local. |

São 20 casos cobertos em duas execuções: 19/19 e 1/1. Não houve uma execução conjunta de 20/20. O resultado do audit se refere às dependências de produção e ao momento da execução; não constitui auditoria de segurança da aplicação.

## Fluxos e estados cobertos

Os testes exercitam compra atômica e recusa, carrinho e biblioteca consistentes, persistência e recuperação de estado, busca aproximada, retorno interno seguro, acesso ao leitor e ausência de armazenamento de senhas. Também abrangem avaliação e download demonstrativo, perfil, navegação e recursos do leitor.

O leitor é verificado com EPUB válido e inválido, restrição de scripts no sandbox, PDF e redimensionamento. A matriz visual cobre larguras de 1440, 390 e 320 px, ausência de overflow horizontal, foco/teclado, contraste e movimento reduzido. O caso de toque confirma preço e link do catálogo sem depender de hover em contexto móvel com suporte a toque.

## Revisão independente e correções

O diagnóstico inicial dos protótipos retornou 28 sinais de qualidade, incluindo sobreposição e falsos positivos; não eram 28 defeitos independentes. Na nova fonte, o detector retornou `[]` antes de uma pequena correção posterior de contraste no CSS. Ele não foi executado novamente após essa correção, conforme o fluxo da skill.

A revisão estática independente levou às seguintes correções: cancelamento do checkout após desmontar a tela; tratamento de EPUB inválido; consistência dos livros iniciais adquiridos; proteção do leitor; validação do retorno interno; redimensionamento do PDF; e progresso ao abrir painéis do leitor.

A revisão visual final, identificada como `frontend_finish_review_final`, examinou os 20 PNG atuais após os ajustes de contraste da ação principal e do perfil. Responsividade e foco foram considerados adequados, sem achado material para a demonstração local. Uma revisão anterior interrompida pelo limite de uso foi substituída por outra em contexto fresco, que concluiu a análise.

As capturas ficam em [../.impeccable/review/](../../../../apps/web/.impeccable/review): 19 da matriz de telas e [uma de toque em 390 × 1000](../../../../apps/web/.impeccable/review/390-touch-catalogo.png). A primeira captura de toque foi inconclusiva; a atual foi refeita com movimento reduzido e espera de dois frames antes da captura, e validada na revisão final. A inspeção documental confirmou a presença dos 20 arquivos PNG.

## Limites da entrega

- API AdonisJS ainda não integrada. Autenticação, compra, perfil e licenças são demonstrações locais no navegador, sem autorização real ou cobrança.
- A aplicação não armazena senhas, tokens ou dados de cartão. Os dados editoriais e as amostras são fictícios.
- O download do catálogo é uma amostra TXT explicitamente identificada. Não representa entrega protegida de uma edição EPUB/PDF.
- EPUB/PDF locais são abertos no navegador, sem upload. PDF preserva a apresentação do arquivo; não há promessa de refluxo ou troca de sua tipografia.
- Administração, Expo, pagamentos reais, recuperação de senha e perfis públicos continuam fora desta etapa.
- A revisão de acessibilidade abrange as verificações descritas acima; não é uma auditoria WCAG completa.

## Pendências de fechamento

As fontes foram copiadas para `apps/web` da worktree `categories-crud`, branch `codex/categories-crud`. A revisão Git conferiu o escopo e preservou a alteração preexistente em `apps/backend/.env.example`. O símbolo aprovado foi comparado por SHA-256 e permaneceu idêntico.

A revisão Graphify 0.9.102 foi executada com extração estática local e backend de linguagem desligado: base de 924 nós/2047 relações, resultado de 1125 nós/2557 relações. O diff está limitado a `apps/web`; os grafos incluem o contexto de código do projeto. Relatório, grafo, fluxo de chamadas e links locais foram conferidos em [revisão Graphify](../../../orelha/reviews/consolidacao-web/review.html). Chamadas dinâmicas de React/Next e Adonis podem não ser totalmente inferidas. PDFs e imagens não foram analisados semanticamente; a extração foi somente de código.

O mapa estrutural foi gerado antes deste fechamento documental; apenas o diff foi atualizado depois, sem mudança no código de UI. Dependências foram instaladas pelo lockfile na worktree. Nenhum commit, push, migração ou teste de backend foi realizado.
