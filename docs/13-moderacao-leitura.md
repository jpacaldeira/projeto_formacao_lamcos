# Moderação visual e leitura simples

**Atualização:** a parte de leitura descrita nesta etapa foi substituída por PDF.js/epub.js com retomada e salvamento automático. Consulte [leitura com retomada](14-leitura-retomada.md). A moderação abaixo continua atual.

## Moderação

Abra `/painel`. Administrador (`admin`) vê catálogo e moderação; editor (`editor`) vê catálogo; atendimento (`support`) vê apenas moderação. Leitor continua em `/leitor`.

Na seção **Moderação**, filtre pelo ID do livro e pela situação. A tabela mostra os IDs da avaliação, livro e leitor, nota, comentário, situação e motivo. **Ocultar** exige motivo de até 2000 caracteres. **Alterar motivo** atualiza a justificativa de uma avaliação já oculta. **Restaurar** confirma a publicação novamente.

São chamadas às APIs existentes: `GET reviews`, `POST reviews/:id/hide`, `POST reviews/:id/restore`. As permissões permanecem no servidor; a interface apenas apresenta as ações autorizadas. A auditoria e a média continuam sendo atualizadas pela mesma transação do serviço. Não foi criada listagem de usuários.

Para testar com o seeder de desenvolvimento existente, use `support@livraria.test` ou `admin@livraria.test`, senha inicial `DevAutores123!` (o seeder preserva senhas já alteradas).

## Arquivo único e leitura

Cada livro continua com um único anexo. Não há conversão PDF↔EPUB nem geração dos dois formatos. Na biblioteca, o botão identifica o formato. Cada ação de download cria um único link temporário. O nome/extensão agora vem do MIME da resposta atual, validado com o cabeçalho do arquivo; não usa mais o formato possivelmente antigo da tela. Se o administrador substitui o anexo com a página aberta, o arquivo recebido conserva seu formato real e os rótulos são atualizados.

O relato de dois arquivos em um só clique **não foi reproduzido** na verificação local. Foi reproduzido e corrigido o caso verificável de extensão errada com a tela desatualizada. Os testes verificam PDF e EPUB separadamente e um arquivo por ação.

**Ler na página** usa a mesma autenticação, licença e link assinado do download:

- PDF: blob privado no visualizador do navegador. Se o navegador não oferecer visualizador embutido, use o download. O navegador embutido da ferramenta de teste não exibiu o PDF; o download e o destino do iframe foram verificados, sem afirmar validação visual do conteúdo PDF.
- EPUB: texto dos capítulos na ordem do spine, com seletor de capítulo. O conteúdo é interpretado em um documento XML separado e apresentado com `textContent`; HTML, scripts, imagens e links do e-book não são inseridos na página.
- Limites da prévia EPUB: 1000 entradas ZIP; 2 MiB por arquivo de texto; 16 MiB no conjunto de arquivos e texto materializado; 500 capítulos. Tamanhos incoerentes e capítulos repetidos são recusados. Formatos/codificações/estruturas não suportados continuam disponíveis para download.
- Fechar a leitura limpa o conteúdo e libera o blob; sair da conta também. Não há persistência do e-book em localStorage/cookies nem sincronização automática da posição com o visualizador.

O leitor usa a distribuição UMD local de [fflate 0.8.2](https://github.com/101arrowz/fflate), com licença e hash em `apps/backend/public/leitor/vendor/README.md`. O parsing usa a API [DOMParser](https://developer.mozilla.org/en-US/docs/Web/API/DOMParser/parseFromString). Nenhum asset dessa funcionalidade é carregado de CDN.

## Arquivos principais

| Arquivo | Alteração |
| --- | --- |
| `apps/backend/public/painel/index.html`, `app.js`, `styles.css` | Navegação por perfil, filtros, tabela e confirmação de moderação |
| `apps/backend/public/leitor/app.js`, `index.html`, `styles.css` | Arquivo pelo formato atual, leitura e limpeza do visualizador |
| `apps/backend/public/leitor/epub-reader.js` | Extração limitada e leitura de texto dos capítulos |
| `apps/backend/app/controllers/reader_panel_controller.ts`, `start/routes.ts` | Entrega local do código EPUB e fflate |
| `apps/backend/tests/unit/panel_moderation.spec.ts`, `epub_preview.spec.ts`, `reader_panel.spec.ts` | Perfis, comandos, escape, limites e formato do arquivo |

Nenhuma migration ou alteração do modelo de dados foi necessária.
