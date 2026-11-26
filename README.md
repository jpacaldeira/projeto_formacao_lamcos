# Livraria e Leitor de E-books

Plataforma de livraria digital com leitor de e-books integrado (web e mobile), inspirada no Kindle. Projeto de estágio técnico.

## Stack

| Camada | Tecnologia |
|---|---|
| API | AdonisJS v7, Lucid ORM, VineJS |
| Web | Next.js (App Router), shadcn/ui, Tailwind |
| Mobile | React Native + Expo |
| Banco | PostgreSQL |
| Arquivos | Drive local em dev, S3/MinIO em produção |

## Estrutura

```
livraria-ebooks/
  apps/
    backend/   API REST (AdonisJS)
    web/       Loja, biblioteca, leitor e painel admin (Next.js)
    mobile/    App (Expo)
  docs/        Guias e modelagem
  docker-compose.yml   PostgreSQL para desenvolvimento
```

O starter `--kit=api` do AdonisJS gera um projeto simples na raiz; o conteúdo dele vai dentro de `apps/backend`.

## Requisitos

- Node.js 24 ou superior (exigência do AdonisJS v7)
- Docker e Docker Compose
- Git

## Como rodar a API localmente

Com Docker Desktop aberto, execute na raiz do projeto (PowerShell):

```powershell
docker compose up -d --wait postgres
Set-Location apps/backend
npm ci
```

Na primeira configuração, crie o ambiente local e gere sua chave:

```powershell
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  node ace generate:key
}
```

Depois, atualize os arquivos gerados, prepare o banco e inicie a API:

```powershell
node ace codegen
node ace migration:run
node ace db:seed
npm run dev
```

A API responde em `http://127.0.0.1:3333`. As credenciais PostgreSQL do `.env.example` correspondem ao `docker-compose.yml` e servem para desenvolvimento local. O `.env` fica fora do Git.

A configuração inicial usa PostgreSQL, tokens com validade de 7 dias e limite de 5 requisições de login por minuto por combinação de IP e e-mail, com teto de 50 por IP. O limitador usa memória, adequada para uma única instância local; seus contadores reiniciam com o processo.

Use `apps/backend/requests.http` para testar os endpoints existentes. Copie o campo `data.token` da resposta de cadastro ou login para a variável `@token` desse arquivo.

Para verificar a configuração, execute `npm run typecheck` e `npm run lint` dentro de `apps/backend`.

O catálogo inclui autores, categorias e livros. Consulte `docs/05-crud-livros.md` para as regras de publicação. Capas são públicas e os e-books ficam em um disco privado. Em desenvolvimento, os seeders preenchem contas, catálogo, obras de domínio público, pedidos e avaliações. Veja os acessos e as fontes no [guia dos dados de demonstração](docs/17-seeders-demonstracao.md). O Compose oferece PostgreSQL. Os uploads ficam em disco local por padrão. Para usar AWS S3 ou MinIO, veja o [guia de armazenamento](docs/18-armazenamento.md).

A loja, a biblioteca, o leitor e o painel `/admin` rodam no Next.js. O painel usa as permissões da API e inclui gestão de contas, pedidos, licenças, moderação, indicadores e relatórios com CSV. O passo a passo para iniciar a web está em [apps/web/README.md](apps/web/README.md). O painel de teste do backend continua disponível em `/painel`.

Detalhes do ambiente, do banco de testes e de cada passo em `docs/01-primeira-etapa.md`.

A API também inclui loja pública, pedidos com pagamento simulado, licenças,
cortesias, reembolsos e biblioteca pessoal. O arquivo é acessado por URL assinada
de cinco minutos junto com token e licença ativa. Os exemplos dessa etapa estão
em `apps/backend/commerce.http`; consulte `docs/08-pedidos-licencas-biblioteca.md`.

O progresso de leitura pode ser consultado e salvo por livro da própria biblioteca,
com licença ativa, posição, percentual e último dispositivo. Os exemplos estão em
`apps/backend/reading_progress.http`; consulte `docs/09-progresso-leitura.md`.

Marcações privadas incluem marcadores, destaques e notas, com licença ativa e
vários registros por livro/leitor. Os exemplos estão em `apps/backend/annotations.http`;
consulte `docs/10-anotacoes.md`.

Avaliações incluem nota, comentário, moderação auditada e média das avaliações
visíveis. Exemplos em `apps/backend/reviews.http`; guia em `docs/11-avaliacoes.md`.

A gestão administrativa de usuários e os avatares privados estão disponíveis pela API.
Inclui inativação sem apagar histórico, edição do próprio perfil/senha e revogação de
tokens. A migration nova de avatar precisa ser aplicada ao banco local antes de usar
esta versão. Consulte `docs/15-gestao-usuarios-avatares.md` e `apps/backend/users.http`.

## Documentação

- [Referência das rotas da API](docs/19-rotas-api.md) reúne endpoints, permissões, entradas e códigos de erro.
- `docs/01-primeira-etapa.md`: o que instalar, o que estudar e o passo a passo da etapa 1
- `docs/02-entidades-para-o-diagrama.md`: entidades, campos, relacionamentos e regras extraídas do descritivo, para apoiar o diagrama SQL
- `docs/03-roadmap.md`: ordem sugerida de implementação
- `docs/04-crud-autores.md`: arquivos, regras, permissões, fotos, endpoints e testes de autores
- `docs/05-crud-livros.md`: cadastro de livros, vínculos, publicação, exclusão lógica e testes
- `docs/06-painel-catalogo.md`: painel visual em `/painel` para experimentar os três CRUDs
- `docs/07-upload-livros.md`: envio, substituição e remoção de capa/e-book pelo painel e API
- `docs/08-pedidos-licencas-biblioteca.md`: compra simulada, cortesia, reembolso, biblioteca e acesso protegido
- `docs/09-progresso-leitura.md`: posição e percentual por leitor/livro, licença ativa e exemplos HTTP
- `docs/10-anotacoes.md`: marcadores, destaques, notas e privacidade por leitor
- `docs/11-avaliacoes.md`: avaliações próprias, moderação e nota média dos livros
- `docs/12-interface-leitor.md`: interface simples em `/leitor` para testar compra, biblioteca e leitura
- `docs/13-moderacao-leitura.md`: moderação no painel, formato do download e prévia PDF/EPUB
- `docs/14-leitura-retomada.md`: URL assinada, renderização PDF/EPUB e retomada automática de página/CFI
- `docs/15-gestao-usuarios-avatares.md`: gestão administrativa, perfil/senha próprios, avatares privados e explicação dos seeders/storage pendentes
- [docs/16-fechamento-painel.md](docs/16-fechamento-painel.md) descreve os relatórios, as permissões do painel e as pendências de entrega da API.
- [docs/17-seeders-demonstracao.md](docs/17-seeders-demonstracao.md) lista as obras de domínio público, as contas e os cenários de compra.
- `docs/orelha/README.md`: fluxo automático do Orelha, setup do Graphify e revisões visuais por etapa
