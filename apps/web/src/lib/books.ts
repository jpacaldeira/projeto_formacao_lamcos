export type BookCategory = { id: number; name: string }

export type Book = {
  id: number
  coverUrl?: string | null
  hasEbook?: boolean
  accessSuspended?: boolean
  averageRating?: number | null
  authorId?: number
  authors?: { id: number; name: string }[]
  language?: string
  publisher?: string
  title: string
  author: string
  category: string
  categories?: BookCategory[]
  createdAt?: string
  price: number
  format: 'EPUB' | 'PDF'
  pages: number
  year: number
  color: string
  ink: string
  art: string
  synopsis: string
}
export const books: Book[] = [
  {
    id: 1,
    title: 'O jardim das horas',
    author: 'Marina Costa',
    category: 'Romance',
    price: 3490,
    format: 'EPUB',
    pages: 248,
    year: 2024,
    color: '#f5e9c9',
    ink: '#343a36',
    art: 'arch',
    synopsis:
      'Ao voltar à casa da avó, Clara encontra um jardim que parece guardar o tempo de outra forma. Entre cartas esquecidas e pequenas descobertas, ela aprende a reconhecer as histórias que ainda pode cultivar.',
  },
  {
    id: 2,
    title: 'Depois da última estação',
    author: 'André Lima',
    category: 'Romance',
    price: 4290,
    format: 'PDF',
    pages: 304,
    year: 2023,
    color: '#a7becb',
    ink: '#22394a',
    art: 'lines',
    synopsis:
      'Um encontro no último trem da noite muda o caminho de duas pessoas. Uma história sobre despedidas, escolhas e as possibilidades de um novo começo.',
  },
  {
    id: 3,
    title: 'A cidade que dormia',
    author: 'Lia Martins',
    category: 'Fantasia',
    price: 3890,
    format: 'EPUB',
    pages: 286,
    year: 2025,
    color: '#353b58',
    ink: '#f0dfb0',
    art: 'moon',
    synopsis:
      'Todas as noites, uma cidade inteira adormece ao mesmo tempo. Quando uma jovem permanece acordada, descobre passagens que ninguém se lembra de ter construído.',
  },
  {
    id: 4,
    title: 'Cartas para o amanhã',
    author: 'Clara Nunes',
    category: 'Romance',
    price: 2990,
    format: 'PDF',
    pages: 192,
    year: 2024,
    color: '#dbb7ad',
    ink: '#4a3436',
    art: 'arch',
    synopsis:
      'Uma coleção de cartas atravessa gerações e aproxima duas famílias. Cada envelope revela uma lembrança e uma pergunta que o tempo deixou em aberto.',
  },
  {
    id: 5,
    title: 'O atlas das pequenas coisas',
    author: 'Rafael Dias',
    category: 'Contos',
    price: 2490,
    format: 'EPUB',
    pages: 176,
    year: 2025,
    color: '#b8c5ae',
    ink: '#2f433b',
    art: 'circles',
    synopsis:
      'Um mapa feito de encontros, objetos e lugares que quase passam despercebidos. Contos breves sobre a beleza de prestar atenção.',
  },
  {
    id: 6,
    title: 'Quando a noite chega',
    author: 'André Lima',
    category: 'Mistério',
    price: 4590,
    format: 'PDF',
    pages: 320,
    year: 2024,
    color: '#caa36e',
    ink: '#392d27',
    art: 'lines',
    synopsis:
      'Uma pequena cidade, uma casa vazia e uma luz que se acende sempre à mesma hora. Um suspense sobre o que escolhemos esquecer.',
  },
  {
    id: 7,
    title: 'O silêncio das marés',
    author: 'Marina Costa',
    category: 'Romance',
    price: 3690,
    format: 'EPUB',
    pages: 264,
    year: 2025,
    color: '#4d6471',
    ink: '#f2e3c4',
    art: 'circles',
    synopsis:
      'De volta à vila onde cresceu, uma fotógrafa tenta registrar uma paisagem em transformação. O mar devolve memórias que ela julgava perdidas.',
  },
  {
    id: 8,
    title: 'A biblioteca dos ventos',
    author: 'Lia Martins',
    category: 'Fantasia',
    price: 3990,
    format: 'EPUB',
    pages: 296,
    year: 2024,
    color: '#5a6454',
    ink: '#f4e6bd',
    art: 'arch',
    synopsis:
      'Há uma biblioteca que só abre quando o vento muda de direção. Seus livros contam histórias ainda não vividas, e uma delas leva o nome de sua nova guardiã.',
  },
  {
    id: 9,
    title: 'Entre o sol e a janela',
    author: 'Clara Nunes',
    category: 'Contos',
    price: 2790,
    format: 'EPUB',
    pages: 160,
    year: 2023,
    color: '#d1b9ad',
    ink: '#4e3b37',
    art: 'arch',
    synopsis:
      'Vizinhos, viajantes e desconhecidos se encontram em histórias sobre a vida cotidiana. Pequenos gestos abrem espaço para grandes mudanças.',
  },
  {
    id: 10,
    title: 'Um lugar no horizonte',
    author: 'Rafael Dias',
    category: 'Literatura',
    price: 3290,
    format: 'EPUB',
    pages: 224,
    year: 2025,
    color: '#899faa',
    ink: '#243e4e',
    art: 'waves',
    synopsis:
      'Um caderno de viagem passa de mão em mão. Em cada cidade, alguém acrescenta um novo destino e uma razão para continuar.',
  },
  {
    id: 11,
    title: 'As formas do tempo',
    author: 'Marina Costa',
    category: 'Contos',
    price: 2590,
    format: 'PDF',
    pages: 184,
    year: 2024,
    color: '#e4d0a3',
    ink: '#554a36',
    art: 'atlas',
    synopsis:
      'O tempo de esperar, de partir e de recomeçar. Narrativas curtas revelam os ritmos particulares de quem compartilha uma mesma rua.',
  },
  {
    id: 12,
    title: 'A última luz da casa',
    author: 'Lia Martins',
    category: 'Suspense',
    price: 4190,
    format: 'EPUB',
    pages: 272,
    year: 2025,
    color: '#5b4c66',
    ink: '#f4e5d1',
    art: 'moon',
    synopsis:
      'Uma restauradora encontra mensagens escondidas nas paredes de uma casa antiga. A cada camada de tinta, uma versão diferente do passado aparece.',
  },
]
export const bookById = (id: number) => books.find((book) => book.id === id)
export const categories = [...new Set(books.map((book) => book.category))]
export const chapters = ['O portão aberto', 'Cartas na varanda', 'As sementes de amanhã']
export const samplePages = [
  'Clara encontrou o portão aberto naquela manhã. A chuva tinha passado durante a noite e deixado pequenas gotas nas folhas do jardim. Havia meses que não voltava àquela casa, mas o caminho de pedras ainda parecia conhecer seus passos.\nNa varanda, uma cadeira estava voltada para a luz. Ao lado dela, um caderno de capa verde esperava sobre a mesa. Clara passou os dedos pela madeira antes de se sentar. O silêncio não era vazio: tinha pássaros, o rumor das árvores e uma torneira que pingava ao longe.',
  'O caderno começava sem data. Na primeira página, alguém havia desenhado um mapa do quintal. Não era um desenho exato; as árvores apareciam maiores do que a casa, e o pequeno canteiro junto ao muro ocupava quase metade do papel.\nClara reconheceu a letra da avó no canto inferior. Cada lugar guardava um nome, uma estação e uma lembrança. Onde ela recordava apenas terra, o mapa indicava flores. Onde pensava haver um muro, havia uma passagem.',
  'Ela levou o caderno para fora. A terra úmida cedeu sob seus sapatos e o perfume do alecrim veio com o vento. O jardim estava diferente, mas não abandonado. Alguém cortara os galhos secos e deixara ferramentas junto ao limoeiro.\nDebaixo de um vaso vazio, Clara encontrou um envelope. Não tinha selo nem endereço. Apenas seu nome, escrito devagar, como se cada letra precisasse encontrar o lugar certo.',
  'Antes de abrir a carta, ficou algum tempo olhando o quintal. Na infância, aquele espaço parecera enorme. Agora conseguia atravessá-lo em poucos passos, mas ainda havia cantos que não sabia explicar.\nSentou-se no degrau da varanda. O papel tinha uma dobra antiga e cheirava levemente a madeira. Dentro do envelope, além da carta, havia três sementes. Clara colocou tudo sobre o caderno e começou a ler.',
  'A carta falava de coisas pequenas: uma visita, uma receita, o primeiro dia de sol depois de uma semana de chuva. Não havia grandes conselhos, apenas uma atenção demorada ao que acontecia perto.\nClara percebeu que era assim que a avó contava as histórias. Deixava uma porta aberta no meio da conversa, para que a outra pessoa pudesse entrar com suas próprias lembranças.',
  'Naquela tarde, ela procurou a vizinha. A casa do outro lado da rua tinha janelas azuis e uma trepadeira sobre a entrada. Antes que Clara batesse, a porta se abriu.\nAs duas conversaram à mesa da cozinha. Havia café e um prato de pão ainda morno. A vizinha contou que cuidara do jardim durante os últimos meses. Disse isso sem solenidade, como quem comenta uma mudança no tempo.',
  'Quando voltou, Clara deixou a carta sobre a mesa. Pegou as ferramentas e escolheu um lugar perto do muro, onde a luz chegava primeiro. A terra estava macia.\nNão sabia o nome das sementes. Pensou em pesquisar, em perguntar a alguém, mas decidiu esperar. Talvez a primeira descoberta pudesse ser justamente essa: acompanhar alguma coisa sem conhecer de antemão a sua forma.',
  'Os dias seguintes ganharam uma rotina simples. Clara abria as janelas, preparava o café e saía para olhar o canteiro. No começo, nada mudava. Mesmo assim, regava a terra e retirava as folhas que o vento trazia.\nÀ noite, escrevia algumas linhas no caderno. Não tentava imitar a letra da avó. Registrava apenas o que tinha visto, com as palavras que conseguia encontrar.',
  'O primeiro broto apareceu numa terça-feira. Era tão pequeno que Clara quase não o viu. Ajoelhou-se junto ao canteiro e afastou uma folha com cuidado.\nA planta não parecia com nada que imaginara. Tinha uma haste clara e duas folhas redondas. Clara sorriu antes de perceber que estava sorrindo. Depois foi buscar o caderno para acrescentar um ponto novo ao mapa.',
  'Com o tempo, os caminhos do jardim ficaram mais nítidos. Não porque ela os tivesse arrumado completamente, mas porque aprendera a olhar. Cada canto tinha um ritmo: a sombra da manhã, a visita das abelhas, a terra que secava primeiro.\nUma tarde, encontrou outra carta entre as páginas do caderno. Dessa vez não havia sementes. O envelope estava vazio, pronto para receber alguma coisa.',
  'Clara demorou a começar. Escreveu uma frase, riscou, olhou pela janela. Queria contar tudo, e por isso não sabia o que dizer. Então descreveu o broto, a casa de janelas azuis e o cheiro do café.\nÀ medida que escrevia, a carta encontrou seu próprio caminho. Já não parecia uma resposta. Era uma conversa que podia continuar.',
  'Na última página do caderno, ela desenhou o jardim outra vez. Conservou as árvores grandes e o canteiro perto do muro. Acrescentou a cadeira na varanda, a casa da vizinha e um pequeno espaço em branco.\nNão lhe deu um nome. Fechou o caderno, guardou a carta e saiu para regar as plantas. Havia tempo. O portão continuava aberto.',
]
