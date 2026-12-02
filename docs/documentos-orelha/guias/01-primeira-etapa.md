# Primeira etapa: ambiente e API no ar

> Registro da etapa inicial. Para executar a versão atual da API, web e Expo, siga o [README](../operacao/README.md). O procedimento do banco de testes está na seção 3.5.

Objetivo: ter o ambiente instalado, o banco rodando, a API do AdonisJS criada e um primeiro endpoint funcionando com autenticação. Web e mobile só entram depois.

## 1. O que instalar

- Node.js 24 ou superior e npm 11 ou superior. Confira com `node -v` e `npm -v`.
- Docker Desktop (ou Docker Engine no Linux) para o PostgreSQL.
- Git e VS Code.
- Um cliente de banco, como DBeaver ou pgAdmin.
- Um cliente HTTP para testar a API: Bruno, Insomnia ou Postman.

## 2. O que entender antes de codar

Nenhuma dessas coisas precisa ser dominada agora, só entendida no nível básico.

- TypeScript: tipos, interfaces, async/await.
- API REST: verbos (GET, POST, PUT, DELETE), status codes, JSON.
- Como o AdonisJS organiza o projeto: rotas (`start/routes.ts`), controllers, models (Lucid), migrations, validators (VineJS), middleware.
- Migrations: o banco é construído por arquivos versionados, nunca pelo cliente de banco.
- Autenticação por access token: o login devolve um token que o cliente manda no header `Authorization: Bearer ...`.

Material oficial: docs.adonisjs.com, que tem o tutorial de cada starter kit.

## 3. Passo a passo

### 3.1 Subir o banco

Na raiz do repositório:

```powershell
docker compose up -d --wait postgres
```

O serviço tem um healthcheck. O `--wait` aguarda o PostgreSQL aceitar conexões antes de continuar.

### 3.2 Instalar as dependências da API existente

O starter já está em `apps/backend`. A partir da raiz:

```powershell
Set-Location apps/backend
npm ci
```

O `npm ci` instala as versões registradas em `package-lock.json`. Web e mobile continuam reservados em suas próprias pastas.

### 3.3 Configurar o ambiente local

Ainda em `apps/backend`, apenas se o `.env` não existir:

```powershell
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  node ace generate:key
}
```

O `config/database.ts` já seleciona PostgreSQL. O `start/env.ts` valida as variáveis e seus tipos ao iniciar a aplicação:

| Variável | Finalidade |
|---|---|
| `APP_NAME` | Nome da aplicação nos logs |
| `APP_KEY` | Chave local de criptografia, gerada pelo Ace |
| `APP_URL`, `HOST`, `PORT` | Endereço e porta da API |
| `DB_HOST`, `DB_PORT` | Endereço e porta do PostgreSQL |
| `DB_USER`, `DB_PASSWORD`, `DB_DATABASE` | Credenciais e nome do banco |
| `SESSION_DRIVER` | Armazenamento das sessões: cookie em desenvolvimento, memória nos testes |

Os valores de banco no `.env.example` correspondem ao Compose. O `APP_KEY` do exemplo fica vazio; cada ambiente deve gerar sua própria chave. Preserve o `.env` local e mantenha-o fora do Git.

### 3.4 Conferir que tudo funciona

```powershell
npm run typecheck
npm run lint
node ace migration:run
npm run dev
```

A API deve responder em `http://127.0.0.1:3333`. As rotas existentes são:

| Método | Rota | Acesso |
|---|---|---|
| GET | `/` | Público |
| POST | `/api/v1/auth/signup` | Público |
| POST | `/api/v1/auth/login` | Público, até 5 requisições por minuto por IP |
| GET | `/api/v1/account/profile` | Bearer token |
| POST | `/api/v1/account/logout` | Bearer token |

O token de cadastro ou login é retornado em `data.token`, tem validade de 7 dias e deve ser enviado como `Authorization: Bearer ...`. O logout revoga o token usado na requisição. O limitador de login está em `start/limiter.ts`, usa memória e conta também logins bem-sucedidos.

O arquivo `requests.http` usa `@baseUrl` e `@token` como variáveis. Preencha `@token` com a resposta do cadastro ou login antes de testar perfil e logout.

### 3.5 Banco separado para testes

O `.env.test` seleciona `livraria_test`, preservando o banco de desenvolvimento. Antes de criar testes que usam o banco, crie esse banco uma vez, a partir da raiz:

```powershell
docker compose exec postgres createdb -U livraria livraria_test
```

Ainda não existem testes funcionais nem seeders neste estágio.

### 3.6 Primeiro commit

```
git init
git add .
git commit -m "chore: estrutura inicial do monorepo"
```

## 4. Definição de pronto da etapa 1

- Postgres rodando pelo Docker
- API sobe com `npm run dev`
- Cadastro e login funcionando, com token retornado
- Migrations rodam sem erro no Postgres
- `.env.example` atualizado e `.env` fora do Git

## 5. Próximo passo

Fechar o diagrama SQL (use `02-entidades-para-o-diagrama.md`) e começar a etapa 2: usuários com perfis, autores e categorias, que são os CRUDs mais simples e servem para aprender o ciclo model, migration, validator, controller e rota. A ordem completa está em `03-roadmap.md`.
