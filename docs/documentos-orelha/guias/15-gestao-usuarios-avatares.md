# Gestão de usuários e avatares

Implementado na branch `codex/categories-crud`, a partir de `2eb5a19`. Esta etapa muda a API; as telas continuam para o planejamento do frontend.

## Preparação do banco

Foi criada a migration `1794427200000_add_avatar_to_users_table.ts`, que acrescenta somente `users.avatar_path`, opcional. Ela foi verificada em PostgreSQL descartável; **não foi aplicada ao banco de desenvolvimento do usuário**.

Dentro da worktree correta, quando for usar esta versão:

```powershell
Set-Location apps/backend
node ace migration:run
```

O comando usa o ambiente configurado pelo desenvolvedor. A migration
`1796083200000_require_names_and_normalize_email.ts` torna o nome completo
obrigatório e converte os e-mails existentes para minúsculas. Se encontrar um
nome ausente ou contas com e-mails equivalentes, a migration para com um erro
antes de alterar os registros. Resolva esses dados e rode o comando novamente.

## Endpoints

Todos exigem `Authorization: Bearer <token>`. Listagens/detalhes retornam o envelope de serialização já usado pela API.

| Método e caminho | Acesso e comportamento |
|---|---|
| GET `/api/v1/users` | Admin; busca paginada por nome/e-mail, filtros `role` e `isActive` |
| POST `/api/v1/users` | Admin; cria conta, sem gerar token de acesso para ela |
| GET `/api/v1/users/:id` | Admin; detalhes da conta |
| PATCH ou PUT `/api/v1/users/:id` | Admin; altera nome, e-mail, perfil e status; atualização parcial |
| DELETE `/api/v1/users/:id` | Admin; inativa e revoga tokens; 204, sem apagar relações |
| GET `/api/v1/account/profile` | Próprio usuário, como antes |
| PATCH `/api/v1/account/profile` | Altera nome/e-mail próprios; e-mail diferente exige senha atual |
| POST `/api/v1/account/password` | Troca a própria senha com senha atual e confirmação; 204 |
| GET `/api/v1/users/:id/avatar` | Dono ou admin; imagem privada; HEAD também disponível |
| POST `/api/v1/users/:id/avatar` | Dono ou admin; envia/substitui imagem via multipart `avatar` |
| DELETE `/api/v1/users/:id/avatar` | Dono ou admin; remove imagem; 204 |

Listagem: `page` começa em 1, `perPage` padrão 20 e máximo 100; `search` pesquisa nome ou e-mail. Perfis: `admin`, `editor`, `support`, `reader`. Filtro de status: `isActive=true` ou `false`.

Exemplo de cadastro administrativo:

```json
{
  "fullName": "Pessoa de atendimento",
  "email": "pessoa@livraria.test",
  "password": "SenhaDeTeste123!",
  "passwordConfirmation": "SenhaDeTeste123!",
  "role": "support",
  "isActive": true
}
```

Nome é obrigatório neste cadastro; perfil omitido vira `reader` e status omitido vira ativo. Senhas têm de 8 a 32 caracteres, seguindo o limite já adotado no autocadastro. PATCH não aceita mudar senha; existe uma rota própria para isso. Campos não previstos são descartados pelo validator. O autocadastro exige nome e cria somente leitores. Cadastro, edição e login usam o e-mail em minúsculas após remover espaços nas pontas.

Exemplo de troca de e-mail própria:

```json
{ "email": "novo@livraria.test", "currentPassword": "SenhaDeTeste123!" }
```

Exemplo de troca de senha:

```json
{
  "currentPassword": "SenhaDeTeste123!",
  "password": "OutraSenha123!",
  "passwordConfirmation": "OutraSenha123!"
}
```

## Acesso, histórico e auditoria

- Editor, atendimento e leitor não administram contas. Na edição do próprio perfil, não podem mudar `role` ou `isActive`.
- Admin não pode se inativar nem mudar o próprio perfil de acesso; outro admin precisa fazer isso. As duas contas são bloqueadas em ordem de ID e a permissão é revalidada na transação, inclusive sob concorrência.
- `DELETE` é inativação: pedidos, licenças e demais relações continuam no banco. Para reativar, admin envia PATCH com `isActive: true`.
- Mudar e-mail, perfil ou status revoga todos os tokens da conta; mudar senha também. Quem altera o próprio e-mail/senha precisa fazer login novamente. Reativar não recupera tokens revogados.
- Login relê os dados sob lock antes de emitir token, impedindo emissão baseada em credenciais/estado antigos. Token é inserido na mesma conexão/transação, inclusive com pool de uma conexão; validade continua de 7 dias.
- Escrita, auditoria e revogação de tokens usam a mesma transação. Falha de auditoria reverte tudo. Auditoria contém somente campos explícitos e indicadores de mudança; não contém senha, hash, token ou chave privada de arquivo.

Erros de domínio seguem `{ code, message, fields }`: por exemplo `USER_NOT_FOUND` (404), `USER_SELF_ACCESS_CHANGE` (409), `CURRENT_PASSWORD_REQUIRED` e `INVALID_CURRENT_PASSWORD` (422). E-mail duplicado usa `VALIDATION_ERROR` (422), inclusive quando a unicidade é detectada pelo PostgreSQL. Os handlers gerais de autenticação/permissão continuam os existentes; a padronização global de todos os erros não foi ampliada nesta etapa.

## Avatares

O disco `avatars` usa `storage/avatars` e não publica rotas de arquivos. Aceita JPG/JPEG, PNG e WebP de até 2 MB; confere extensão e assinatura binária do formato, gera chave UUID e devolve `avatarUrl` como `/api/v1/users/123/avatar` ou `null`. Não faz decodificação completa, redimensionamento nem reprocessamento da imagem.

Esse endereço exige token do dono/admin. O frontend deverá obter a imagem com Bearer (por exemplo, fetch e blob); um `img src` sem autenticação não basta. Outro leitor recebe 404. Respostas de imagem usam MIME permitido, `nosniff` e cache privado desativado; a chave interna não aparece no JSON.

Arquivo novo é removido se a gravação no banco falhar; o antigo só é limpo após commit. Se o storage falhar na limpeza, o erro é registrado e pode restar arquivo órfão; não há uma tarefa automática de reconciliação nesta etapa. Banco e storage não participam de uma única transação distribuída.

## Arquivos principais e caminho da requisição

`start/routes.ts` → autenticação/perfil → controller → validator → `UserService` → Lucid/PostgreSQL + auditoria → `UserTransformer`.

| Arquivo em `apps/backend` | Responsabilidade |
|---|---|
| `app/controllers/users_controller.ts` | CRUD administrativo, busca e paginação |
| `app/controllers/profile_controller.ts` | Perfil e senha próprios |
| `app/controllers/user_avatars_controller.ts` | Upload, streaming privado e compensação de arquivos |
| `app/validators/user_management.ts` | Campos aceitos e validações |
| `app/services/user_service.ts` | Permissões, locks, persistência, tokens e auditoria |
| `app/services/transactional_access_tokens_provider.ts` | Provider por transação, sem alterar instância compartilhada |
| `app/models/user.ts`, `app/controllers/access_tokens_controller.ts` | Integração do login com token transacional |
| `app/transformers/user_transformer.ts` | Resposta sem credenciais/chave privada |
| `app/exceptions/user_error.ts`, `app/exceptions/handler.ts` | Erros de domínio e unicidade |
| `config/drive.ts` | Disco de avatar privado |
| `database/migrations/1794427200000_add_avatar_to_users_table.ts` | Nova coluna opcional |
| `database/schema.ts`, `.adonisjs/` | Arquivos regenerados pelo framework, sem edição manual |
| `tests/functional/users.spec.ts` | 16 cenários de regressão HTTP desta etapa |
| `users.http` | Exemplos de chamadas para experimentar |

## Seeders previstos: explicação, sem implementação nesta etapa

O descritivo pede dados de teste: usuários de cada perfil, livros de domínio público em EPUB/PDF e pedidos. O roadmap deixa os seeders completos para a etapa 12. Hoje só existe `development_users_seeder.ts`: cria as quatro contas em desenvolvimento e preserva contas/senhas já existentes.

Um seeder preenche o ambiente de demonstração sem precisar cadastrar tudo pela tela. Para satisfazer esse requisito, ainda faltam livros com autores/categorias, arquivos reais que possam ser lidos e pedidos relacionados a leitores. Não basta colocar uma string de caminho no banco sem copiar o arquivo para o disco correspondente.

Os pedidos demonstrativos devem respeitar as mesmas regras da compra: itens com preços congelados, total coerente e licenças correspondentes aos pedidos pagos; pedidos pendentes/recusados não concedem leitura. Exemplos de reembolso precisam revogar as licenças vinculadas. Recomenda-se incluir estados variados para demonstrar esses fluxos, embora o documento não determine uma quantidade ou títulos específicos.

Recomendação para planejar essa etapa: seed idempotente (rodar novamente sem duplicar dados), restrito a desenvolvimento/teste, com fontes e condições de uso documentadas para cada arquivo/edição/tradução e capa. Seleção de obras, quantidade de exemplos e modo de incluir arquivos no projeto permanecem para a implementação futura.

## Armazenamento de produção: explicação, sem configuração nesta etapa

PostgreSQL guarda metadados e relações; os bytes de capa, avatar e EPUB/PDF ficam em um serviço de arquivos. Hoje todos os discos são locais. No deploy, é necessário persistir esses bytes entre reinícios/deploys e permitir que todas as instâncias da API vejam os mesmos arquivos.

O descritivo prevê S3/MinIO em produção. São armazenamento de objetos: a aplicação grava um arquivo em um bucket e o identifica por uma chave. O Drive fornece a camada de acesso usada pela API; será necessário configurar seus discos e variáveis para o serviço escolhido, migrar arquivos existentes e planejar backups. Alterar somente o disco padrão não troca os acessos explícitos a `authors`, `bookCovers`, `ebooks` e `avatars`.

Capas/fotos de autores seguem públicas; e-books e avatares seguem privados. Para e-books, mover o arquivo não substitui a verificação de licença/token e o acesso assinado de curta duração já existente. Chaves e credenciais ficam na configuração do servidor. Essa infraestrutura é separada da escolha de Next.js/Expo e do desenho das telas.

Referência técnica: [Drive do AdonisJS](https://docs.adonisjs.com/guides/digging-deeper/drive).

## Verificação

Suíte completa: **147 testes aprovados**, incluindo 16 novos cenários de usuários/avatares. Typecheck e lint aprovados. PostgreSQL isolado `livraria_users_test`, com dados sintéticos e processo encerrado após execução; nenhum teste/migration rodou no banco do usuário.

A revisão independente identificou esgotamento do pool na emissão de token sob lock. Foi reproduzido com uma conexão (dois logins retornavam 500), corrigido com provider vinculado à transação e validado na suíte completa. Relatório e limitações do grafo: `docs/orelha/reviews/usuarios-avatares/`.

Sem implementação de seeders de livros/pedidos, S3/MinIO, relatórios/dashboard, recuperação de senha ou telas nesta etapa. Não houve commit/push destas alterações.
