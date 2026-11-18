# Revisão independente focada da integração web/API

Veredito: os quatro achados materiais desta revisão foram resolvidos nas fontes inspecionadas. Não há achado pendente desta revisão.

| Achado | Correção confirmada por leitura |
| --- | --- |
| P2: metadados de livros privados permaneciam no catálogo após logout/troca | StoreProvider separa books e libraryBooks; resetPrivate apaga o cache privado; bookById consulta privados somente autenticado; nova sessão invalida o estado anterior. |
| P2: 401 durante carregamento deixava interface autenticada | api-client emite evento de sessão expirada; StoreProvider invalida a geração e limpa dados privados. Geração da sessão impede 401 antigo de encerrar sessão nova; proxy não limpa cookie em resposta 401 antiga. |
| P1: rota rejeitava IDs fora do catálogo demo | page.tsx remove a consulta ao catálogo estático e valida sintaxe de ID positivo até 2147483647; existência e acesso ficam nas camadas reais. |
| P2: extração assíncrona de trecho podia gravar nota em outra conta | saveNote confere montagem, identidade usuário/livro e geração da sessão imediatamente após await excerpt e antes do POST. |

Escopo: revisão estática delimitada de proxy Next, api-client/api-data, estado da conta e biblioteca, autenticação/configurações, checkout, entrada de rotas, reader/local-document e caminhos backend de perfil público, avatar, licença, acesso assinado e progresso relacionados à integração. Sem auditoria universal, Admin ou Expo.

Na leitura do leitor, a restauração inicial é sinalizada para evitar autosave prematuro; PDF usa páginas reais e EPUB usa CFI/localizações. O arquivo assinado é conferido no backend contra usuário, licença ativa e versões de licença/arquivo.

Esta revisão independente não executou testes, typecheck, npm, migrações ou operações de banco e não alterou a aplicação. Testes relatados pelo agente principal não são apresentados aqui como execução independente. Migração continua não executada nesta revisão. O parecer não substitui a revisão Git/Graphify conduzida pelo agente principal.
