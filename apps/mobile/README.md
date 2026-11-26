# Orelha no Expo

A primeira etapa do app mostra o catálogo público. A busca consulta o Adonis por livro, autor ou categoria. Toque numa capa para ver preço, sinopse, avaliação média e dados da edição.

## Abrir no celular

1. Suba a API local da Orelha em `http://127.0.0.1:3333`.
2. No PowerShell, abra `apps/mobile` na worktree.
3. Na primeira vez, rode `npm.cmd ci`.
4. Rode `npm.cmd start` e escaneie o QR com o Expo Go compatível com SDK 58. No Android, use o leitor do Expo Go. Se o app avisar que a versão é incompatível, instale a versão SDK 58 em https://expo.dev/go. No iPhone, abra o QR com a câmera e use a mesma conta Expo no CLI e no celular.
5. Conecte o celular e o PC à mesma rede Wi-Fi.

O Metro encaminha a lista, os detalhes e as capas públicas à API local. A porta do Metro precisa estar acessível na rede privada para o Expo Go. A API e o PostgreSQL podem ficar no endereço local do PC. Para apontar diretamente a outra instância da API, defina `EXPO_PUBLIC_API_URL` com a origem, por exemplo `https://api.exemplo.com`, antes de iniciar o Expo.

Use `npm.cmd run web` para abrir uma prévia no navegador e `npm.cmd run typecheck` para verificar o TypeScript.
