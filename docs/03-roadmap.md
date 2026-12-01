# Roadmap da Orelha

A ordem inicial foi ambiente e API, catálogo, comércio, leitura, avaliações, relatórios, web e Expo. Esta página registra o estado na entrega e aponta para o [guia do projeto](20-documentacao-projeto.md).

## Implementado

| Etapa | Entrega |
| --- | --- |
| Fundação | API AdonisJS, PostgreSQL, migrations, seeders, tokens, papéis e validação. [Execução local](../README.md) |
| Catálogo | CRUD de autores, categorias e livros, relações e publicação, arquivos privados, exclusão lógica e restauração. [Catálogo](05-crud-livros.md) |
| Comércio | Pedidos com preços congelados, pagamento simulado, cancelamento, reembolso, licenças e cortesias. [Comércio](08-pedidos-licencas-biblioteca.md) |
| Leitura | Biblioteca, retomada EPUB/PDF, marcadores, destaques e notas. [Leitura](14-leitura-retomada.md) |
| Contas e avaliações | Perfis e avatares, avaliações próprias, moderação e média agregada. [Contas](15-gestao-usuarios-avatares.md) · [Avaliações](11-avaliacoes.md) |
| Administração | Painel Next, visão geral, auditoria nas operações previstas, relatório de vendas e CSV, rankings e leitura. [Painel](16-fechamento-painel.md) |
| Web e Expo | Interfaces conectadas à mesma API para loja, conta, biblioteca e leitor. [Web](../apps/web/README.md) · [Expo](../apps/mobile/README.md) |
| Documentação | README de execução, documentação consolidada e referência HTTP Markdown. [Documentação](20-documentacao-projeto.md) · [API](19-rotas-api.md) |

## Pontos de fechamento

- **Homologação integrada.** Rodar o [roteiro de demonstração](20-documentacao-projeto.md#roteiro-de-demonstração) com API e PostgreSQL reais, incluindo uma leitura web → Expo no Android. Validação do bundle e testes em navegador ajudam a cobrir o código do Expo, enquanto o aparelho confirma aparência e gestos nativos.
- **Filtros no Expo.** A API e a web têm filtros exatos de autor, categoria e faixa de preço. O app busca por autor, título e categoria, e já expõe atalhos de categoria e preço. Se o avaliador exigir os mesmos controles em ambas as interfaces, resta expor a seleção exata de autor e a faixa livre de preço no Expo.
- **Produção.** A configuração de S3/MinIO está disponível. Provisionamento de buckets, credenciais de ambiente, publicação HTTPS e teste integrado com o armazenamento escolhido são etapas de operação. A homologação deve conferir também os logs e sua proteção de tokens, senhas e links assinados. O teste local usa `DRIVE_DRIVER=fs`. [Armazenamento](18-armazenamento.md)

O descritivo aceita documentação das rotas em README/Markdown ou Swagger/OpenAPI. A entrega usa a referência Markdown. O APK interno e o cache offline do Expo são opcionais.
