# Orelha — harness da livraria

Status: desenho aprovado e entrega inicial concluída. O `AGENTS.md` associa o Orelha automaticamente ao repositório; o harness, os guias e as revisões Graphify estão prontos.

## Objetivo

Criar uma forma de trabalhar neste repositório chamada **Orelha**, com Superpowers e Grilling no centro das discussões e uma revisão visual com Graphify ao final de cada etapa. O usuário está aprendendo AdonisJS; as explicações devem ser em português, com exemplos do próprio projeto e indicação dos arquivos alterados.

O resultado esperado é poder pedir, por exemplo, “vamos debater categorias”, registrar as decisões, implementar o escopo aprovado e consultar depois o que mudou e como os arquivos se relacionam. Não é preciso escrever “Orelha” no pedido quando o Codex estiver trabalhando neste repositório. Uma consulta ou discussão não autoriza, por si só, editar a aplicação.

## Estado real do projeto

- Repositório: `projeto_formacao_lamcos`; base de código atual: commit `56839d3`.
- Backend em `apps/backend`, AdonisJS 7, Lucid, Vine, PostgreSQL 16 e Node.js 24 ou superior.
- Implementados: autenticação por token, perfis e conta ativa, CRUD de autores, fotos, busca/paginação e auditoria transacional.
- Tabelas da aplicação implementadas: `users`, `auth_access_tokens`, `authors` e `audit_logs`. As tabelas de controle do Lucid não são módulos de negócio.
- Categorias, livros, pivôs, pedidos, licenças, leitura, avaliações, web e mobile ainda estão no planejamento. O diagrama completo não equivale a migrations implementadas.
- A raiz `/` responde `hello: world`; a API usa `/api/v1`. Uma lista em JSON não é uma tela da livraria.
- Os comandos npm e Ace da aplicação pertencem à pasta do backend.
- Existe uma pasta `.obsidian/` não versionada, anterior a este trabalho; ela pertence ao usuário e não faz parte da instalação do harness.

As implementações futuras devem conferir o código e as decisões mais recentes antes de reutilizar os resumos em `docs/02-entidades-para-o-diagrama.md` e `docs/03-roadmap.md`.

## Abordagem proposta

| Abordagem | Benefício | Limitação |
|---|---|---|
| Harness e skills versionados no repositório | A configuração acompanha o projeto no PC e no Codespaces; as decisões e revisões têm histórico | Requer ferramentas locais para gerar os grafos |
| Plugins e configuração apenas no perfil pessoal | Conveniente para aplicar o mesmo fluxo a vários projetos | O Codespaces e outros ambientes não recebem a configuração junto do código |
| Plataforma Harness.io com MCP e pipelines | Adequada para gestão de CI/CD na plataforma Harness | Exige uma integração externa que não existe neste projeto nem foi solicitada |

A proposta do implementador é a primeira abordagem. O usuário pediu uma configuração deste projeto que ajude a estudar e desenvolver por etapas. As demais opções não serão tratadas como decisões já aprovadas pelo usuário.

## Componentes e limites

1. **`AGENTS.md` na raiz:** entrada curta com contexto da livraria, comandos, limites de autorização e indicação de quais skills usar em cada tipo de pedido.
2. **Orientações de projeto em `AGENTS.md` e `tools/orelha/skills/`:** o arquivo da raiz ativa Orelha automaticamente quando o Codex trabalha neste repositório e aponta para as skills locais: Orelha como roteador, Grilling a partir do arquivo enviado e Superpowers a partir do ZIP. Preservar as fontes, recursos necessários, licenças e registrar adaptações. Essa configuração acompanha o projeto e não depende de instalar skills globalmente.
3. **Guia em `docs/orelha/`:** estado dos módulos, modo de uso, decisões, fontes e histórico das etapas. Designs e planos do Superpowers continuam em `docs/superpowers/` para respeitar as referências do pacote.
4. **Ferramentas em `tools/orelha/`:** um ponto de entrada simples para preparar o Graphify, diagnosticar o ambiente, registrar a base de uma etapa e gerar sua revisão. A escolha exata dos nomes dos arquivos e argumentos é do implementador, documentada no guia.
5. **Ambiente Graphify separado:** Python 3.12 está disponível no PC. Usar ambiente virtual local ignorado pelo Git e dependências próprias da ferramenta; o backend permanece com seu gerenciamento npm atual. A preparação deve ser reproduzível no Codespaces.
6. **Revisões em `docs/orelha/reviews/<etapa>/`:** relatório, metadados, mapa Graphify e visualização HTML consultáveis. Os artefatos de uma etapa ficam juntos e disponíveis para versionamento; caches e ambientes locais ficam fora do Git.

O pacote `harness-skills-main.zip` será registrado como referência da plataforma Harness.io. A instalação de MCP, contas, pipelines ou serviços dessa plataforma não faz parte deste desenho. Uma futura solicitação específica pode utilizar suas skills correspondentes.

## Grilling e Superpowers juntos

Grilling conduz as decisões relevantes: separar fatos verificáveis das escolhas do usuário, identificar dependências entre perguntas e registrar recomendações e respostas. Regras já decididas pelo enunciado ou pelo usuário não serão perguntadas de novo. O tom deve ser colaborativo e adequado a quem está aprendendo.

Superpowers conduz o desenho, o plano, a implementação, a investigação de erros e a revisão. Orelha explicita a precedência entre os dois: Grilling resolve o que será feito e as escolhas que faltam; Superpowers organiza como executar o escopo aceito. Rotinas técnicas dentro de um escopo já autorizado não exigem nova confirmação a cada arquivo.

As instruções específicas deste projeto e do usuário prevalecem sobre exemplos genéricos dos pacotes. Não copiar configurações de modelos, ferramentas inexistentes ou caminhos pessoais desses exemplos. Agentes auxiliares serão usados quando a skill aplicável pedir, com tarefas delimitadas e contexto suficiente.

### Fluxo de uma etapa

```mermaid
flowchart LR
  A[Consulta ou proposta] --> B[Grilling: dúvidas e decisões]
  B --> C[Superpowers: desenho e plano]
  C --> D[Escopo aprovado]
  D --> E[Implementação e verificações]
  E --> F[Revisão de código e Graphify]
  F --> G[Explicação dos arquivos e próximos passos]
```

- **Consultar:** explicar a implementação atual e mostrar os arquivos ou o grafo relevantes.
- **Debater:** registrar perguntas em aberto, respostas e decisões; aguardar confirmação do entendimento antes de implementar.
- **Iniciar etapa:** guardar identificador, objetivo, escopo aprovado, commit base e estado inicial dos arquivos relevantes. Alterações preexistentes não serão atribuídas automaticamente à etapa nova.
- **Implementar:** seguir o plano e verificar os comportamentos afetados. Testes e verificações devem ser proporcionais à alteração; documentação isolada não requer rodar toda a API.
- **Revisar e fechar:** conferir o diff, investigar problemas encontrados, gerar os artefatos Graphify e registrar verificações executadas e limitações. Uma revisão com problemas importantes permanece pendente.

Commit, push, publicação, alterações de banco real e conexões a serviços seguem a autorização da tarefa correspondente. A criação do harness não autoriza iniciar o próximo CRUD.

## Revisão Graphify

O ZIP fornecido declara o pacote `graphifyy` versão `0.9.102`, com comando `graphify`. A origem e o hash dos arquivos locais usados devem ser registrados; a versão de um ZIP não prova sua autenticidade externa.

### O que a revisão deve mostrar

- Nome da etapa, commit base e estado comparado, data de geração e versão da ferramenta.
- Arquivos adicionados, modificados e removidos, incluindo arquivos novos ainda não commitados que pertençam ao escopo.
- Diferenças de código obtidas pelo Git. Mudanças de corpo de função precisam aparecer mesmo quando o nome e as dependências da função continuam iguais.
- Grafo do projeto e foco nos arquivos alterados, com navegação para funções/classes e dependências.
- Comparação estrutural entre os grafos anterior e posterior quando houver uma base disponível.
- Fluxo de autores como primeiro exemplo: rotas, autenticação/permissão, validator, controller, service, model, banco/auditoria e transformer.
- Achados da revisão, verificações executadas, pendências e instruções para abrir o relatório no PC ou no Codespaces.

O Graphify oferece a API `graph_diff`, que compara nós e relações. Essa comparação não substitui o diff do Git: alterações de atributos ou de corpo podem manter a mesma identidade estrutural. Também não há um comando nativo `graphify review` nem uma página HTML nativa de delta; Orelha integrará esses resultados em uma entrada de revisão própria, preservando o grafo produzido pelo Graphify.

Usar análise estrutural de código com `GRAPHIFY_BACKEND=none` e `GRAPHIFY_NO_AUTO_REFRESH=1`. O primeiro impede chamadas de LLM, inclusive no agrupamento; o segundo evita que o CLI atualize skills globais durante a execução. Usar também `GRAPHIFY_QUERY_LOG_DISABLE=1` para manter as consultas no escopo da revisão e `PYTHONHASHSEED=0` para reduzir variações entre execuções. Não usar `graphify install` como parte da preparação deste projeto.

O Graphify inclui resolução de `package.json#imports` para aliases como `#services/*`, incluindo referência `.js` para fonte TypeScript. Isso deve ser verificado com arquivos reais deste AdonisJS 7; o suporte estático não garante resolver todas as chamadas dinâmicas do framework.

Manter evidência e inferência identificadas: o grafo estático mostra relações reconhecidas pelo analisador. Um fluxo funcional complementado pela leitura do código deve indicar a origem dessa interpretação. O grafo não comprova sozinho autenticação correta, integridade das transações ou testes aprovados.

### Entrada e saída

- Analisar prioritariamente o código próprio do backend e os arquivos de configuração necessários para resolver imports.
- Preservar fontes relevantes como `database/schema.ts` e o índice gerado de controllers quando ajudarem a explicar relações; identificar seu caráter gerado.
- Excluir dependências, builds, caches, uploads, ambientes locais, `.git`, `.obsidian`, secrets, arquivos `.env` e os próprios grafos/revisões para impedir inclusão recursiva.
- Os fontes e prompts de terceiros das skills não serão confundidos com módulos da livraria.
- O relatório deve funcionar com caminhos relativos ao repositório, sem depender do caminho do Windows do autor.
- A extração estrutural é local. O HTML padrão do Graphify carrega bibliotecas de CDN; não prometer visualização integralmente offline sem adaptar e verificar isso.

### Operações confirmadas no pacote

A preparação local pode instalar o ZIP enviado em um ambiente virtual, sem extras de LLM ou MCP. Registrar a versão e as dependências resolvidas, além do SHA256 da fonte: `8bb7645ec8434beaf4507d5c8a1416d7b91f29abeabd356aef2e5d50c0b9b759`. O formato de distribuição reproduzível dentro do repositório (fonte mínima com licença ou referência imutável verificável) fica a cargo do implementador; ele não poderá depender de um caminho em Downloads para funcionar no Codespaces.

Com o ambiente preparado e as variáveis acima definidas, a integração usará operações reais como:

```text
graphify extract apps/backend --code-only --out <diretorio-do-snapshot>
graphify cluster-only apps/backend --graph <diretorio-do-snapshot>/graphify-out/graph.json
graphify export html --graph <diretorio-do-snapshot>/graphify-out/graph.json --node-limit 5000
graphify export callflow-html --graph <diretorio-do-snapshot>/graphify-out/graph.json --output <arquivo-callflow.html>
graphify affected <simbolo-ou-arquivo> --graph <arquivo-graph.json> --depth 2
```

Cada snapshot começa em pasta própria: `--out` cria uma subpasta `graphify-out`; reutilizar um grafo misto poderia preservar nós semânticos anteriores. O `cluster-only` também gera a apresentação do grafo. O limite visual deve ser registrado quando reduzir o conteúdo exibido.

Para uma base de commit, obter somente arquivos versionados pertinentes a esse commit em uma área temporária isolada, sem trocar a branch atual nem transportar arquivos de ambiente. Base e estado atual devem usar a mesma raiz relativa e política de entrada. Uma remoção usa o grafo anterior para consultar impacto; adições e alterações usam o atual.

O `review.html` do Orelha pode ser servido por um servidor estático restrito à pasta de revisões. O comando `graphify-mcp` é servidor MCP, não servidor de páginas, e não será usado para essa finalidade. No Codespaces, orientar a abertura pela porta encaminhada desse servidor estático; no PC, abrir o HTML gerado ou a página servida.

## Entrega inicial concluída

1. Configuração Orelha automaticamente associada ao repositório e skills locais, com licenças e referências funcionais.
2. Guia breve com exemplos para consultar, debater, planejar e revisar etapas.
3. Preparação reproduzível do Graphify para PC e Codespaces.
4. Revisão retroativa do módulo de autores (`8cec066` → `56839d3`).
5. Revisão do harness contra a base atual, com Git diff, delta Graphify, mapa e call-flow.
6. Links e instruções para abrir as revisões. Os HTML foram gerados e seus links conferidos no disco; o preview integrado do Codex bloqueou URLs locais `file://`, limitação registrada no guia.

## Critérios de aceitação

- Ao iniciar tarefas neste repositório, o `AGENTS.md` da raiz direciona o Codex automaticamente ao fluxo Orelha, sem exigir prefixo na mensagem.
- Grilling e Superpowers preservam o pedido do usuário, registram decisões e não geram perguntas sobre fatos já verificáveis.
- O estado dos módulos diferencia código implementado de partes apenas desenhadas no diagrama.
- Preparação e geração de relatório usam o Graphify real do pacote aprovado; nenhuma saída simulada é apresentada como resultado da ferramenta.
- O grafo resolve relações reais entre arquivos do backend; limitações de chamadas dinâmicas ficam explícitas.
- Mudanças somente no corpo de um método aparecem na revisão pelo diff de código.
- O relatório é navegável e suas referências apontam para arquivos existentes ou para remoções identificadas.
- A execução não lê segredos nem inclui dados de ambiente e uploads nos artefatos.
- Os scripts novos e as skills são validados; verificações da aplicação só são repetidas quando houver alteração ou dúvida pertinente.
- A pasta `.obsidian/` e o funcionamento da aplicação não recebem alterações fora do escopo.

## Fontes inspecionadas

- `C:\Users\jpedr\Downloads\SKILL.md`: Grilling fornecida pelo usuário.
- `superpowers-main.zip`: versão declarada `7.0.2`; skills `using-superpowers`, `brainstorming`, `writing-plans`, `requesting-code-review` e `verification-before-completion`, incluindo referências da plataforma.
- `graphify-8.zip`: README, código de CLI, análise e exportação inspecionados; versão declarada `0.9.102`.
- `harness-skills-main.zip`: README e exemplo de skill de pipelines, identificado como integração Harness.io.
- [Documentação oficial OpenAI: skills locais](https://learn.chatgpt.com/docs/build-skills).
- [Documentação oficial OpenAI: configuração por projeto](https://learn.chatgpt.com/docs/customization/overview).

Confirmação recebida: o Orelha deve estar associado automaticamente ao diretório do projeto. O restante do escopo vem do pedido inicial. A implementação segue o plano salvo em `docs/superpowers/plans/2026-11-04-orelha-plan.md`; o trabalho ainda não foi concluído.
