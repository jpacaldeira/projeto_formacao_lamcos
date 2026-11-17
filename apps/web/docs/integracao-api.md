# Integração futura com a API existente

Esta etapa entregou a UI navegável, não uma integração parcialmente disfarçada. `StoreProvider` usa exclusivamente dados de demonstração. Não há chave de ambiente que faça uma troca automática para a API.

Rotas observadas na worktree `codex/categories-crud`, base `2208ceb3ef3bc03548dcb8113eaf97181d9beb6a`:

| Tela | Contrato existente | Trabalho de integração |
| --- | --- | --- |
| Catálogo/detalhes | `GET /api/v1/catalog/books`, `GET /api/v1/catalog/books/:id` | Mapear paginação, centavos/valores decimais, filtros e capas. O recurso observado retorna authorIds/categoryIds, não nomes públicos; definir expansão pública desses vínculos antes de prometer busca agrupada por nomes em produção. |
| Acesso | `POST /api/v1/auth/login`, `POST /api/v1/auth/signup` | Substituir sessão demo, validar erros Vine/limite de login e tratar papéis. Escolher sessão web segura; não transferir token para o localStorage de demonstração. |
| Perfil | `GET/PATCH /api/v1/account/profile`, `POST /api/v1/account/password` | Integrar dados e validação; foto usa `/api/v1/users/:id/avatar` com autorização. Favoritos/visibilidade pública não estão implementados nesse contrato. |
| Pedido | `POST /api/v1/orders`, `POST /api/v1/orders/:id/simulate-payment`, `GET /api/v1/orders` | Preço/licença vêm do servidor, não do cliente. Ler resultado real da simulação; definir contrato para as parcelas apresentadas na UI. |
| Biblioteca/menu | `GET /api/v1/library`, `GET /api/v1/library/:bookId` | Trocar IDs locais por licenças ativas, erros de indisponibilidade/revogação e paginação. |
| Avaliação | `GET/POST/PATCH/DELETE /api/v1/library/:bookId/review` | Integrar nota/comentário próprios e moderação; avaliações públicas por `/api/v1/catalog/books/:id/reviews`. |
| Leitura/download | `POST /api/v1/library/:bookId/access`, `GET /api/v1/library/:bookId/file` | Usar link assinado e token conforme contrato, renovar após expiração, baixar com autorização e não expor arquivo privado como URL pública. |
| Progresso | `GET/PUT /api/v1/library/:bookId/progress` | EPUB usa posição CFI, PDF usa página; não enviar o índice fictício de 12 páginas como posição real. Tratar troca de arquivo/versão e último dispositivo. |
| Notas/marcadores | `/api/v1/library/:bookId/annotations` | Mapear tipo/posição reais, privacidade e licença. Não sincronizar automaticamente anotações de arquivo local com livro adquirido. |

O carrinho pode continuar local, mas o pedido precisa ser validado e recalculado pela API. O modelo de sessão de demonstração não fornece autorização: esconder um botão ou testar `owned` no navegador não substitui a checagem do backend.

Também faltam, fora da UI desta etapa: integração de recuperação de senha, suporte real a perfis públicos/favoritos, estado de rede/carregamento dos endpoints, URLs públicas do frontend e CORS/armazenamento de produção. Não houve migration, seeder ou alteração de configuração de produção nesta entrega.
