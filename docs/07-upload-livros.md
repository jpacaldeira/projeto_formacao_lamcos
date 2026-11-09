# Capas e arquivos de livros

Administrador e editor podem gerenciar os arquivos do livro no botão **Arquivos**
do painel em `/painel`. Primeiro salve o cadastro como rascunho ou indisponível.
Depois envie capa e e-book, vincule autor/categoria e altere o status para publicado.
Não é necessário executar novas migrations nesta etapa.

## Formatos e limites

| Arquivo | Campo multipart | Tipos | Limite |
|---|---|---|---|
| Capa | `cover` | JPG/JPEG, PNG, WebP | 2 MB |
| E-book | `ebook` | PDF, EPUB | 20 MB |

O multipart aceita até 25 MB no total, para comportar os arquivos e seus metadados.
Cada endpoint recebe um arquivo. O servidor valida tamanho/extensão via VineJS e
confere a assinatura binária e a extensão original. Para EPUB, exige ZIP com entrada
inicial `mimetype`, sem compressão/extra, contendo `application/epub+zip`.
Isso identifica o formato; não é uma validação completa do documento nem antivírus.
O conteúdo não é descompactado ou executado durante o upload.

## API

Todos os endpoints abaixo exigem Bearer token de administrador/editor:

| Método | Rota | Efeito |
|---|---|---|
| POST | `/api/v1/books/:id/cover` | Envia/substitui a capa |
| DELETE | `/api/v1/books/:id/cover` | Remove a capa |
| POST | `/api/v1/books/:id/ebook` | Envia/substitui o e-book e define o formato |
| DELETE | `/api/v1/books/:id/ebook` | Remove o e-book e limpa o formato |

Sucesso retorna 200 com o livro atualizado em `data`. A representação de livros
agora inclui `coverUrl` (ou null) e `hasEbook`. Nunca inclui `coverPath`, `ebookPath`
ou URL de download do e-book. Arquivo ausente/inválido/grande retorna 422; o limite
multipart total pode retornar 413; livro inexistente/excluído retorna 404.

Exemplo no terminal, usando arquivos locais e um token válido:

```bash
curl -X POST http://127.0.0.1:3333/api/v1/books/1/cover \
  -H "Authorization: Bearer SEU_TOKEN" \
  -F "cover=@/caminho/para/capa.png"

curl -X POST http://127.0.0.1:3333/api/v1/books/1/ebook \
  -H "Authorization: Bearer SEU_TOKEN" \
  -F "ebook=@/caminho/para/livro.epub"
```

Troque o ID 1 pelo ID real. No Codespace os arquivos selecionados no painel podem
vir diretamente do seu computador; os exemplos curl leem arquivos do terminal.
O navegador define o boundary multipart, sem `Content-Type` manual no JavaScript.

## Armazenamento e consistência

- Drive `bookCovers`: `storage/book-covers`, com URL pública `/uploads/book-covers`.
- Drive `ebooks`: `storage/ebooks`, privado e sem rota pública do Drive. A API de
  biblioteca oferece acesso com token/licença e URL assinada, conforme
  `08-pedidos-licencas-biblioteca.md`; o painel administrativo não tem download.
- Nomes gerados com UUID e extensão validada; nomes/caminhos fornecidos pelo cliente
  não são usados como destino. As pastas `storage` ficam fora do Git.
- Livro e auditoria são alterados na mesma transação, com lock de linha. Em falha,
  o upload novo é removido. A mídia antiga é removida depois do commit. Uma falha
  nessa limpeza é registrada no log, sem invalidar a alteração confirmada.
- O formato vem do arquivo. Com e-book cadastrado, alterar o formato pelo PATCH
  JSON retorna 422 `BOOK_FORMAT_MANAGED_BY_FILE`; enviar outro arquivo o atualiza.
- Livro publicado aceita substituir arquivos, mas remover capa/e-book retorna 422
  `BOOK_PUBLICATION_INCOMPLETE`. Primeiro altere o status para draft/unavailable.
- A exclusão lógica do livro preserva os arquivos, assim como preserva os vínculos.
  Uma capa já pública continua acessível pelo URL conhecido. Não há rota de acesso
  público ao e-book. Restauração/purga física serão tratadas separadamente.

## Arquivos alterados e verificação manual

`config/drive.ts` e `config/bodyparser.ts` configuram armazenamento e limite total;
`validators/book.ts` valida os campos multipart; `book_media_controller.ts` confere
assinaturas e coordena os arquivos; `book_service.ts` aplica transação/auditoria;
`book_transformer.ts` inclui URL/presença; `start/routes.ts` registra os endpoints.
Os três arquivos `public/painel` incluem botão, prévia e formulários de upload.

No painel: cadastre um livro rascunho, abra Arquivos, envie uma capa e um PDF/EPUB,
confira a imagem e o formato na listagem. Edite para published após vincular autor
e categoria. Confirme que remover arquivos é bloqueado até voltar a draft, e que
substituir um e-book por outro formato atualiza a indicação na tela.
