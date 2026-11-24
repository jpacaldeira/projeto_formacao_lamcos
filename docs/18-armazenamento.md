# Armazenamento de arquivos

Configure o Drive no ambiente do backend, em `apps/backend/.env`. Reinicie a API
depois de mudar o driver.

| Ambiente | Driver | Endereço do serviço |
|---|---|---|
| Desenvolvimento local | `DRIVE_DRIVER=fs` (padrão) | Pastas `apps/backend/storage/` |
| AWS | `DRIVE_DRIVER=s3` | Endpoint padrão do S3 |
| MinIO | `DRIVE_DRIVER=s3` | Informe `S3_ENDPOINT` |

## S3 e MinIO

Provisione dois buckets distintos. O backend precisa listar os buckets e ler,
gravar e excluir objetos em ambos. Use uma identidade própria da aplicação.

| Bucket | Conteúdo | Acesso externo |
|---|---|---|
| `S3_PUBLIC_BUCKET` | Capas e fotos de autores | Somente leitura de objetos |
| `S3_PRIVATE_BUCKET` | E-books e avatares | Acesso privado |

No S3, mantenha as ACLs desativadas e controle o acesso pela política do bucket.
Permita `s3:GetObject` público somente nos objetos do bucket público. Mantenha o
bloqueio de acesso público no bucket privado. No MinIO, aplique o mesmo modelo
com leitura anônima restrita ao bucket público. O URL público precisa ser
acessível pelo navegador. Prefira nomes de buckets sem pontos ao usar o URL
padrão HTTPS da AWS.

```dotenv
DRIVE_DRIVER=s3
AWS_REGION=us-east-1
S3_PUBLIC_BUCKET=orelha-publico
S3_PRIVATE_BUCKET=orelha-privado
```

Na AWS, use uma credencial da cadeia padrão do SDK, como a função IAM da
aplicação. No MinIO, informe a região do servidor (normalmente `us-east-1`),
o endpoint interno, `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY`. O uso do
endpoint ativa o estilo de URL com o bucket no caminho.

```dotenv
S3_ENDPOINT=http://127.0.0.1:9000
```

Em produção, sirva a mídia pública via HTTPS. Se o endpoint MinIO for interno
ou houver CDN, defina `S3_PUBLIC_URL` com a URL base **do bucket público**, por
exemplo `https://arquivos.exemplo.com/orelha-publico/`. Esse valor só altera as
URLs entregues ao navegador. As operações de upload e leitura continuam usando
o endpoint configurado no SDK.

## Leitura e migração

Os e-books são transmitidos pela API com assinatura, token e licença ativa.
O servidor lê apenas o intervalo solicitado quando recebe um cabeçalho
`Range`. Os avatares também passam pela API, que aplica as regras de perfil.

Se já houver arquivos no disco local, copie o conteúdo de `storage/authors` e
`storage/book-covers` para a raiz do bucket público. Copie o de
`storage/avatars` e `storage/ebooks` para a raiz do bucket privado. Preserve os
nomes dos objetos e confira os arquivos antes de trocar o driver, pois o banco
grava essas chaves. A configuração usa os buckets existentes.
