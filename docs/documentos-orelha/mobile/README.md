# Orelha no Expo

O Expo Go é suficiente para executar a entrega local. Consulte o [guia do projeto](../guias/20-documentacao-projeto.md) para arquitetura, rotas e demonstração integrada.

O app mostra o catálogo público e permite entrar ou criar uma conta de leitor na Orelha. A busca consulta o Adonis por livro, autor ou categoria. A abertura tem um carrossel circular de cinco livros e o catálogo organiza os títulos em prateleiras. Toque numa capa para ver preço, sinopse, nota média e dados da edição. No catálogo, use **Filtros** para combinar autor, categoria e preço mínimo ou máximo. Os atalhos de preço continuam disponíveis.

Depois de entrar, abra **Meus livros** para ver as edições da conta, o progresso salvo e eventuais suspensões de acesso. Puxe a lista para baixo para atualizar. Toque num livro para ver os detalhes da edição e escolha **Ler livro** ou **Continuar leitura**. O leitor abre EPUB e PDF com acesso autenticado e salva o progresso na conta ao virar a página. Em **Marcações**, salve páginas e reabra marcadores ou destaques. Selecione um trecho em EPUB ou em um PDF com texto selecionável para usar **Destacar seleção**. As marcações ficam na conta. O aplicativo nativo guarda o token no armazenamento seguro do aparelho. Na prévia web, a sessão dura enquanto a página está aberta.

Na página de um livro, adicione-o ao carrinho. Entre com sua conta para revisar o pedido e escolher Pix ou cartão em até três parcelas sem juros. O pagamento é simulado. Depois de aprovar, os livros entram em **Meus livros**. Se deixar um pedido pendente, dá para retomá-lo pelo carrinho.

Em **Meu perfil**, veja suas leituras e avaliações, edite o nome, o avatar, os favoritos e a visibilidade, ou abra **Minha conta** para atualizar e-mail e senha. A API encerra as sessões após trocar o e-mail ou a senha. Em **Meus pedidos**, consulte o histórico e abra o resumo de cada compra, inclusive as que aguardam pagamento.

## Abrir no celular

1. Suba a API local da Orelha em `http://127.0.0.1:3333` seguindo o [README da raiz](../operacao/README.md#como-rodar-a-api-localmente).
2. No PowerShell, abra `apps/mobile` na worktree.
3. Na primeira vez, rode `npm.cmd ci`.
4. Rode `npm.cmd start` e escaneie o QR com o Expo Go compatível com SDK 58. No Android, use o leitor do Expo Go. Se o app avisar que a versão é incompatível, instale a versão SDK 58 em https://expo.dev/go. No iPhone, abra o QR com a câmera e use a mesma conta Expo no CLI e no celular.
5. Conecte o celular e o PC à mesma rede Wi-Fi privada. Use uma conta de demonstração no teste local pelo Metro.

O Metro encaminha a lista, os detalhes, as capas públicas, o cadastro, o login, a edição de conta, a saída, a biblioteca e as rotas de compra e leitura à API local. A prévia web abre o leitor quando usa o Metro na mesma origem. No Expo Go, a instância configurada da API precisa servir as rotas do leitor deste projeto. A porta do Metro precisa estar acessível na rede privada para o Expo Go. A API e o PostgreSQL podem ficar no endereço local do PC. Para apontar diretamente a outra instância da API, defina `EXPO_PUBLIC_API_URL` com a origem, por exemplo `https://api.exemplo.com`, antes de iniciar o Expo. Builds de produção exigem uma origem HTTPS.

## APK interno opcional para Android

O perfil `preview` em `eas.json` gera um APK de distribuição interna. No projeto Expo vinculado ao app, configure `EXPO_PUBLIC_API_URL` como variável pública do ambiente `preview`, com a origem HTTPS alcançável da API. Use uma instância que sirva as rotas e os arquivos do leitor móvel desta versão.

Com o EAS CLI autenticado e o projeto vinculado, execute em `apps/mobile`:

```powershell
npx.cmd eas-cli build --platform android --profile preview
```

Use `npm.cmd run web` para abrir uma prévia no navegador e `npm.cmd run typecheck` para verificar o TypeScript.
