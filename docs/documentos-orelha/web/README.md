# Orelha Web

A aplicação Next.js reúne catálogo, conta, pedidos, biblioteca, leitor e painel administrativo. O pagamento é simulado. O AdonisJS controla acesso e persistência. O navegador usa o proxy do Next em `/api/backend/*` e recebe a sessão em cookie HttpOnly.

## Rodar com a API

Prepare o banco e inicie o AdonisJS pelo [README da raiz](../operacao/README.md#como-rodar-a-api-localmente). Em outro terminal, a partir da raiz do repositório:

```powershell
Set-Location apps/backend
npm.cmd --prefix ../web ci
npm.cmd --prefix ../web run dev
```

Abra a [loja local](http://127.0.0.1:3000) e use uma das [contas de demonstração](../guias/17-seeders-demonstracao.md). O [painel](http://127.0.0.1:3000/admin) recebe contas da equipe e exibe o menu conforme o papel.

`API_BASE_URL` é configurada no servidor Next. O padrão é `http://127.0.0.1:3333`. No Codespaces, rode API e Next no mesmo ambiente e abra a porta 3000 encaminhada pelo VS Code. Assim o navegador usa o Next e o Next acessa a API pelo endereço interno.

## Ler e verificar

O leitor abre EPUB e PDF da biblioteca com licença ativa e registra progresso e marcações na conta. EPUB/PDF aberto pelo menu de arquivo local fica no dispositivo. A aparência é independente da loja.

- [Contratos da API](../guias/19-rotas-api.md)
- [Painel e relatórios](../guias/16-fechamento-painel.md)
- [Arquitetura e demonstração integrada](../guias/20-documentacao-projeto.md)
- [Testes Playwright](../../../apps/web/tests) e `npm.cmd --prefix ../web run typecheck` a partir de `apps/backend`

Para rodar a suíte web com respostas controladas, abra dois terminais em `apps/backend`. No primeiro, inicie uma instância Next para os testes.

```powershell
$env:API_BASE_URL = 'http://127.0.0.1:3318'
npm.cmd --prefix ../web run dev -- --port 3210
```

No segundo, execute o Playwright.

```powershell
npm.cmd --prefix ../web test
```

Os testes de integração levantam a API de teste na porta 3318. No Windows, o Playwright procura o Chrome instalado. Use `CHROME_PATH` para indicar outro caminho do executável. O roteiro do guia do projeto cobre também a validação com o backend e o banco reais.
