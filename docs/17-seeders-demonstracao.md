# Dados de demonstração da Orelha

Com o banco local preparado, execute `node ace db:seed` em `apps/backend`. Os seeders desta etapa rodam em desenvolvimento e usam os arquivos do repositório. O catálogo reúne os 12 títulos fictícios e quatro obras brasileiras em domínio público, com capa e arquivo completo. Os clássicos têm preços fictícios em reais e entram na biblioteca pelo fluxo de compra simulada.

## Edições

| Obra | Autoria | Ano da publicação em livro | Formato | Preço de teste | Fonte do texto |
| --- | --- | --- | --- | --- | --- |
| O Alienista | Machado de Assis | 1882 | PDF | R$ 9,90 | Conto em [Papéis Avulsos, registro 57001](https://www.gutenberg.org/ebooks/57001), transcrição de Laura Natal Rodrigues e Marc D'Hooghe. |
| Úrsula | Maria Firmina dos Reis | 1859 | PDF | R$ 14,90 | [Transcrição da edição original por odanoburu](https://github.com/odanoburu/ursula), publicada sob Unlicense. [Ficha bibliográfica da UFSC](https://literaturamaranhense.ufsc.br/documentos?id=195838&locale=pt_BR). |
| Triste Fim de Policarpo Quaresma | Lima Barreto | 1915 | EPUB | R$ 16,90 | [Edição de 1915, registro 67535](https://www.gutenberg.org/ebooks/67535), transcrição de Laura Natal Rodrigues. |
| A Falência | Júlia Lopes de Almeida | 1901 | EPUB | R$ 18,90 | [Primeira edição, registro 69229](https://www.gutenberg.org/ebooks/69229), transcrição de Laura Natal Rodrigues. |

Os arquivos em `apps/backend/database/fixtures/public-domain` preservam a grafia das transcrições e usam novas capas. Os dois EPUBs têm sumário por capítulo. A contagem de páginas de cada EPUB corresponde a uma edição de referência paginada a partir do mesmo texto. A paginação no leitor varia com o tamanho da fonte e da tela.

Os autores faleceram em 1908, 1917, 1922 e 1934, respectivamente. O prazo de proteção patrimonial dos textos originais já expirou no Brasil conforme o [art. 41 da Lei 9.610/1998](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

## Pedidos e avaliações

| Conta de demonstração | O que ver após entrar |
| --- | --- |
| `clara.demo@livraria.test` | Um pedido pago em três parcelas, um pendente e um cancelado. Biblioteca com *O Alienista*, *Úrsula* e *O jardim das horas*. |
| `rafael.demo@livraria.test` | Um pedido pago por Pix, um recusado e um reembolsado. Biblioteca com *Triste Fim de Policarpo Quaresma*, *A Falência* e *Depois da última estação*. |
| `beatriz.demo@livraria.test` | Um pedido pago e avaliações em um perfil privado. |

As contas usam a senha local dos demais [usuários de teste](04-crud-autores.md). Os seis comentários são fictícios. Os pedidos passam pelos mesmos serviços de pagamento, licença e reembolso usados no site. As datas dos pedidos são relativas à primeira carga e servem como referência para escolher o período nos relatórios.

A segunda execução identifica pedidos pelo número `ORD-DEMO-*` e avaliações pelo par leitor e livro. No catálogo, ela preenche o preço dos clássicos que ainda têm o valor original de R$ 0,00 e preserva valores ajustados pelo painel. Os pedidos existentes preservam o valor registrado na compra. As contas, as avaliações editadas e as transições concluídas também são preservadas. O seeder de atividade prepara as contas e o catálogo também quando executado sozinho.
