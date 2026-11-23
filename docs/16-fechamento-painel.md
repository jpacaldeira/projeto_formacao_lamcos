# Painel administrativo

O login em `/entrar` direciona a equipe para `/admin`. As contas de desenvolvimento estão descritas em [docs/04-crud-autores.md](04-crud-autores.md). A interface faz as chamadas pelo proxy do Next.js, e o AdonisJS aplica as permissões em cada requisição.

| Perfil | Ações |
| --- | --- |
| Administração | Gerencia catálogo e contas, consulta e altera pedidos, concede e revoga cortesias, modera avaliações e consulta indicadores e relatórios. |
| Edição | Gerencia livros, capas, arquivos, autores, fotos e categorias. |
| Atendimento | Consulta pedidos e licenças, cancela pedidos pendentes, reembolsa pedidos pagos e modera avaliações. |

As ações de cancelamento e reembolso ficam no detalhe do pedido. A confirmação do reembolso exige motivo. A API revoga os acessos originados pela compra reembolsada e mantém o histórico. A situação de uma conta é editada em **Usuários**. Para criar uma subcategoria, selecione uma categoria pai ao editar ou cadastrar. A foto do autor pode ser enviada depois do cadastro.

## Relatórios da API

Requisições `GET` sob `/api/v1/reports` exigem o token de uma conta de administração ativa.

| Rota | Parâmetros | Resultado |
| --- | --- | --- |
| `/sales` | `from`, `to`, `categoryId` | Pedidos, pagamentos, reembolsos, receita bruta e ticket médio, com totais e detalhamento diário. Valores monetários em centavos. |
| `/sales.csv` | `from`, `to`, `categoryId` | Detalhamento diário com os mesmos filtros. CSV UTF-8 com BOM, ponto e vírgula como separador e vírgula decimal. |
| `/best-sellers` | `from`, `to`, `categoryId`, `sort` | Até 50 livros em pedidos pagos, com quantidade e receita. Ordenação por `quantity` (padrão) ou `revenue`. |
| `/reading` |  | Contas distintas com progresso atualizado nos últimos 30 dias e até 50 livros, ordenados pelo número de leitores e depois pelo percentual lido médio. |
| `/ratings` | `page`, `perPage` | Nota média por livro, calculada a partir das avaliações visíveis. O painel abre a lista de ocultas no módulo de moderação. |

As datas são inclusivas, no formato `AAAA-MM-DD`, e os dias seguem o horário de Brasília. Sem datas, o período inclui hoje e os 29 dias anteriores. O relatório agrupa pelo dia de criação do pedido e considera o status atual. Um reembolso posterior é atribuído ao dia do pedido original. O filtro por categoria considera os itens vinculados diretamente à categoria atual e conta cada pedido uma vez.

A receita bruta soma os preços congelados dos itens de pedidos pagos e reembolsados. O ticket médio bruto divide essa receita pela quantidade de pedidos pagos e reembolsados. A visão geral desconta os reembolsos para mostrar a receita líquida.

## Próxima etapa do backend

- Configurar S3 ou MinIO por ambiente, preservar acesso privado a e-books e validar a leitura assinada e por intervalos de bytes. O Drive atualmente usa disco local, e o limite de 20 MB para e-books está fixo no validador. O descritivo pede limite configurável.
- Consolidar os contratos da API e as instruções de instalação e execução. O descritivo aceita README ou documentação OpenAPI. A aplicação Expo é uma entrega própria e a pasta `apps/mobile` ainda é um marcador.
