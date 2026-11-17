# Orelha — web do leitor

Verdade do produto consolidada do histórico aprovado pelo usuário em 16/11/2026. Não houve nova entrevista: o usuário pediu expressamente implementar o que já desenhamos e autorizou ajustes de acabamento.

Livraria digital de ebooks, com catálogo público, carrinho, compra simulada, pedidos, biblioteca e leitor dedicado. Público: leitores; gestão corporativa/admin fica fora desta etapa. API AdonisJS 7/PostgreSQL existente; web prevista em Next.js App Router, TypeScript, Tailwind e shadcn/ui. Expo fica para etapa posterior.

Esta primeira versão web é uma demonstração integrada: dados editoriais fictícios, autenticação demonstrativa sem validar credenciais reais, compras sem cobrança, estado local do navegador. Não representa integração concluída com API, autorização real, perfis públicos, recuperação de senha ou armazenamento de produção. Arquivos locais EPUB/PDF podem ser abertos pelo próprio usuário no leitor. Sem enviar seus arquivos a um servidor.

Fluxo principal aprovado: catálogo → detalhes → carrinho → pagamento simulado → pedidos/biblioteca → menu privado do livro com avaliação/download → leitor separado. O menu da conta reúne perfil, biblioteca, pedidos e configurações. Logo é o SVG aprovado, sem redesenho.

Manter paleta escura azul e creme; leitor com aparência independente. Sem presentes, juros, frete, estoque, quantidade de um mesmo ebook ou painel corporativo. Parcelamento até 3x demonstrativo. Não armazenar senha, token ou dados de cartão. Nunca pedir cartão real numa simulação.
