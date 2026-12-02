# Gestão de usuários e avatares

Base: `2eb5a1944614d9ab43e901594bcdcf7ddc20807f`, worktree `codex/categories-crud`.
Escopo autorizado: implementar as pendências de gestão de usuários e avatar. O usuário pediu somente explicação de seeders e armazenamento de produção, deixando o restante para depois do planejamento do frontend.

## Abordagem

Repetir as camadas existentes de autores/livros: validators, controller, service, transformer e transações Lucid com auditoria. Não concentrar persistência no controller nem mudar frontend/stack. A execução foi autorizada no pedido atual; as escolhas técnicas abaixo são do agente, fundamentadas no descritivo e na estrutura existente, não escolhas adicionais atribuídas ao usuário.

## API e permissões

- GET/POST `/api/v1/users`, GET/PATCH/PUT/DELETE `/api/v1/users/:id`: somente admin ativo. DELETE inativa; nunca apaga fisicamente contas ou suas relações.
- GET `/api/v1/account/profile` preservado; PATCH permite alterar nome/e-mail próprios. Troca de e-mail exige senha atual. Perfil/status não são editáveis por essa rota.
- POST `/api/v1/account/password`: senha atual, nova senha e confirmação; revogar todos os tokens e exigir novo login. Sem recuperação de senha ou e-mail de convite nesta etapa.
- GET/POST/DELETE `/api/v1/users/:id/avatar`: somente dono ativo ou admin. Outros recebem 404. O cadastro/listagem devolve `avatarUrl` relativo a essa rota protegida, nunca a chave de armazenamento.
- Avatar JPG/JPEG/PNG/WebP até 2 MB, nome aleatório, disco privado `avatars` com serveFiles=false. Frontend futuro obtém imagem com Bearer; nenhum protótipo será editado.

## Segurança e consistência

- Revalidar ator/conta dentro da transação, bloqueando os IDs de ator e alvo em ordem crescente com FOR NO KEY UPDATE. Isso evita a corrida entre dois admins revogando o acesso um do outro e não conflita com o KEY SHARE das FKs de auditoria.
- Admin não pode mudar o próprio papel ou inativar a própria conta. Isso evita deixar a aplicação sem acesso administrativo por essa operação.
- Alterar papel/e-mail ou inativar revoga tokens na mesma transação. Reativar não restaura tokens antigos. Mudanças de senha também revogam todos os tokens.
- Cadastro interno não emite token e escolhe campos explicitamente. Senhas, hashes e senha atual nunca entram na auditoria nem na resposta.
- Unique de e-mail preservado e seu handler 422 existente reaproveitado. Não mudar normalização/caixa dos e-mails.
- Nome obrigatório nos novos cadastros administrativos; manter a compatibilidade do autocadastro atual e a nulabilidade legada do banco. A reconciliação estrutural completa com o SQL não será feita implicitamente.
- Escritas de usuários, revogação de tokens e auditoria são atômicas. Avatar é compensado se o banco falhar; arquivo antigo limpo somente depois do commit.

## Persistência e limites

Migration nova adiciona somente `users.avatar_path` nullable varchar(500), reversível. Não alterar migrations antigas, apagar dados, criar relações artificiais ou editar schema gerado à mão. Aplicação/regeneração apenas no PostgreSQL descartável da etapa; migration no banco de desenvolvimento fica para o usuário.

Sem seeders novos, S3/MinIO, relatórios, frontend, dependências novas, commit ou push. Preservar `.env.example` e não ler ambientes, uploads pessoais ou conteúdo excluído pelas instruções.

## Verificação e entrega

Testes HTTP para PoLP, criação/lista/filtros, atualização/inativação/reativação, contas e relações preservadas, tokens, concorrência administrativa, perfil/senha, avatar privado, validação/limpeza e rollback de auditoria. Executar testes antes da implementação quando aplicável, depois suíte completa em PostgreSQL descartável, typecheck/lint, revisão independente e Graphify. Documentar os endpoints e o comando de migration pendente no banco do usuário.

Login também usa o mesmo lock e insere o token na mesma transação/conexão por provider local; não modifica o provider compartilhado e preserva a expiração de 7 dias.
