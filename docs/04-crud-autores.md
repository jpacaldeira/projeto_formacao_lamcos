# CRUD de autores

O módulo gerencia os dados dos autores e sua foto opcional. Todas as rotas exigem um usuário ativo com perfil `admin` ou `editor`. Leitores e atendimento recebem 403.

## Arquivos e responsabilidades

| Arquivo no backend                                             | Responsabilidade                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `database/migrations/1793818025829_create_authors_table.ts`    | Cria a tabela de autores                                                         |
| `database/migrations/1793819962053_alter_users_table.ts`       | Adiciona perfil e status ativo aos usuários; contas existentes ficam como leitor |
| `database/migrations/1793819980662_create_audit_logs_table.ts` | Cria o histórico de alterações                                                   |
| `database/schema_rules.ts`                                     | Define o tipo dos quatro perfis para a geração do schema                         |
| `database/schema.ts`                                           | Arquivo gerado automaticamente pelo Lucid                                        |
| `app/models/author.ts`                                         | Herda os campos e métodos de consulta/gravação do Lucid                          |
| `app/validators/author.ts`                                     | Valida cadastro, edição, parâmetros, paginação e foto                            |
| `app/transformers/author_transformer.ts`                       | Define o JSON público; retorna `photoUrl`, sem expor `photoPath`                 |
| `app/services/author_service.ts`                               | Executa as alterações e sua auditoria na mesma transação                         |
| `app/services/audit_service.ts`                                | Registra ator, ação, entidade e valores anteriores/novos                         |
| `app/controllers/authors_controller.ts`                        | Recebe as requisições e escolhe as respostas HTTP                                |
| `app/middleware/catalog_middleware.ts`                         | Restringe o catálogo a Administrador/Editor                                      |
| `app/middleware/auth_middleware.ts`                            | Exige autenticação e conta ativa                                                 |
| `start/routes.ts`                                              | Publica os endpoints em `/api/v1/authors`                                        |
| `config/drive.ts`                                              | Disco público exclusivo para fotos de autores                                    |
| `database/seeders/development_users_seeder.ts`                 | Contas demonstrativas, somente em desenvolvimento                                |
| `tests/functional/authors.spec.ts`                             | Testes HTTP e de integridade do módulo                                           |
| `authors.http`                                                 | Exemplos para testar manualmente                                                 |

Também ajustei a base que sustenta o módulo:

| Arquivo no backend                            | Alteração                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| `app/controllers/access_tokens_controller.ts` | Impede login de uma conta inativa                                              |
| `app/transformers/user_transformer.ts`        | Inclui perfil e status ativo na resposta do próprio usuário                    |
| `app/exceptions/handler.ts`                   | Padroniza erros do Vine em JSON com código, mensagem e campos                  |
| `start/kernel.ts`                             | Registra o middleware de permissão do catálogo                                 |
| `adonisrc.ts`                                 | Carrega o provider do Drive                                                    |
| `package.json` e `package-lock.json`          | Adiciona `@adonisjs/drive` para armazenar as fotos                             |
| `tests/bootstrap.ts`                          | Aplica migrations no banco de testes e as desfaz ao terminar                   |
| `.gitignore`                                  | Ignora o índice de rotas JSON gerado durante a execução                        |
| `.adonisjs/`                                  | Índices de controllers e transformers e tipos de rotas atualizados pelo Adonis |

O `README.md` da raiz também foi atualizado com os comandos e este guia.

Para entender o caminho de uma requisição: a rota chama os middlewares de autenticação e permissão; o controller recebe os dados e chama o validator; o service usa o model para gravar o autor e o histórico na mesma transação; o transformer monta o JSON da resposta. O model herda as colunas do schema, que é gerado pelo Lucid a partir do banco criado pelas migrations.

## Preparar o ambiente

Depois de trazer os arquivos atualizados para o Codespaces, com PostgreSQL rodando, execute dentro do backend:

```bash
npm ci
node ace codegen
node ace migration:run
node ace db:seed
npm run dev
```

O `codegen` atualiza os índices de controllers, transformers e os tipos de rotas. A migration gera o schema a partir do banco; esse arquivo não deve ser editado manualmente.

No schema de autores, `createdAt` usa `autoCreate` e `updatedAt` usa `autoCreate` e `autoUpdate`. Assim, o Lucid preenche esses campos ao criar/salvar o model; você não precisa recebê-los no JSON. Esse comportamento pertence ao Lucid: um comando SQL executado diretamente não recebe a mesma atualização automática.

O seeder cria estas contas de desenvolvimento, com senha `DevAutores123!`:

| E-mail                  | Perfil        |
| ----------------------- | ------------- |
| `admin@livraria.test`   | Administrador |
| `editor@livraria.test`  | Editor        |
| `support@livraria.test` | Atendimento   |
| `reader@livraria.test`  | Leitor        |

O seeder é limitado a `NODE_ENV=development` e preserva contas/senhas já existentes. Faça login com Administrador ou Editor para usar o módulo. O autocadastro público continua criando leitores; enviar `role` no cadastro não concede acesso interno.

## Endpoints

| Método    | URL                                                | Resultado                                                             |
| --------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| GET       | `/api/v1/authors?page=1&perPage=20&search=machado` | Lista paginada, busca pelo nome sem diferenciar maiúsculas/minúsculas |
| GET       | `/api/v1/authors/:id`                              | Consulta um autor                                                     |
| POST      | `/api/v1/authors`                                  | Cadastra e retorna 201                                                |
| PATCH/PUT | `/api/v1/authors/:id`                              | Altera os campos enviados                                             |
| DELETE    | `/api/v1/authors/:id`                              | Exclui e retorna 204, se não houver vínculos                          |
| POST      | `/api/v1/authors/:id/photo`                        | Envia foto por multipart, campo `photo`                               |
| DELETE    | `/api/v1/authors/:id/photo`                        | Remove a foto e retorna 204                                           |

Envie `Authorization: Bearer SEU_TOKEN`. Os exemplos JSON estão em `apps/backend/authors.http`.

Os campos de cadastro/edição são `name`, `bio`, `nationality` e `birthDate`. Apenas o nome é obrigatório no cadastro. Datas usam `YYYY-MM-DD` na entrada e na resposta; os campos opcionais podem ser limpos com `null`. Uma edição deve enviar ao menos um campo válido. IDs, perfil e caminho de arquivo não são aceitos como campos editáveis.

A paginação usa `page` a partir de 1 e `perPage` entre 1 e 100, com padrão de 20. A listagem retorna `data` e `metadata`. A ordenação é por nome e, em caso de empate, por ID.

Nomes iguais são permitidos. Cadastro e edição retornam uma lista `warnings`; havendo outro autor com o mesmo nome, aparece o código `POSSIBLE_DUPLICATE_AUTHOR`. O alerta não cancela a gravação.

## Foto opcional

São aceitos JPG, JPEG, PNG e WebP de até 2 MB, com validação do conteúdo do arquivo. O servidor gera um nome aleatório e guarda somente a chave em `photo_path`. A resposta expõe `photoUrl`.

O Drive usa `storage/authors`, ignorado pelo Git, e serve somente essas imagens em `/uploads/authors`. E-books não devem ser guardados nesse disco público. Na futura implantação em produção, o disco de fotos pode ser trocado por armazenamento em nuvem.

Exemplo no terminal do Codespaces, ajustando token, ID e caminho da foto:

```bash
curl -X POST http://127.0.0.1:3333/api/v1/authors/1/photo \
  -H "Authorization: Bearer SEU_TOKEN" \
  -F "photo=@/caminho/para/foto.png"
```

Substituir/remover uma foto também gera auditoria. Se a gravação no banco falhar após o upload, o arquivo novo é removido. Arquivos antigos são limpos após o sucesso da transação; falhas nessa limpeza são registradas no logger.

## Exclusão e auditoria

Criação, edição, alteração de foto e exclusão gravam `audit_logs` com o ID do usuário autenticado, ação, entidade, ID do autor e dados anteriores/novos. Autor e auditoria são confirmados na mesma transação: se o log falhar, a alteração é desfeita.

O módulo de livros ainda será implementado. Ao criar a pivô `author_book`, mantenha a FK `author_id -> authors.id` com `ON DELETE RESTRICT` (ou o padrão `NO ACTION`). O controller trata a violação dessa FK com 409 `AUTHOR_HAS_BOOKS`; nenhum autor nem histórico é apagado quando a exclusão é bloqueada. O teste usa uma tabela de referência isolada para exercitar essa proteção sem criar um módulo de livros incompleto.

Erros de validação retornam 422 com `code`, `message` e `fields`. Autor inexistente retorna 404 `AUTHOR_NOT_FOUND`; edição vazia, 422 `EMPTY_AUTHOR_UPDATE`; perfil sem permissão ou conta inativa, 403.

## Testar

Use o banco exclusivo `livraria_test`, selecionado em `.env.test`. Para criá-lo uma vez, na raiz do projeto:

```bash
docker compose exec postgres createdb -U livraria livraria_test
```

Dentro do backend:

```bash
npm run typecheck
npm run lint
node ace test functional --files authors.spec.ts
```

Os testes aplicam e desfazem migrations no banco de testes, e limpam os dados entre os casos. Cobrem os quatro perfis, login, conta inativa, validação, paginação, duplicidade, auditoria transacional, exclusão com vínculo, upload, acesso à URL pública da foto e limpeza de arquivos quando a auditoria falha.

Nesta implementação, os 19 testes HTTP, o TypeScript, o lint e o build passaram. Também foi conferido que executar o seeder duas vezes preserva as mesmas quatro contas e suas senhas. A verificação usou um banco temporário isolado com PostgreSQL 18.6 via PGlite, sem adicionar essa ferramenta às dependências do projeto. O Compose usa PostgreSQL 16; a execução nessa versão fica para o seu ambiente do Codespaces.
