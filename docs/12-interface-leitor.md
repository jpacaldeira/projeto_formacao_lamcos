# Interface de testes do leitor

Com a API em execução (`npm run dev` em `apps/backend`), abra `/leitor` na mesma origem. No Codespaces, use a URL encaminhada da porta do servidor e acrescente `/leitor`.

Entre com uma conta de leitor ou use o cadastro da página. Com o seeder de desenvolvimento já executado, a conta é `reader@livraria.test` e a senha inicial é `DevAutores123!` (o seeder preserva senhas existentes). Contas administrativas usam `/painel`.

## Roteiro rápido

1. Em **Catálogo**, busque um livro publicado e abra **Ver detalhes**.
2. Crie um pedido, escolhendo Pix ou cartão. É uma simulação, sem cobrança real.
3. Em **Meus pedidos**, aprove ou recuse o pagamento; pedidos pendentes também podem ser cancelados.
4. Após a aprovação, abra o título em **Minha biblioteca**.
5. Teste **Ler PDF/EPUB na página** e **Baixar PDF/EPUB**, salve posição/percentual/dispositivo e reabra o livro para conferir os dados.
6. Crie um marcador com posição inicial, cor e nota opcional. Edite para destaque preenchendo também posição final e texto destacado. Exclua pela lista quando desejar.
7. Envie uma nota de 1 a 5, edite ou exclua a avaliação. A média e a lista pública são atualizadas após salvar.

O catálogo depende de livros publicados pelo painel de gestão, com os arquivos e vínculos exigidos pela API. Uma biblioteca vazia é esperada antes da primeira compra aprovada ou cortesia.

## Limites desta etapa

Interface simples em HTML/CSS/JavaScript. PDF usa o visualizador nativo do navegador (quando disponível). EPUB tem prévia do texto dos capítulos, usando a biblioteca fflate distribuída localmente; imagens, estilos e scripts do livro não são carregados. As posições e o progresso continuam manuais. A compra usa um livro por pedido; a API continua aceitando múltiplos livros. Moderação está no painel de gestão; reembolso e concessão/revogação de licenças continuam nas APIs administrativas. Nenhuma regra de domínio foi alterada.

O token fica na memória da aba, não é gravado em localStorage/cookies e é enviado no cabeçalho Authorization. Recarregar exige novo login. Sair revoga o token atual na API e limpa os dados da tela. O download obtém um link assinado e baixa com Bearer; a interface rejeita outra origem ou rota inesperada. As APIs continuam responsáveis por autenticação, permissões e licença ativa.

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `apps/backend/public/leitor/index.html` | Entrada, cadastro e estrutura das seções |
| `apps/backend/public/leitor/styles.css` | Layout simples e adaptação a telas menores |
| `apps/backend/public/leitor/app.js` | Consumo das APIs e formulários |
| `apps/backend/app/controllers/reader_panel_controller.ts` | Entrega da página e dos assets com no-store |
| `apps/backend/start/routes.ts` | Rotas da página e assets em `/leitor` |
| `apps/backend/tests/unit/reader_panel.spec.ts` | Sessão, navegação após erro, escape, envio e download |
| `apps/backend/tests/functional/reader_panel.spec.ts` | Entrega HTTP e proteção dos recursos pessoais |

Fluxo: página → JavaScript → APIs atuais → autenticação/validators/services → PostgreSQL/Drive → resposta renderizada.
