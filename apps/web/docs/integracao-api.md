# Integração web com a API

> Este guia registra a primeira integração da web. O [guia consolidado](../../../docs/20-documentacao-projeto.md) cobre também o painel, os relatórios e o Expo.

A web usa a API AdonisJS. Catálogo e perfis públicos dispensam conta; biblioteca, pedidos e leitura adquirida exigem sessão e autorização. Visual aprovado preservado.

## Requisições e sessão

O navegador chama `/api/backend/*`; `src/app/api/backend/[...path]/route.ts` encaminha para `/api/v1/*`. `API_BASE_URL` pertence somente ao servidor Next, com padrão `http://127.0.0.1:3333`.

O servidor Next recebe o token e grava o cookie `orelha_access`: `HttpOnly`, `SameSite=Lax`, `Secure` em HTTPS, incluindo `x-forwarded-proto`. O token nunca vai ao JSON do navegador ou localStorage. Mutações verificam a origem; respostas privadas não usam cache. Logout/expiração limpam dados privados; rede indisponível não ativa perfil fictício.

O localStorage guarda carrinho e preferências em `orelha.web.preferences.v1`; dados privados vêm da API.

## Fluxos conectados

| Fluxo | Contrato Adonis sob `/api/v1` |
| --- | --- |
| Catálogo | `GET catalog/books`, detalhe por ID, autores, categorias e avaliações públicas |
| Conta | `POST auth/login`, `auth/signup`, `account/logout`; `GET/PATCH account/profile`; senha e avatar pelas rotas próprias |
| Perfil público | `GET readers/:id` e avatar; IDs reais, favoritos e visibilidade salvos na conta; perfil privado não é publicado |
| Compra | `POST orders`, `orders/:id/simulate-payment`, cancelamento e consulta; preço e concessão de licença calculados pelo backend |
| Biblioteca | `GET library`, `library/:bookId`; somente licenças ativas |
| Avaliação própria | `GET/POST/PATCH/DELETE library/:bookId/review`; nota/comentário persistidos no servidor |
| Leitura e download | `POST library/:bookId/access`, seguido de `GET library/:bookId/file` com consulta assinada e sessão |
| Progresso e anotações | `GET/PUT library/:bookId/progress` e CRUD de `annotations`; EPUB usa CFI e PDF usa página |

O checkout é simulado, sem cobrança ou dados bancários. `paymentInstallments` aceita 1–3, com Pix em uma parcela; `payments` contém valores inteiros em centavos. Status e licenças vêm do backend; aprovação local não concede livros.

`src/lib/api-client.ts` centraliza requests/erros/paginação; `api-data.ts` adapta recursos e centavos. `src/components/store-provider.tsx` carrega catálogo/conta e invalida a sessão privada. Commerce, biblioteca e leitor usam esses contratos. O backend estende os controllers de catálogo, perfil, leitores, avatar e pedidos, além de serviços e transformers.

EPUB/PDF do dispositivo continua local, sem upload ou sincronização com compras. Menu privado antes do leitor.

## Verificação desta integração

Passaram quatro testes de unidade sem banco em `apps/backend/tests/unit/web_contracts.spec.ts` e o typecheck do backend. Na web, passaram sete verificações focadas de `tests/api-integration.spec.ts` e `tests/local-reader.spec.ts`: proxy/cookie/origem, login/catálogo, compra/licença, logout/401 e erros de arquivos locais. Também passou um caso de EPUB protegido via proxy, progresso CFI e reinício. A web usou respostas controladas; não equivale a HTTP com PostgreSQL real.

Os quatro testes funcionais de `apps/backend/tests/functional/web_contracts.spec.ts` foram preparados, mas não executados com PostgreSQL. A migration não foi aplicada. Build de produção final da web com TypeScript passou. A revisão Git/Graphify está em [integracao-api-web](../../../docs/orelha/reviews/integracao-api-web/review.html), com 1.265 nós e 2.952 relações; extração estática, sem análise de conteúdo por modelo de linguagem. Resultados antigos da demonstração não validam a integração.

Fora do escopo: admin, Expo, relatórios, seeders, recuperação de senha, pagamentos reais e produção.
