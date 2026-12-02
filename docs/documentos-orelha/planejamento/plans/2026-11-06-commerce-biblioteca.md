# Pedidos, licenças e biblioteca

Pedido autorizado: fechar fluxo de acesso antes de progresso/anotações. Usuário
escolheu API com exemplos, deixando as novas telas para desenvolvimento próprio.
Base `788c20a`, worktree existente. Enunciado PDF e SQL de 2026-11-05 consultados.

## Contratos e decisões

- Loja pública: GET catalog/books, apenas published sem deleted_at, filtros e preço
  efetivo COALESCE(promo_price,price). Administração de catálogo mantém suas rotas.
- POST orders recebe bookIds distintos e paymentMethod card/pix. Usuário/preços/total
  vêm do servidor; snapshot em centavos inteiros. Até100 itens e total DECIMAL(8,2).
- POST orders/:id/simulate-payment recebe outcome approved/refused, sem dados de
  cartão. Apenas leitor/admin compra/confirma pedido próprio; recusa é terminal.
  Aprovação repetida é idempotente. Revalidar disponibilidade e licença ao pagar.
- Leitor consulta/cancela próprios pedidos; suporte/admin consultam todos, cancelam
  pendentes e reembolsam pagos com motivo. Sem DELETE/PATCH genéricos de pedidos.
- Cortesia/revogação de cortesia exclusivas de admin, para usuários ativos.
  Licenças de compra são revogadas por reembolso integral, sem edição financeira.
- Par user/book único, linha revogada reaproveitada na nova concessão. Campo técnico
  licenses.access_version invalida URLs após revogação/reativação. Preservar histórico
  de alterações em auditoria, sem apagar pedidos ou licenças.
- Serializar mutações por usuário (lock antes do pedido e livros em ordem estável).
  Pagamento/licenças/auditoria atômicos. Reembolso só revoga licença ainda vinculada
  ao pedido reembolsado, preservando eventuais concessões posteriores.
- Biblioteca própria para qualquer usuário ativo que tenha licença. Editor não acessa
  pedidos; ter licença própria não concede acesso financeiro ou a bibliotecas alheias.
- POST library/:bookId/access emite URL relativa assinada de5min. GET do arquivo
  exige também Bearer, licença atual, usuário ativo, versão de concessão e arquivo.
  Compradores mantêm acesso a livros indisponíveis/excluídos logicamente. Servir
  arquivo privado pelo Drive, com Range, sem abrir rota pública do disco.

## Execução

1. Testes HTTP de compra, snapshots, permissões/isolamento, transições, cortesia,
   reembolso/reativação, acesso assinado/range/revogação e concorrência/rollback.
2. Migrations de orders/order_items/licenses, CHECKs, FKs e índices do diagrama;
   modelos Lucid e regras de geração preservando enums.
3. Services transacionais, validators, transformers, middleware de perfis e rotas.
4. Exemplos commerce.http e documentação dos endpoints/decisões.
5. Suíte em PostgreSQL isolado, typecheck/lint/build, revisão independente e Graphify.

Sem implementação de progresso/anotações, gateway real ou interfaces de compra.
Sem commit/push até pedido específico. `.env.example` preexistente preservado.
