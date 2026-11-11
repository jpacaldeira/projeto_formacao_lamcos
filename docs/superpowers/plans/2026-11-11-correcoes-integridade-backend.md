# Correções de integridade — worktree categories-crud

Base: `531bf8f98496b2d312c1387ae097252def731b92`. Local autorizado: worktree `codex/categories-crud`.
Pedido: corrigir problemas atuais com baixo risco e conferir relações das tabelas; frontend e novas funcionalidades ficam fora do escopo.

## Plano de execução pelo Orelha

1. Reproduzir em testes o nome longo aceito, defaults ausentes no cadastro, erro de e-mail duplicado concorrente e FK de auditoria confundida com vínculo de livro.
2. Alinhar nome a varchar(255), definir perfil/status somente no servidor, traduzir a constraint única específica e limitar a tradução de FK à exclusão de autor.
3. Alinhar o gerador Tuyau ao JSON real de validação; gerar os arquivos pelo framework.
4. Proteger operações destrutivas de teste pela conexão primária resolvida e separar preparação de banco de testes unitários.
5. Ampliar ignore de ambientes secretos, preservando exemplo/teste versionados.
6. Conferir as onze migrations, pivôs e uso das relações nos serviços; documentar lacunas reais sem criar tabelas por inferência do diagrama.
7. Executar regressões num PostgreSQL 16 descartável separado, typecheck, lint, revisão independente, Git e Graphify com escopo do backend.

## Restrições e decisões

- Preservar a alteração preexistente em `.env.example`; não ler nem editar ambientes ou conteúdo pessoal excluído.
- Não alterar frontend, instalar pacotes, fazer commit/push ou aplicar migrations no banco de desenvolvimento.
- O banco de verificação usa diretório próprio ignorado, loopback, porta aleatória e credenciais sintéticas; nunca reutiliza o cluster de outra etapa.
- Não mudar política de e-mail, token, preço, licença ou CORS nesta correção.
- Não há FK básica ausente nas migrations revisadas. Auditoria polimórfica não deve ganhar FK para uma entidade removível.
- Modelos sem decorators de relação não significam FK ausente: os serviços consultam `author_book`, `category_book` e demais chaves explicitamente.
- A consulta original ocorreu no checkout errado (56839d3). Suas conclusões de módulos ausentes foram descartadas e a tentativa de edição foi revertida antes desta etapa.

## Foco da revisão

- Constraints não relacionadas devem continuar propagando o erro original.
- Perfis/status enviados pelo cliente não podem sobrescrever defaults internos.
- A guarda de testes deve rejeitar ambiente e conexão ambíguos antes de qualquer comando destrutivo; unitários não preparam banco.
- Os tipos de erro devem corresponder a `{ code, message, fields }` e continuar gerados pelo framework.
- Vínculos reais devem bloquear exclusão; rollback e auditoria devem permanecer atômicos.

## Progresso

- [x] Reconhecido o checkout correto e preservada a mudança local do usuário.
- [x] Conferidas migrations e consultas das relações existentes.
- [x] Regressões reproduzidas, correções e verificações: 131 testes; 33 unitários sem banco; typecheck e lint.
- [x] Revisão independente e Graphify: parecer/limitações no arquivo de verificação; 13 arquivos de backend revisados.
