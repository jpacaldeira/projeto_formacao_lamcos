# Auditoria do checklist da Orelha

**02/12/2026 · branch `codex/categories-crud` · código em `6b36b07`**

Foram conferidos os 115 itens do checklist na loja web, no aplicativo Expo e na API. O escopo de entrega é uma livraria digital com pagamento simulado e arquivos protegidos por licença. [Escopo e roteiro da demonstração](../guias/20-documentacao-projeto.md)

| Situação | Itens | Critério |
| --- | ---: | --- |
| Atende | 27 | O código cobre o caso no fluxo atual. |
| Parcial | 24 | Existe tratamento, com alguma situação descoberta. |
| Lacuna | 12 | Comportamento ausente ou problema confirmado. |
| A validar | 17 | Falta teste específico, em aparelho ou no ambiente de entrega. |
| Fora do fluxo atual | 35 | A situação depende de recurso ausente ou fora do escopo da demonstração. |

## Pendências com maior impacto

1. **Criação do pedido.** Repetir a requisição após perda de conexão pode deixar mais de um pedido pendente para o mesmo carrinho. A confirmação de um pedido específico e a concessão de licenças já têm proteções próprias.
2. **Carga inicial da loja.** A home e a abertura direta da ficha de um livro podem esperar a busca de todas as páginas do catálogo. A API já expõe o detalhe por ID. No detalhe web, um ID inexistente também precisa devolver HTTP 404.
3. **ISBN.** Falta normalizar separadores e formatos equivalentes, validar o dígito, evitar duplicatas e usar o identificador na busca pública.
4. **Capas e leitura.** A capa web fica sem fallback quando o arquivo falha. Novas requisições de trechos de PDF depois da expiração do link podem interromper a leitura no Expo.
5. **Conta e continuidade.** Recuperação de senha, restauração de checkout após expiração, carrinho entre dispositivos e exclusão de conta são lacunas de uma operação pública. A aplicação atual usa login por e-mail, carrinho local e inativação administrativa.

## Verificações executadas

- **Web.** Build de produção concluído. Sete testes Playwright passaram com API simulada, cobrindo sessão via proxy, filtro de preço, filtros de autor e categoria, avatar do painel, biblioteca em viewport móvel, compra e persistência de posição de EPUB. [Testes da web](../../../apps/web/tests/api-integration.spec.ts)
- **Expo.** TypeScript passou. Navegação nativa, recursos de acessibilidade, links, backup, consumo de rede e distribuição iOS ainda dependem de aparelho ou build nativa publicada.
- **API.** Os 39 testes unitários passaram. A preparação da suíte funcional falhou na conexão com PostgreSQL em `127.0.0.1:5432`. A auditoria examinou o código e os testes existentes para os fluxos cobertos por essa suíte.
- **Infraestrutura.** CDN, HTTPS, tráfego de pico, logs do provedor e prazos de exportação precisam de verificação no ambiente de entrega.

## Catálogo e livros

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| ISBN-10 vs ISBN-13 | Lacuna | O sistema grava ISBN-10 e ISBN-13 como texto. Equivalentes podem virar cadastros distintos. |
| ISBN com hífen vs sem hífen | Lacuna | A unicidade compara o valor gravado. Com e sem hífen passam como valores diferentes. |
| Dígito verificador do ISBN | Lacuna | O formulário e a API aceitam o texto sem validar o dígito verificador. |
| Edições diferentes do mesmo título | Atende | Cada edição cadastrada tem ID, preço e licença próprios. Agrupamento de edições e SKU físico estão fora do escopo atual. |
| Autor com acento, apóstrofo ou nome composto | Parcial | O cadastro aceita nomes compostos, acentos e apóstrofos. A busca por termos funciona melhor que a busca por pontuação, especialmente nos seletores. |
| Título com caracteres especiais | Atende | A tela e a rota usam o ID numérico. Caracteres especiais ficam no título exibido. |
| Slug duplicado | Atende | As URLs dos livros usam IDs únicos, inclusive quando títulos coincidem. |
| Sinopse com HTML vindo da editora | Atende | A sinopse é exibida como texto pela web e pelo app. Tags ficam literais. |
| Capa em proporção estranha | Parcial | A web usa recorte para preencher a capa e pode cortar imagens muito largas. O app preserva as proporções da imagem. |
| Capa que 404a | Lacuna | O Expo aplica fallback quando a imagem falha. A capa web não tem tratamento próprio para erro de carregamento. |
| Livro "sem estoque" | Atende | Para arquivos digitais, a API revalida publicação, arquivo e licença ao criar e confirmar a compra. |
| Pré-venda | Fora do fluxo atual | O fluxo publica um livro pronto. Pré-venda e liberação futura não fazem parte da compra atual. |
| Preço de capa vs preço com desconto | Atende | O preço promocional precisa ser menor que o de capa. A compra usa o preço efetivo e salva o valor no pedido. |
| Livros de série/coleção | Fora do fluxo atual | O catálogo tem categorias e autores. Série, coleção e ordem de volumes estão fora do modelo atual. |
| Idioma/localização do livro | Parcial | O idioma aparece na ficha do livro. A busca tem filtros por autor e categoria, sem filtro por idioma. |

[Validação de livro](<../../../apps/backend/app/validators/book.ts>) · [Modelo inicial de livros](<../../../apps/backend/database/migrations/1793984400000_create_books_and_pivots_tables.ts>) · [Catálogo da API](<../../../apps/backend/app/controllers/catalog_controller.ts>) · [Capas na web](<../../../apps/web/src/components/book-cover.tsx>) · [Capas no Expo](<../../../apps/mobile/src/ui/book-cover.tsx>)

## Next.js

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Hydration mismatch | A validar | A build e o teste do avatar passaram. Isso não cobre diferenças de locale, fuso e hidratação em todos os navegadores. |
| Timezone | Atende | A ficha usa ano de publicação, sem conversão de datas de lançamento. Relatórios usam o fuso de Brasília e a data de avaliação pode seguir o navegador. |
| Cache do `fetch` no Next 15+/16 | Atende | O proxy da API usa no-store. Dados já abertos em outra aba podem ficar antigos até a próxima consulta. |
| `revalidatePath`/`revalidateTag` esquecido | Fora do fluxo atual | O catálogo consulta a API dinamicamente. Esse fluxo dispensa tags de invalidação de página estática. |
| ISR com `generateStaticParams` | Fora do fluxo atual | A publicação não passa por ISR nem por generateStaticParams. |
| `dynamicParams` | Lacuna | A API devolve 404 para livro inexistente. Na web, um ID numérico ausente mostra a mensagem correta após a consulta, mas a página responde 200. URLs malformadas recebem 404 real. |
| Server Component importando algo só de client | Parcial | A build validou a separação de módulos. O ponto de entrada cliente importa várias áreas da loja e o peso de carregamento merece medição. |
| Server Actions | Fora do fluxo atual | Os fluxos usam rotas HTTP e o proxy da web. Server Actions não participam dessas gravações. |
| Variáveis `NEXT_PUBLIC_*` | Atende | API_BASE_URL é lida no servidor. A revisão não encontrou chave privada nesse caminho do cliente. |
| Middleware | Fora do fluxo atual | A proteção do painel ocorre na sessão do servidor e a API verifica a autorização. A web não tem middleware próprio de redirecionamento. |
| Redirect de `/livro/slug-antigo` | Atende | Endereços usam ID do livro, que permanece estável quando o título muda. |
| `next/image` com domínio não liberado | Fora do fluxo atual | As capas usam img. A allowlist do next/image não se aplica a esse componente. |
| Open Graph / metadata | Lacuna | Existe metadata geral da loja. O detalhe não gera Open Graph a partir do livro. |
| JSON-LD (schema.org/Book) | Lacuna | O detalhe do livro não apresenta JSON-LD do tipo Book. |
| Streaming/Suspense | Parcial | O proxy tem timeout e a UI apresenta estados de carregamento. Uma visita direta a um livro novo ainda espera a carga paginada do catálogo inteiro. |
| Páginas de busca indexadas | Fora do fluxo atual | A demonstração usa noindex global. Se a loja for indexada no futuro, precisará de regras específicas também para as buscas. |
| `useSearchParams` sem Suspense | Atende | A página envolve o componente cliente em Suspense. A build de produção passou. |
| Cookies/sessão | Atende | O painel lê a sessão no servidor e o proxy lida com cookies. Essas rotas são dinâmicas. |

[Rota da loja](<../../../apps/web/src/app/(loja)/[[...route]]/page.tsx>) · [Loja e detalhe](<../../../apps/web/src/components/storefront.tsx>) · [Proxy da API](<../../../apps/web/src/app/api/backend/[...path]/route.ts>) · [Configuração global](<../../../apps/web/src/app/layout.tsx>) · [Sessão do painel](<../../../apps/web/src/lib/staff-session.ts>)

## Carrinho, checkout e pagamento

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Carrinho entre dispositivos | Lacuna | Web e Expo guardam o carrinho no dispositivo. Os itens não acompanham a conta em outro aparelho. |
| Carrinho anônimo + login | Atende | O carrinho existe antes do login e mantém itens no mesmo dispositivo. A web deduplica e remove livros já licenciados. |
| Item que ficou sem estoque | Parcial | A API rejeita títulos indisponíveis e o Expo avisa. A web pode retirar da exibição um livro ausente do catálogo sem explicar o motivo de forma específica. |
| Duplo clique em "Finalizar" | Parcial | A interface trava a confirmação repetida e aprovar o mesmo pedido é idempotente. Criar o pedido ainda pode gerar pendências duplicadas em abas ou retries concorrentes. |
| Voltar do gateway de pagamento | Fora do fluxo atual | O pagamento é simulado no site ou app. Após perda da resposta, o caso equivalente é recuperar o pedido já criado. O Expo tenta reaproveitar um pendente. |
| Webhook do pagamento chegando antes | Fora do fluxo atual | A confirmação simulada chama a API diretamente. Não existe integração com webhook. |
| PIX | Fora do fluxo atual | Pix é uma opção simulada. Geração de QR, expiração e consulta bancária estão fora do fluxo. |
| PIX copia e cola | Fora do fluxo atual | A simulação não fornece código Pix para copiar. |
| Boleto | Fora do fluxo atual | Boleto não faz parte dos métodos simulados. |
| Cupom | Fora do fluxo atual | O carrinho atual funciona com preços do catálogo. Código promocional não faz parte do fluxo. |
| Desconto percentual em cima de frete | Fora do fluxo atual | O livro é digital e não tem cobrança de envio. |
| Arredondamento | Atende | A API calcula valores em centavos e guarda o preço no pedido. O parcelamento reparte o total sem alterar a soma. |
| Parcelamento | Atende | A simulação aceita até três parcelas sem juros. Não usa dados de cartão nem calcula tarifa de gateway. |
| CPF/CNPJ | Fora do fluxo atual | A compra simulada não coleta documento fiscal. |
| CEP | Fora do fluxo atual | O checkout não precisa de CEP. |
| Frete | Fora do fluxo atual | Os livros entram na biblioteca digital da conta. |
| Endereço com número "S/N" | Fora do fluxo atual | A compra digital não coleta endereço. |
| Presente | Fora do fluxo atual | Presente para outro cliente não faz parte do checkout. Cortesia é uma concessão administrativa. |

[Compra e licenças na API](<../../../apps/backend/app/services/commerce_service.ts>) · [Carrinho e checkout web](<../../../apps/web/src/components/commerce.tsx>) · [Estado da loja](<../../../apps/web/src/components/store-provider.tsx>) · [Checkout Expo](<../../../apps/mobile/src/app/carrinho.tsx>) · [Reuso de pedido pendente no Expo](<../../../apps/mobile/src/lib/commerce.ts>)

## Autenticação e conta

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Login social (Google/Apple) | Fora do fluxo atual | O login da Orelha é por e-mail e senha. Google e Apple não fazem parte da autenticação atual. |
| E-mail com maiúsculas/espaços | Atende | A API apara espaços, converte e-mails para minúsculas e evita duplicatas após a normalização. |
| Reset de senha | Lacuna | Existe troca de senha para quem já tem acesso à conta. Não há recuperação por e-mail quando a senha foi esquecida. |
| Sessão expirada no meio do checkout | Parcial | O carrinho local continua disponível depois da expiração. A escolha de pagamento não é restaurada automaticamente. |
| Refresh token | Lacuna | O token expira após sete dias. A aplicação pede novo login e não tem fluxo automático de refresh. |
| Cookie `SameSite`/`Secure` | A validar | O proxy web configura HttpOnly, SameSite=Lax e Secure em HTTPS. Confirme a emissão dos cookies no domínio HTTPS de entrega. |
| Excluir conta | Lacuna | Admin pode inativar a conta. Autoexclusão, anonimização e descarte em backups não aparecem como fluxos da aplicação. |
| Logout | Parcial | Logout revoga o token em uso. Uma sessão no app continua ativa após logout na web. Troca de e-mail, senha e inativação revogam todos os tokens. |

[Validação de usuário](<../../../apps/backend/app/validators/user.ts>) · [Modelo de usuário](<../../../apps/backend/app/models/user.ts>) · [Serviço de usuários](<../../../apps/backend/app/services/user_service.ts>) · [Logout](<../../../apps/backend/app/controllers/access_tokens_controller.ts>) · [Sessão do Expo](<../../../apps/mobile/src/lib/session.tsx>)

## Busca e filtros

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Busca sem tolerância a acento | Parcial | A busca de livros normaliza acentos comuns. Seletores e buscas com pontuação adotam regras diferentes. |
| Busca por trecho do ISBN | Lacuna | ISBN não participa da busca pública. A pesquisa administrativa usa o valor como texto, sem uma normalização comum. |
| Debounce ausente | Atende | Sugestões e buscas digitadas têm debounce ou cancelamento de requisições anteriores nas telas verificadas. |
| Paginação por offset | Parcial | O offset tem ordenação estável e o app deduplica por ID. Alterações no catálogo entre páginas ainda podem pular ou repetir registros. |
| Filtro de preço | Atende | Web e Expo aceitam vírgula ou ponto no filtro de preço. A API aplica os limites ao preço vigente. |
| Ordenação instável | Atende | A ordenação do catálogo usa um ID como desempate. |
| Contagem de resultados | Parcial | A paginação fornece totais à interface. A contagem pode mudar com novas publicações ou exclusões durante a navegação. |
| URL de filtros | Atende | Filtros e termos da web ficam nos parâmetros da URL. O app mantém os filtros no estado da tela. |
| Busca vazia | Parcial | Resultados sem termo são paginados. A abertura da loja e o detalhe direto ainda podem buscar todas as páginas antecipadamente. |

[Busca na API](<../../../apps/backend/app/controllers/catalog_controller.ts>) · [Normalização de texto](<../../../apps/backend/app/services/catalog_text.ts>) · [Sugestões web](<../../../apps/web/src/components/site-header.tsx>) · [Resultados web](<../../../apps/web/src/components/catalog-results.tsx>) · [Busca no Expo](<../../../apps/mobile/src/app/index.tsx>)

## Expo / React Native

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Deep links / universal links | Parcial | Existe o esquema orelha. Links HTTPS universais e App Links não estão configurados. |
| Deep link com app fechado (cold start) | A validar | A resolução de rotas em inicialização a frio e com o app aberto precisa de teste nativo. |
| Teclado cobrindo o campo | Fora do fluxo atual | O pagamento simulado não pede cartão nem CEP, campos considerados no checklist. Cobertura de teclado em outros formulários depende do aparelho. |
| Notch/Dynamic Island/barra de gestos | A validar | Telas principais usam SafeAreaView. O recorte da tela e a barra de gestos precisam de teste físico. |
| Fonte do sistema ampliada | A validar | A fonte ampliada do sistema ainda precisa ser testada em textos, botões e detalhes de livro. |
| Modo escuro | A validar | O app usa a paleta escura do projeto. O contraste e a legibilidade precisam de conferência em aparelho. |
| OTA update (EAS Update) | Fora do fluxo atual | O projeto tem perfil EAS para APK interno. Distribuição OTA não foi configurada. |
| Versão antiga do app | Parcial | O app usa /api/v1. Não há matriz de compatibilidade nem aviso de atualização obrigatória. |
| Push notification | Fora do fluxo atual | O app não implementa notificações push. |
| Imagens grandes | Parcial | Capas usam cache no Expo e mantêm proporção. A API não gera miniaturas dedicadas e falta medir em Android de entrada. |
| FlatList | Atende | As listas examinadas usam chaves estáveis por ID e o catálogo deduplica registros por página. |
| Scroll infinito | Atende | O catálogo carrega mais itens por botão. Isso evita disparos automáticos repetidos de rolagem infinita. |
| Rede instável | Parcial | Há estados de erro e cancelamento nas chamadas que recebem um sinal. Falta timeout padrão no cliente nativo e cobertura de rede instável em aparelho. |
| Modo avião/offline | Parcial | O carrinho conserva IDs no aparelho. Preços, disponibilidade e checkout exigem rede. Cache completo de e-books é opcional e não está implementado no app. |
| Pagamento via WebView | Fora do fluxo atual | A WebView pertence ao leitor. O fluxo de pagamento simulado é nativo. |
| `expo-secure-store` | Atende | SecureStore guarda token e origem da API. O carrinho usa armazenamento separado. |
| Backup do Android | A validar | Confira no manifesto Android gerado e em restauração real como o armazenamento seguro é excluído do backup. |
| Android back button | A validar | A navegação usa o comportamento padrão do Expo Router. O botão de voltar nas transições de compra e leitura precisa de teste em Android. |
| Permissão de câmera | Fora do fluxo atual | O app não usa câmera para buscar livros. |
| Código de barras | Fora do fluxo atual | Não há scanner nem interpretação de suplemento EAN. A busca pública também não consulta ISBN. |
| Sentry/analytics | Fora do fluxo atual | Sentry ou analytics nativos não foram encontrados na configuração do app. |
| Build iOS reprovado | A validar | Publicação e aprovação em iOS não foram testadas. O perfil EAS disponível gera APK interno. |

[Configuração do Expo](<../../../apps/mobile/app.json>) · [Perfis de build](<../../../apps/mobile/eas.json>) · [Cliente HTTP](<../../../apps/mobile/src/lib/api.ts>) · [Sessão](<../../../apps/mobile/src/lib/session.tsx>) · [Carrinho local](<../../../apps/mobile/src/lib/cart.tsx>)

## E-books e conteúdo digital

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| DRM/licença | Atende | A licença pertence à conta e é validada para liberar o arquivo. O requisito do projeto adota URL assinada e dispensa DRM. |
| Download interrompido | Parcial | O download web só é entregue após baixar o blob. Não há retomada explícita após interrupção nem cache persistente do arquivo no Expo. |
| Reembolso | Atende | Reembolso revoga as licenças e invalida novas requisições ao arquivo, inclusive com link ainda vigente. Cópias já baixadas continuam no aparelho. |
| Amostra grátis | Fora do fluxo atual | Não existe endpoint de amostra pública. O arquivo integral exige licença. |
| Link assinado | Parcial | Links duram cinco minutos. Uma requisição em curso permanece aberta, mas um novo Range de PDF depois da expiração pode exigir reabrir o leitor. |

[Verificação de acesso e entrega](<../../../apps/backend/app/controllers/library_controller.ts>) · [Assinatura do link](<../../../apps/backend/app/services/library_service.ts>) · [Reembolso](<../../../apps/backend/app/services/commerce_service.ts>) · [Biblioteca web](<../../../apps/web/src/components/library.tsx>) · [Testes de comércio](<../../../apps/backend/tests/functional/commerce.spec.ts>)

## Dados, performance e infra

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| N+1 | Parcial | A API pré-carrega autores e categorias em lote. Separadamente, o bootstrap da loja pode acumular todas as páginas, aumentando as requisições. |
| Contador de estoque | Fora do fluxo atual | Não há contador de estoque físico. Compras e concessões de licença usam transação e restrições do banco. |
| Importação em lote | Fora do fluxo atual | Não há importação de catálogo por CSV ou ONIX. O CSV disponível exporta relatórios. |
| Preço importado com vírgula/ponto | Fora do fluxo atual | Importação está fora do fluxo. Preços digitados são validados e cálculos de compra usam centavos. |
| Cache de CDN | A validar | O proxy explicita no-store. A política de cache de mídia e CDN precisa ser validada no ambiente publicado. |
| Picos | A validar | A auditoria não mediu volume de tráfego, concorrência máxima nem tamanho apropriado do pool PostgreSQL. |
| Rate limit de APIs terceiras | Fora do fluxo atual | O checkout não depende de APIs de preço de frete, CEP ou gateway. |
| Logs | A validar | O logger tem regras de redação e testes de erros sanitizados. Logs do provedor e dos proxies de produção ainda não foram examinados. |
| Timeout do serverless (Vercel) | Parcial | O CSV é produzido em memória e o proxy tem timeout de 30 segundos nas chamadas comuns. Períodos extensos e limites do provedor precisam de medição. |
| Fuso e horário de verão | Atende | Relatórios usam fuso de Brasília. Promoções agendadas, cupons e outros jobs com horário crítico não fazem parte do fluxo. |

[Catálogo e paginação](<../../../apps/backend/app/controllers/catalog_controller.ts>) · [Serviço de livros](<../../../apps/backend/app/services/book_service.ts>) · [Logger](<../../../apps/backend/config/logger.ts>) · [Testes de sanitização](<../../../apps/backend/tests/unit/logged_error.spec.ts>) · [Serviço de relatórios](<../../../apps/backend/app/services/report_service.ts>)

## Acessibilidade, SEO e UX

| Item do checklist | Situação | O que a Orelha faz hoje |
| --- | --- | --- |
| Leitor de tela | A validar | As capas decorativas são ignoradas e o título do livro identifica o link. A navegação e os anúncios de mudanças precisam de teste com VoiceOver e TalkBack. |
| Contraste | A validar | A paleta é consistente, sem selo de desconto no trecho analisado. O contraste de preços e estados precisa de medição. |
| Foco do teclado | Atende | O carrinho abre como página e não tem modal que capture o foco nessa transição. |
| Zoom do iOS | A validar | Busca e campos comuns usam 16 px. Há seletores menores que precisam de teste no Safari do iOS. |
| Texto com hifenização/quebra | Parcial | Títulos usam balanceamento de linhas. Uma palavra excepcionalmente longa pode transbordar sem regra dedicada de quebra. |
| Avaliações | Parcial | A média aritmética considera avaliações visíveis. Avaliar exige licença ativa, inclusive cortesia. Não há sinalização de spoiler. |
| Lista de desejos | Fora do fluxo atual | Existe livro favorito no perfil. Lista de desejos separada do carrinho não faz parte do produto atual. |
| E-mails transacionais | Fora do fluxo atual | O fluxo simulado não envia e-mails transacionais de compra. |
| Ambiente de staging | A validar | O noindex está no layout global. Confirme no staging publicado que as páginas entregam a mesma diretiva. O projeto não envia e-mail transacional. |
| Termos/LGPD | A validar | Não há banner de cookies bloqueando a compra no fluxo examinado. O checklist de conformidade e documentos legais depende da decisão de publicação. |

[Cartão de livro](<../../../apps/web/src/components/book-card.tsx>) · [Estilos dos títulos](<../../../apps/web/src/app/restored-storefront.css>) · [Estilos globais](<../../../apps/web/src/app/globals.css>) · [Regras de avaliação](<../../../apps/backend/app/services/review_service.ts>) · [Configuração de indexação](<../../../apps/web/src/app/layout.tsx>)
