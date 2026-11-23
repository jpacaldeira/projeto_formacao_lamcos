# Orelha Web

Web Next.js/React/TypeScript conectada ao AdonisJS. Catálogo, conta, pedidos, biblioteca, avaliações e leitor usam dados e permissões reais. O pagamento continua simulado, sem cobrança.

## Rodar com a API

Com o PostgreSQL do projeto configurado, abra um terminal em `apps/backend`:

```powershell
npm ci
node ace migration:run
npm run dev
```

`npm ci` é necessário apenas para instalar dependências. A migration `apps/backend/database/migrations/1795046400000_add_public_profiles_and_payment_installments.ts` acrescenta favoritos, visibilidade pública e parcelas. Ela precisa ser aplicada no seu banco antes de usar esta versão; não foi executada nesta entrega.

Em outro terminal, também a partir de `apps/backend`:

```powershell
npm --prefix ../web ci
npm --prefix ../web run dev
```

Abra [Orelha local](http://127.0.0.1:3000). A API usa a porta 3333 por padrão. Se estiver em outro endereço, configure `API_BASE_URL` no ambiente do servidor Next antes de iniciá-lo. No Codespaces, execute os dois processos no mesmo container, mantenha a URL interna da API e exponha a porta da web para o navegador.

## Estado atual

O navegador conversa com `/api/backend/*`; o servidor Next guarda a sessão em cookie HttpOnly. Sem perfil demonstrativo de reserva. EPUB/PDF adquirido usa acesso assinado; arquivo do dispositivo fica local.

Veja contratos, arquivos envolvidos e limites da verificação em [docs/integracao-api.md](docs/integracao-api.md). `docs/verificacao.md` e `docs/correcao-inicio.md` são históricos da demonstração visual; suas contagens de testes não validam esta integração.

Acesse `/admin` com uma conta de administração, edição ou atendimento. Cada perfil recebe o menu correspondente às permissões da API. O administrador também pode consultar os indicadores, os relatórios e exportar as vendas em CSV. Veja [o guia do painel](../../docs/16-fechamento-painel.md).
