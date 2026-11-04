# Roadmap sugerido

Ordem pensada para ir do mais simples ao mais complexo, reaproveitando o que se aprende em cada etapa.

1. Ambiente e API no ar (ver `01-primeira-etapa.md`)
2. Usuários com perfis, autorização (bouncer) e CRUD de autores e categorias
3. Livros: CRUD, relações N:N, regras de publicação e status
4. Upload de capa e arquivo (Drive do AdonisJS), validação de tipo e tamanho, URL assinada com licença
5. Pedidos, itens e pagamento simulado, com licenças criadas na mesma transação
6. Biblioteca, progresso de leitura e marcações, com last write wins
7. Avaliações e moderação, recálculo da nota média
8. Log de auditoria e reembolso
9. Relatórios e dashboards, exportação CSV
10. Web (Next.js + shadcn/ui): loja, biblioteca, leitor com epub.js e painel admin
11. Mobile (Expo): login, loja, biblioteca e leitor
12. Seeders com livros de domínio público, README final, Swagger/OpenAPI

Dica: ao final de cada etapa, deixe as rotas testadas num cliente HTTP e documentadas, para não acumular dívida para o fim.
