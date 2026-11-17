# Orelha Web

Primeira aplicação web integrada a partir dos protótipos aprovados. Catálogo, detalhe de livro, carrinho, checkout simulado, pedidos, perfil, configurações, biblioteca e leitor usam a mesma identidade e o mesmo estado demonstrativo.

**Esta versão usa dados fictícios e localStorage. Não está conectada à API AdonisJS.** Não há autenticação ou cobrança reais. O banner e as telas de acesso/pagamento deixam isso explícito. Não use senhas, dados bancários ou cartões reais.

## Rodar

Na worktree `categories-crud`, entre em `apps/backend` e execute:

```powershell
npm --prefix ../web ci
npm --prefix ../web run dev
```

Abra [Orelha local](http://127.0.0.1:3000). O banco e a API não são necessários nesta etapa. Em Entrar, use **Usar perfil de demonstração** para explorar sem preencher o formulário.

Para produção local:

```powershell
npm --prefix ../web run build
npm --prefix ../web run start
```

Os scripts usam Webpack, opção suportada pelo Next.js, porque o subprocesso CSS do Turbopack falhou neste ambiente Windows. Não é uma dependência do produto; pode ser reavaliado em outro ambiente. Node.js 24 ou superior, conforme o restante do monorepo.

## O que experimentar

1. Pesquise um livro, autor ou categoria; a pesquisa aceita acentos e pequenos erros de digitação.
2. Abra os detalhes de um livro que não esteja na biblioteca, adicione ao carrinho e finalize.
3. No checkout, teste recusa e aprovação com Pix ou cartão em até 3x sem juros. Nenhum dado bancário é solicitado.
4. Confira o pedido e vá para Meus livros. Os títulos iniciais da demonstração são 1, 3 e 7.
5. Na biblioteca, abra o menu de um livro. Avalie, baixe a amostra TXT ou entre no leitor. O download é uma amostra, não um EPUB/PDF falso.
6. No leitor, teste sumário, busca, marcador, notas, modo foco e os quatro temas em **Aa**. A aparência do leitor não muda a loja.
7. Em Meus livros → Abrir arquivo local, selecione um EPUB ou PDF seu de até 25 MB. O arquivo não é enviado ao backend. Ele não é guardado entre visitas.
8. Edite perfil, foto e favoritos em Configurações; veja as alterações nas outras telas e depois de atualizar.

## Stack e organização

- Next.js App Router, React, TypeScript estrito e Tailwind CSS v4 via PostCSS.
- Componentes no padrão shadcn/ui; Button com Slot/CVA, menu acessível Radix e ícones Lucide. `components.json` configura novas adições pelo CLI.
- `src/components`: telas e componentes compartilhados. `storefront.tsx` liga as rotas do App Router às telas.
- `src/lib/demo-state.ts`: estado versionado, recuperação de dados inválidos, compra atômica e restrições do carrinho.
- `src/lib/books.ts`: catálogo e amostras fictícias. Não são seeders de livros reais nem conteúdo licenciado.
- `src/components/local-document.tsx`: EPUB com epub.js e PDF com PDF.js carregados sob demanda. `prepare-assets.mjs` copia o worker do PDF antes do dev/build.
- `src/app/globals.css`: tokens comuns, composição e media queries. As primitivas usam utilitários Tailwind; estilos editoriais das capas/reader permanecem CSS específico.
- `public/orelha-simbolo.svg`: símbolo aprovado, preservado sem redesenho.

O parser XML de epub.js está fixado por `overrides` em `@xmldom/xmldom@0.9.12`, pois a dependência original estava vulnerável. A leitura real de um EPUB pequeno foi verificada com esse override. O lockfile registra as versões instaladas. Não aplicar `npm audit fix --force` sem conferir a compatibilidade: o ramo numérico 0.4 de epub.js usa outro parser antigo.

## Verificação

```powershell
npm --prefix ../web run typecheck
npm --prefix ../web run build
npm --prefix ../web test
```

Para os testes, mantenha a aplicação na porta 3210 (`npm --prefix ../web run start -- --port 3210`) ou configure `ORELHA_TEST_URL`. No Windows, o teste usa Chrome em `C:/Program Files/Google/Chrome/Application/chrome.exe`; em outro local, configure `CHROME_PATH`. Fora do Windows, instale o navegador do Playwright conforme seu ambiente.

Há 25 casos cobertos: regras/recuperação do estado, busca aproximada, retorno interno, fluxo de compra, recusa, navegação, biblioteca, avaliação/download, persistência, perfil, acesso ao leitor, EPUB válido/inválido e seu sandbox, PDF/resize, contraste, movimento reduzido e toque. A cobertura da abertura e das prateleiras inclui header arredondado, âncora do catálogo, expansão estável, preço lateral íntegro, fade nas capas e setas sem barra. A matriz verifica 1440/390/320px e ausência de overflow horizontal. Os casos de toque usam contexto móvel real do navegador (`isMobile` e `hasTouch`), em 390 × 1000: cartões inteiros oferecem preço/link sem hover; cartões parciais ocultam as ações até entrarem inteiros.

Em 16/11/2026, a suíte completa passou 25/25 em 39,5 s; build de produção e typecheck terminaram com código 0. A revisão independente da abertura e das prateleiras confirmou a correção do preço cortado no toque e encerrou sem achado material pendente nesse escopo; há nove capturas em `.impeccable/home-review/`. Veja decisões, evidências e limites em [docs/correcao-inicio.md](docs/correcao-inicio.md). O relato da entrega anterior, incluindo auditoria de dependências e a matriz geral de telas, permanece em [docs/verificacao.md](docs/verificacao.md). É uma verificação da demonstração local; não equivale a auditoria WCAG completa. As fixtures são originais e podem ser regeneradas com `python tests/make_fixtures.py`.

## Próxima integração

Veja [docs/integracao-api.md](docs/integracao-api.md). O próximo passo é substituir o repositório demonstrativo pela API e suas licenças/autorização, sem reescrever as telas. Painel administrativo, dashboards, Expo, presentes e pagamentos reais continuam fora desta entrega.

Preferências de perfil público ainda são locais; não publicam o usuário. Aparência, notas e progresso dos textos demonstrativos ficam somente neste navegador. Arquivos locais não compartilham posição/notas com o catálogo fictício. PDF mantém cores e tipografia do próprio arquivo; mudanças de fonte demonstram o texto/EPUB.

Para limpar os dados de teste, remova apenas a chave `orelha.demo.v1` no armazenamento local desse endereço. Nenhuma senha, token ou número de cartão é salvo por esta aplicação.

## Referências técnicas

[Instalação do Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind com Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs) e [instalação manual do shadcn/ui](https://ui.shadcn.com/docs/installation/manual).
