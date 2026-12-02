# Orelha

Livraria digital com catálogo, compra simulada, biblioteca e leitor EPUB/PDF. A loja e o painel administrativo rodam na web. O aplicativo Expo usa a mesma API e a mesma conta para consultar a biblioteca, retomar a leitura e acessar as marcações.

## Estrutura

| Pasta | Tecnologia | Responsabilidade |
| --- | --- | --- |
| [apps/backend](../../../apps/backend) | AdonisJS 7, Lucid, VineJS e PostgreSQL | API REST, autorização, banco, regras de catálogo e compra, arquivos e leitura |
| [apps/web](../../../apps/web) | Next.js App Router, React, Tailwind e componentes shadcn/ui | Loja, conta, biblioteca, leitor e painel administrativo |
| [apps/mobile](../../../apps/mobile) | React Native, Expo Router e WebView | Loja, conta, compras, biblioteca e leitura no celular |
| [docs](../..) | Markdown e Mermaid | Guia de entrega, arquitetura, modelagem, rotas e guias por módulo |

## Requisitos

- Node.js 24 ou superior, npm e Git.
- PostgreSQL 16. O `docker-compose.yml` da raiz fornece o banco de desenvolvimento. Se já tiver um PostgreSQL local, use-o com as variáveis `DB_*` correspondentes.
- Expo Go compatível com o SDK 58 para testar no celular.

## Como rodar a API localmente

Os comandos abaixo usam PowerShell. Comece na raiz do repositório. Com Docker Desktop aberto, suba o banco.

```powershell
docker compose up -d --wait postgres
Set-Location apps/backend
npm.cmd ci
```

Na primeira configuração, crie o ambiente e gere uma chave própria da instalação.

```powershell
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  node ace generate:key
}
node ace codegen
node ace migration:run
node ace db:seed
npm.cmd run dev
```

A API fica em [127.0.0.1:3333](http://127.0.0.1:3333). O `GET /` retorna `{"hello":"world"}`. As variáveis locais vêm de [apps/backend/.env.example](../../../apps/backend/.env.example). O backend usa disco local por padrão (`DRIVE_DRIVER=fs`) e já suporta S3 e MinIO por configuração de ambiente. Os seeders de desenvolvimento carregam contas, catálogo, obras em domínio público, pedidos, licenças e avaliações.

Ao voltar a trabalhar depois de reiniciar o PC, suba o banco e inicie novamente os processos da API, da web e do Expo que for usar. Reinstale as dependências quando os lockfiles mudarem. Rode as migrations após receber alterações de esquema. Use o [guia de demonstração](../guias/17-seeders-demonstracao.md) para encontrar as contas e os cenários já carregados.

## Como rodar a web

Em outro terminal, com a API em execução, parta da raiz do repositório.

```powershell
Set-Location apps/backend
npm.cmd --prefix ../web ci
npm.cmd --prefix ../web run dev
```

Abra a [loja](http://127.0.0.1:3000) ou o [painel administrativo](http://127.0.0.1:3000/admin). O login é compartilhado. O leitor volta à página que solicitou a autenticação ou abre **Meus livros** por padrão. A equipe entra em `/admin` e recebe o menu do seu papel. O Next se conecta à API pela origem interna definida em `API_BASE_URL`, com padrão `http://127.0.0.1:3333`.

## Como rodar o Expo

Com a API rodando, abra um terceiro terminal na raiz.

```powershell
Set-Location apps/backend
npm.cmd --prefix ../mobile ci
npm.cmd --prefix ../mobile start
```

No Android, escaneie o QR pelo Expo Go, com o celular e o PC conectados à mesma rede privada. O Metro encaminha as requisições do app para a API local na porta 3333. Para testar no navegador, rode `npm.cmd --prefix ../mobile run web`. Para apontar para outra instância, confira `EXPO_PUBLIC_API_URL` no [guia do Expo](../mobile/README.md).

## Erros comuns na execução local

| Sintoma | O que conferir |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:5432` | Inicie o PostgreSQL usado pelo projeto e confira `DB_HOST` e `DB_PORT` em `apps/backend/.env`. |
| `column "avatar_path" does not exist` | No backend, rode `node ace migration:run` com o mesmo banco usado pela API. |
| `EADDRINUSE` na porta 3333 | Verifique qual processo já escuta nessa porta com `Get-NetTCPConnection -LocalPort 3333 -State Listen` e use uma instância da API por ambiente. |
| A loja abre, mas não conecta à API | Abra `http://127.0.0.1:3333/` para conferir o backend. O Next e o Metro precisam alcançar a porta da API. |
| Capas da demonstração retornam 404 | Confira o driver e os arquivos do diretório `storage` da instância da API que está rodando. Execute o seeder dessa mesma cópia no ambiente de desenvolvimento. |

## Documentação

| Quero entender ou testar | Onde encontrar |
| --- | --- |
| Índice de guias, planos e auditorias | [Documentos da Orelha](../README.md) |
| Escopo, arquitetura, banco, regras e roteiro de demonstração | [Documentação do projeto](../guias/20-documentacao-projeto.md) |
| Métodos HTTP, entradas, permissões e respostas | [Referência da API](../guias/19-rotas-api.md) |
| Contas, obras em domínio público, pedidos e avaliações de teste | [Dados de demonstração](../guias/17-seeders-demonstracao.md) |
| Visão geral, moderação, relatórios e exportação CSV | [Painel administrativo](../guias/16-fechamento-painel.md) |
| Disco local padrão e configuração de S3 ou MinIO | [Guia de armazenamento](../guias/18-armazenamento.md) |
| Situação atual e pontos a fechar | [Roadmap](../guias/03-roadmap.md) |
| Mapas de chamadas e revisões de implementação | [Orelha e Graphify](fluxo-orelha.md) |
