# Painel do catálogo

O painel está em `/painel`, servido pelo próprio Adonis. Usa HTML, CSS e
JavaScript do navegador, sem instalação ou servidor de frontend adicional.

## Abrir no Codespace

Com o PostgreSQL e o `.env` já configurados, no terminal:

```bash
cd /workspaces/projeto_formacao_lamcos/apps/backend
npm run dev
```

Abra a porta 3333 na aba **Ports/Portas** do Codespace e acrescente `/painel`
ao endereço encaminhado. Administrador e editor gerenciam o catálogo. Atendimento
também pode entrar e recebe somente a seção de moderação; administrador recebe ambas.
Se precisar criar as contas demonstrativas de desenvolvimento:

```bash
node ./ace.js db:seed
```

Os acessos demonstrativos estão em `docs/04-crud-autores.md`. O token fica
apenas na memória da página: ao atualizar ou fechar, é necessário entrar
novamente. O botão Sair revoga o token no servidor. Atualizar a página não
revoga o token anterior; ele segue a validade definida pela API.

## Funcionalidades

- Login e mensagens de falha de autenticação/permissão.
- Listagem com busca, paginação e atualização de livros, autores e categorias.
- Cadastro e edição em formulários, com seleção de vínculos dos livros e pai
  das categorias. As opções carregam todas as páginas da API.
- Exclusão com confirmação e exibição dos conflitos retornados pela API.
- Dados vazios, carregamento, validações e erros de conexão visíveis.
- Layout adaptado para telas estreitas e formulários com rótulos e foco.

O painel usa os CRUDs existentes, inclusive suas permissões e auditoria.
O botão Arquivos nos livros permite enviar, substituir e remover capa/e-book;
a capa aparece na lista e o formato do e-book é determinado pelo upload.
Consulte `07-upload-livros.md` para limites e regras. Cadastre novos livros como
rascunhos ou indisponíveis e complete os arquivos/vínculos antes de publicar.
O painel não recebe caminhos internos, não disponibiliza download do e-book e
mantém o gerenciamento de fotos de autores apenas pela API.

## Arquivos

- `apps/backend/public/painel/index.html`: estrutura das telas e formulários.
- `apps/backend/public/painel/styles.css`: estilos e adaptação ao celular.
- `apps/backend/public/painel/app.js`: chamadas à API e interação dos CRUDs.
- `apps/backend/app/controllers/panel_controller.ts`: entrega dos três arquivos
  fixos, sem acesso arbitrário ao sistema de arquivos.
- `apps/backend/start/routes.ts`: rotas GET públicas de `/painel` e seus assets.
- `apps/backend/adonisrc.ts`: inclui `public/**` no build do backend.
- `apps/backend/tests/functional/panel.spec.ts`: entrega HTTP e manutenção das
  proteções da API.

Não é necessário executar novas migrations para adicionar o painel.
