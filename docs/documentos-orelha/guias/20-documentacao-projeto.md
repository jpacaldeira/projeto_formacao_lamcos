# Documentação do projeto Orelha

A Orelha é uma livraria digital para um projeto de estágio técnico. A equipe publica arquivos EPUB e PDF. O leitor encontra os títulos, conclui uma compra simulada e recebe acesso pela biblioteca. A conta é compartilhada entre web e aplicativo, assim como a posição de leitura e as marcações.

O guia considera o **Documento Descritivo do Projeto — Livraria e Leitor de E-books**, especialmente os fluxos, as permissões e as entregas das seções 3 a 8. As migrations e as rotas do repositório registram a implementação entregue. [Execução local](../operacao/README.md) · [Rotas da API](19-rotas-api.md) · [Roadmap](03-roadmap.md)

## Entrega e escopo

| Requisito do descritivo | Implementação e material de consulta |
| --- | --- |
| API funcional com rotas documentadas | REST em `/api/v1`. A referência Markdown registra métodos, filtros, entradas, acesso, erros e clientes de exemplo. [Rotas](19-rotas-api.md) |
| Loja, biblioteca, leitor e painel web | Aplicação Next.js com sessão própria no servidor web e integração à API. [Guia web](../web/README.md) |
| App com login, catálogo, biblioteca e leitor | Expo Go para testar o app conectado ao backend. Inclui também compra simulada, pedidos, perfil e avaliações. [Guia Expo](../mobile/README.md) |
| Banco e dados de teste | Migrations Lucid, usuários dos quatro perfis, edições EPUB/PDF, pedidos e avaliações. [Migrations](../../../apps/backend/database/migrations) · [Seeders](17-seeders-demonstracao.md) |
| Ambiente reproduzível | PostgreSQL local ou Compose, variáveis de exemplo e comandos de instalação e inicialização. [README](../operacao/README.md) · [Ambiente de exemplo](../../../apps/backend/.env.example) |
| Dashboard e relatórios | Visão geral e relatórios de vendas, ranking, atividade de leitura e avaliações no painel administrativo. A biblioteca identifica progresso individual e livros concluídos na web e no app. [Painel e métricas](16-fechamento-painel.md) |

O checkout só simula Pix e cartão em até três parcelas, sem coleta de dados bancários. O escopo inclui leitura online autenticada no Expo e abertura de EPUB/PDF do dispositivo na web. O cache offline completo no app é opcional no descritivo e fica fora da entrega atual. Gateway real, DRM, aluguel, assinaturas, recomendações personalizadas e leitura em voz alta também ficam fora do escopo.

## Arquitetura

```mermaid
flowchart LR
    Browser[Navegador] --> Next[Next.js]
    Next --> API[AdonisJS /api/v1]
    Expo[Aplicativo Expo] --> API
    Expo --> WV[Leitor em WebView]
    WV --> API
    API --> DB[(PostgreSQL)]
    API --> Drive[Drive local ou S3/MinIO]
```

- **API.** As rotas usam middleware para autenticar e filtrar papéis. Os controllers recebem a requisição e chamam validadores VineJS. Os services concentram regras como publicação, compra, licenças, sincronização e auditoria. Modelos Lucid acessam o PostgreSQL e transformers definem o JSON. [Rotas](../../../apps/backend/start/routes.ts) · [Services](../../../apps/backend/app/services) · [Tratamento de erros](../../../apps/backend/app/exceptions/handler.ts)
- **Web.** O navegador chama `/api/backend/*` no próprio Next. O servidor web faz o encaminhamento e guarda o token em cookie HttpOnly, SameSite Lax, com Secure sobre HTTPS. As mutações verificam a origem e as respostas privadas usam `no-store`. [Proxy do Next](../../../apps/web/src/app/api/backend/%5B...path%5D/route.ts) · [Integração web](../web/docs/integracao-api.md)
- **Expo.** O app nativo guarda o token no SecureStore e consome a mesma API. No desenvolvimento local, o Metro encaminha os caminhos do app para a API no PC. O leitor abre `/leitor/mobile` em uma WebView, com epub.js para EPUB e PDF.js para PDF. A validação de licença acontece na API. [Cliente Expo](../../../apps/mobile/src/lib/api.ts) · [Leitor móvel](../../../apps/backend/public/leitor/mobile.html)
- **Arquivos.** O PostgreSQL guarda chaves e metadados. Capas e fotos de autores são públicas. E-books e avatares ficam em armazenamento privado, com leitura autorizada pela API. O avatar de um perfil ativo e público pode ser servido pela rota de perfil público. [Drive](../../../apps/backend/config/drive.ts) · [Armazenamento](18-armazenamento.md)

## Modelo de dados implementado

As relações abaixo usam os nomes das tabelas das migrations. A [proposta de modelagem original](02-entidades-para-o-diagrama.md) ajuda a entender o descritivo.

```mermaid
erDiagram
    USERS ||--o{ AUTH_ACCESS_TOKENS : autentica
    USERS ||--o{ ORDERS : realiza
    ORDERS ||--|{ ORDER_ITEMS : contem
    BOOKS ||--o{ ORDER_ITEMS : registra
    USERS ||--o{ LICENSES : recebe
    BOOKS ||--o{ LICENSES : concede
    ORDERS o|--o{ LICENSES : origina
    USERS ||--o{ READING_PROGRESS : salva
    BOOKS ||--o{ READING_PROGRESS : acompanha
    USERS ||--o{ ANNOTATIONS : escreve
    BOOKS ||--o{ ANNOTATIONS : localiza
    USERS ||--o{ REVIEWS : avalia
    BOOKS ||--o{ REVIEWS : recebe
    USERS ||--o{ AUDIT_LOGS : executa
    AUTHORS ||--o{ AUTHOR_BOOK : participa
    BOOKS ||--o{ AUTHOR_BOOK : atribui
    CATEGORIES ||--o{ CATEGORY_BOOK : classifica
    BOOKS ||--o{ CATEGORY_BOOK : pertence
    CATEGORIES o|--o{ CATEGORIES : organiza
    BOOKS o|--o{ USERS : favorito
    AUTHORS o|--o{ USERS : favorito
```

| Grupo | Restrições e função |
| --- | --- |
| `users`, `auth_access_tokens` | E-mail único, senha com hash, papel e status ativo. A inativação preserva o histórico. Favoritos e visibilidade pertencem à conta. |
| `authors`, `categories`, `books` | Autores e categorias relacionam-se a livros pelas pivôs `author_book` e `category_book`. Categoria pode ter pai em uma hierarquia de até dois níveis. ISBN é opcional e único. |
| `orders`, `order_items`, `licenses` | Item guarda o preço congelado. A licença é única por usuário e livro. Uma cortesia tem origem própria e pode existir sem pedido. |
| `reading_progress`, `annotations`, `reviews` | Progresso e avaliação têm um registro por par usuário–livro. Marcações admitem vários registros. A nota fica entre 1 e 5. |
| `audit_logs` | Ator, ação, tipo e ID do registro, data e valores de alteração quando aplicáveis. |

[Schema Lucid](../../../apps/backend/database/schema.ts) · [Migrations](../../../apps/backend/database/migrations)

## Permissões e segurança

| Perfil | O que pode fazer |
| --- | --- |
| Administração (`admin`) | Catálogo, contas e papéis, gestão de pedidos, licenças de cortesia, bloqueio de acesso a livro, moderação e relatórios. |
| Edição (`editor`) | Gerencia autores, categorias e livros, envia mídias e publica edições. |
| Atendimento (`support`) | Consulta pedidos e licenças, cancela pendentes, reembolsa pagos e modera avaliações com motivo. |
| Leitor (`reader`) | Compra, consulta a própria biblioteca e os próprios pedidos, usa suas marcações e avalia livros com licença. |

O autocadastro cria uma conta de leitor. A senha usa scrypt e o token expira em sete dias. O logout revoga o token da sessão. A API exige conta ativa e valida acesso ao recurso pelo papel e pela titularidade. O login tem limite de cinco tentativas por minuto para cada combinação de IP e e-mail e teto de cinquenta por IP. O armazenamento desses contadores é em memória, por processo. [Hash](../../../apps/backend/config/hash.ts) · [Modelo de usuário](../../../apps/backend/app/models/user.ts) · [Limites de login](../../../apps/backend/start/limiter.ts)

A URL de e-book dura 300 segundos e é vinculada à conta e à versão do acesso. Para entregar o arquivo, a API confere a assinatura, o token, a licença ativa e o estado do livro. O acesso aceita leitura por intervalos de bytes em PDF. As regras de validação de arquivos incluem tamanho, tipo/extensão e verificação do conteúdo dos formatos aceitos. A montagem de pedido, concessão de licença, revogação e auditoria usam transações nas operações correspondentes. Os formulários web validam campos obrigatórios, formato e limites nos controles do cliente, e o VineJS aplica o contrato no servidor. [Comércio](08-pedidos-licencas-biblioteca.md) · [Uploads](07-upload-livros.md) · [Serviço de acesso](../../../apps/backend/app/services/library_service.ts)

## Fluxos da aplicação

### Publicação, retirada da loja e bloqueio

O editor cria o rascunho, vincula autores e categorias e envia a capa e o arquivo EPUB/PDF. Pode analisar os metadados do arquivo para preencher informações disponíveis e confirmar vínculos de autoria. A web mostra a prévia da capa escolhida antes do envio e o progresso do upload do e-book. A publicação exige autor, categoria, capa e arquivo, e a promoção é validada em relação ao preço normal.

Marcar uma edição como **Indisponível** retira o título da loja e preserva o acesso de quem tem licença. **Excluir** exige que a edição esteja sem licenças ativas e registra uma exclusão lógica. Na aba de excluídos, é possível restaurar o mesmo registro como indisponível, preservando ID e histórico. O administrador pode **Bloquear acesso** com um motivo para suspender leitura e download, mantendo licenças, histórico e progresso. O desbloqueio devolve o acesso das licenças ativas. A publicação é uma ação posterior. [Catálogo](05-crud-livros.md) · [Implementação da disponibilidade](../../../apps/backend/app/services/book_service.ts)

### Catálogo, pedido e licença

A API pagina o catálogo público e aceita busca e filtros de autor, categoria e valor. A web oferece filtros exatos de autor e categoria e faixa de preço. O Expo oferece busca por título, autor ou categoria, filtros exatos de autor e categoria e faixa de preço livre ou por atalhos. Para um livro já licenciado, a tela do app aponta para sua edição na biblioteca.

O carrinho prepara um pedido pendente. O servidor valida os itens, grava o preço de cada livro no pedido e rejeita títulos já licenciados. Uma aprovação simulada marca o pedido como pago e concede as licenças na mesma transação. Recusa, cancelamento ou reembolso ficam no histórico. O atendimento ou a administração informa o motivo para reembolsar um pago, com revogação das licenças daquela compra. A revogação direta no painel é para cortesia. [Guia de compra](08-pedidos-licencas-biblioteca.md)

### Leitura, marcações e avaliações

Web e Expo abrem livros com licença pela API. O progresso guarda um CFI no EPUB ou o número da página no PDF, o percentual e o dispositivo. Ao abrir o livro na outra interface, o leitor retoma a posição gravada. Atualizações fora de ordem preservam a posição mais recente. Um marcador guarda um ponto. Um destaque guarda o trecho selecionado e pode ter uma nota. As anotações ficam privadas na conta.

O leitor com licença pode criar e editar uma nota de 1 a 5 e um comentário opcional. A média do catálogo considera avaliações visíveis. A equipe pode ocultar a avaliação com motivo e restaurar sua visibilidade. O perfil público exibe apenas o que o leitor disponibilizou. [Progresso](09-progresso-leitura.md) · [Marcações](10-anotacoes.md) · [Avaliações](11-avaliacoes.md)

### Indicadores e relatórios

No painel web, a visão geral mostra receita líquida, pedidos pagos, ticket médio e pedidos recentes. Os relatórios oferecem vendas por data e categoria com CSV, ranking por quantidade ou receita, atividade recente de leitura, média de conclusão e notas médias. A lista de avaliações ocultas fica na área de moderação. A referência do painel explica quais status entram no cálculo e como o período é interpretado. [Indicadores e relatórios](16-fechamento-painel.md#relatórios-da-api)

## Roteiro de demonstração

1. Suba banco, API, web e Expo conforme o [README](../operacao/README.md). Confira a resposta da API e abra a loja.
2. Abra o painel como editor. Mostre autores e categorias, cadastre um rascunho, envie a capa e o e-book e publique. Confira o livro na busca pública.
3. Entre como leitor. Coloque dois títulos sem licença no carrinho, simule a aprovação e confirme o pedido em **Meus pedidos** e as edições em **Meus livros**. Use um livro PDF e outro EPUB para mostrar os dois formatos.
4. Abra um livro na web, avance, faça um destaque e reabra com a mesma conta no Expo. Confira a posição e a marcação. Teste também uma edição que a conta já possui.
5. Avalie um livro na biblioteca. No painel, use atendimento para ocultar a avaliação e confira a média no catálogo. Abra um pedido de teste pago, informe um motivo de reembolso e confira o status e a licença.
6. Como administrador, consulte **Visão geral** e **Relatórios**. Selecione um período com pedidos do seeder, filtre por categoria e exporte o CSV.
7. Confira que um leitor que tenta consultar o pedido de outra conta recebe uma negativa e que um editor recebe acesso negado nas rotas de pedidos e relatórios. Use somente contas de demonstração e IDs do ambiente.

As contas e os cenários já carregados estão no [guia dos seeders](17-seeders-demonstracao.md). Use [os exemplos HTTP](19-rotas-api.md#exemplos-para-testar) para demonstrar as respostas da API.

## Verificação e próximos passos

- **API.** Em `apps/backend`, `node ace list:routes` mostra as rotas registradas. `npm.cmd run typecheck` e `npm.cmd run lint` verificam tipos e estilo. `npm.cmd test` atende à suíte Japa. Os casos com PostgreSQL devem usar o banco separado `livraria_test`. [Testes do backend](../../../apps/backend/tests) · [Banco de testes](01-primeira-etapa.md#35-banco-separado-para-testes)
- **Web e Expo.** `npm.cmd --prefix ../web run typecheck` e `npm.cmd --prefix ../mobile run typecheck` a partir de `apps/backend`. A suíte [Playwright da web](../../../apps/web/tests) cobre fluxos com API controlada e arquivos locais. Use o roteiro acima para validar as três aplicações ligadas ao mesmo banco em uma execução de entrega.
- **Produção e aparelho físico.** O driver remoto tem configuração por ambiente. A validação de buckets reais, a homologação em aparelho Android e a validação operacional dos logs aparecem no [roadmap](03-roadmap.md).

## Guias por módulo

| Assunto | Material existente |
| --- | --- |
| Ambiente e primeiros passos de API | [Etapa inicial](01-primeira-etapa.md) |
| Autor, categoria, livro e arquivos | [Autores](04-crud-autores.md) · [Livros](05-crud-livros.md) · [Uploads](07-upload-livros.md) |
| Comércio, licenças e dados de teste | [Comércio](08-pedidos-licencas-biblioteca.md) · [Seeders](17-seeders-demonstracao.md) |
| Leitor e retomada | [Interface do leitor](12-interface-leitor.md) · [Retomada](14-leitura-retomada.md) |
| Contas e administração | [Usuários e avatares](15-gestao-usuarios-avatares.md) · [Painel](16-fechamento-painel.md) |
| Alterações verificadas com grafos | [Índice Orelha](../operacao/fluxo-orelha.md) · [Acabamento do Expo](../../orelha/reviews/expo-acabamento-visual/review.html) |
