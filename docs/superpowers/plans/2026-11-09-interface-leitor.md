# Interface simples do leitor

Pedido: permitir testar visualmente as funcionalidades existentes; design definitivo será definido pelo usuário depois.

- [x] Servir `/leitor` com HTML, CSS e JavaScript próprios, sem dependências novas.
- [x] Login/cadastro de leitor, token apenas em memória e logout na API.
- [x] Catálogo com busca e paginação; detalhes, avaliações públicas e criação de pedido individual.
- [x] Pedidos com aprovação/recusa simulada e cancelamento de pendentes.
- [x] Biblioteca com download autenticado, progresso, CRUD de marcações e avaliação própria.
- [x] Verificar entrega HTTP, contratos do cliente, sessões e tratamento de conteúdo não confiável.
- [x] Revisão independente; corrigida preservação da navegação quando GET falha.
- [x] Conferência no navegador: compra/aprovação/biblioteca/progresso/avaliação/marcação/download/logout; corrigida colisão de `form.id`.
- [x] Revisão Git e Graphify; links e arquivos do diff conferidos.

Decisões: usar as APIs atuais; pagamento claramente simulado; posições manuais; nenhum visualizador de e-book embutido; contas de gestão continuam em `/painel`. Sem novas regras de domínio, migrations, commit ou push nesta etapa.
