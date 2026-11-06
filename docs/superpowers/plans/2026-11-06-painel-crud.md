# Painel simples do catálogo

Escopo autorizado: uma interface enxuta para experimentar os CRUDs existentes.
A escolha dos detalhes foi delegada pelo usuário. Usar HTML/CSS/JavaScript sem
dependências adicionais, servido pelo Adonis em `/painel`, no mesmo endereço da API.

1. Servir três arquivos públicos fixos, mantendo a autenticação nas rotas da API.
2. Implementar login de administrador/editor, navegação Livros/Autores/Categorias,
   busca, paginação, cadastro, edição e confirmação de exclusão. Usar os contratos
   reais da API e carregar todas as páginas das opções de relacionamentos.
3. Exibir carregamento, listas vazias, erros de validação e regras de publicação.
   O token fica apenas em memória. Sem dados demonstrativos misturados à API.
4. Verificar entrega HTTP, login/permissões e operações reais em PostgreSQL isolado;
   verificar interface em navegador quando disponível. Executar typecheck/lint,
   revisão independente e gerar relatório Graphify.

Não inclui upload de arquivos, auditoria visual, novos módulos ou novos endpoints
de negócio. A estrutura da API e seu controle de acesso continuam responsáveis
pelas regras. Sem commit/push nesta etapa.

Complemento autorizado: o usuário solicitou commit local do painel e adoção do
schema enviado, com tipos fechados de status/formato dos livros e perfil de usuário.
Preservar os tipos em `schema_rules.ts`, regenerar e conferir equivalência, verificar
valores inválidos na API/banco, atualizar a revisão e criar o commit. Push não solicitado.
