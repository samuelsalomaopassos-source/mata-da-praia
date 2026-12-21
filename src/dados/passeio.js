// Textos do passeio de drone: as paradas, as setinhas, as fichas das áreas e o fim.
// Fontes: a narração da Arianna no vídeo de apresentação (docs/04), as etiquetas do filme novo e o catálogo
// da K2 (docs/01), os textos do roteiro (docs/03) e os pinos do VT de drone no caminho até a praia.
// Tudo passa pela aprovação da Arianna antes de publicar. O que ela ainda precisa confirmar está em
// A_CONFIRMAR; o texto com dado pendente leva "confirmar", para virar data-a-confirmar (o ?revisao destaca).
//
// Regras: sem preço, parcela, juros ou "valorização garantida"; flats só como possibilidade, sem retorno;
// sem dizer onde ficam o deck, a trilha, a ciclovia ou o espaço zen, nem o que funciona no prédio ao lado
// da portaria. Frases curtas, em pares, sem ponto de exclamação.
// Entre número e unidade vai espaço fixo ( , o &nbsp; do HTML), para a linha não quebrar no meio.
// As legendas vão sem o aviso: o site junta " · " + AVISOS.render nos renders e AVISOS.filmagem no drone.
// renders[].nome é o arquivo de public/img/renders sem o sufixo (portaria → portaria-4x5-800.webp);
// previa é o número da Prévia da K2 (ferramentas/imagens.mjs). O primeiro render abre a galeria.

export const PARADAS = [
  {
    id: 'chegada',
    numero: '00',
    menu: 'Chegada',
    // O slogan abre o site em letra grande sobre a vista de cima; depois as nuvens até a portaria filmada.
    titulo: 'O paraíso é acessível',
    fala: 'Este é o Mata da Praia, entre a Mata Atlântica e o mar. Um condomínio do Grupo Guaratiba, que já entregou outros três.',
    setas: [],
    areas: [],
    // A Prévia 1 é o chão do voo; a 2 mostra onde fica Guaratiba na costa.
    renders: [
      {
        previa: 1,
        nome: 'satelite-loteamento',
        alt: 'O condomínio visto de cima: lotes marcados na grama, a avenida asfaltada com ipês rosa e brancos saindo da rotatória da portaria, um canal sinuoso, dois lagos e uma faixa de mata no meio, cercados de mata e pasto',
        legenda: 'O condomínio visto de cima',
      },
      {
        previa: 2,
        nome: 'satelite-costa',
        alt: 'Vista de satélite do litoral, com o mar azul de um lado, a faixa de areia e um marcador vermelho sobre Guaratiba, entre mata, pastos e algumas nuvens',
        legenda: 'Guaratiba, na Costa das Baleias',
      },
    ],
    // A portaria de verdade (VT, 3:47 a 3:56), onde as nuvens se abrem.
    filmagem: {
      alt: 'Filmagem de drone da portaria: a rotatória, a guarita com pergolado, o prédio ao lado e a placa de vendas, com a estrada e o mar ao fundo',
    },
  },
  {
    id: 'portaria',
    numero: '01',
    menu: 'Portaria',
    titulo: 'A portaria está pronta.',
    fala: 'Segurança e monitoramento 24 horas. É daqui que sai a avenida principal.',
    setas: [
      { area: 'portaria', rotulo: 'Portaria', detalhe: 'Segurança e monitoramento 24 h' },
    ],
    areas: ['portaria'],
  },
  {
    id: 'avenida',
    numero: '02',
    menu: 'Avenida',
    titulo: 'A avenida dos ipês.',
    // A ciclovia é do condomínio, não "da avenida": não sabemos onde ela fica.
    fala: 'Avenida asfaltada, ladeada por ipês rosa e brancos, e ciclovia. Nenhum outro condomínio da Praia de Guaratiba tem.',
    confirmar: '"nenhum outro condomínio" (o "único condomínio" da narração) e se o asfalto, os ipês e a ciclovia já existem',
    setas: [
      { area: 'avenida', rotulo: 'Avenida principal', detalhe: 'Asfaltada, com ipês rosa e brancos' },
    ],
    areas: ['avenida'],
  },
  {
    id: 'lotes',
    numero: '03',
    menu: 'Lotes',
    titulo: 'Mais de 1.300 lotes.',
    fala: 'De 600 m², com 20 por 30 metros. Espaço para a casa da família ou para flats que gerem renda.',
    confirmar: 'se o regulamento permite flats',
    setas: [
      { area: 'lotes', rotulo: 'Lotes de 600 m²', detalhe: '20 x 30 metros' },
    ],
    areas: ['lotes'],
  },
  {
    id: 'lagos',
    numero: '04',
    menu: 'Lagos',
    // O título não conta os lagos: a tela nunca mostra os três de uma vez. O "três" fica na ficha (a Arianna
    // confirmou em 16/12, e o mapa dá a área de cada um).
    titulo: 'Lagos no meio do verde.',
    fala: 'Para remar no fim da tarde. E para reunir a família à beira d’água.',
    // As partes são as do mapa: o canal sinuoso, o lago do fundo (o mais longe da portaria) e o lago
    // comprido da borda. Os rótulos não dizem "de cima" nem "de baixo", porque a câmera gira no voo.
    // Nada de deck, gazebo, ponte ou "aqui se rema": ainda não sabemos em qual lago fica cada um.
    setas: [
      { area: 'lagos', parte: 'canal', rotulo: 'Canal', detalhe: 'Sinuoso, entre faixas de mata' },
      { area: 'lagos', parte: 'alto', rotulo: 'Lago', detalhe: 'No fundo, cercado de mata' },
      { area: 'lagos', parte: 'baixo', rotulo: 'Lago', detalhe: 'Comprido, na beira da mata' },
    ],
    areas: ['lagos'],
  },
  {
    id: 'mata',
    numero: '05',
    menu: 'Mata',
    titulo: '300 mil m² de mata nativa.',
    fala: 'Tem trilha ecológica. E vizinhos como o tucano e o bicho-preguiça.',
    setas: [
      { area: 'mata', rotulo: 'Mata nativa', detalhe: 'Mais de 300 mil m²' },
    ],
    areas: ['mata'],
  },
  {
    id: 'perto',
    numero: '06',
    menu: 'Tudo perto',
    // Sai pela portaria e segue o drone de verdade (VT, 3:57 a 7:07); cada marca entra quando o lugar aparece.
    titulo: 'O mar fica a 900 metros.',
    fala: 'Mar morno o ano todo, numa praia tranquila e segura. No caminho, o Shopping Guaratiba, a La Vera e o GTC.',
    setas: [],
    areas: [],
    // Na ordem em que aparecem no VT. A setinha do shopping leva ao site dele (pedido do Samuel em 21/12).
    marcas: [
      { id: 'shopping', rotulo: 'Shopping Guaratiba', detalhe: 'Lojas, serviços e restaurantes', link: 'https://shoppingguaratiba.com/', textoLink: 'Ver o site' },
      { id: 'la-vera', rotulo: 'La Vera', detalhe: 'Pizzaria com forno a lenha' },
      { id: 'gtc', rotulo: 'GTC', detalhe: 'Quadras de saibro' },
      // A setinha da praia, no fim, abre a ficha da praia.
      { id: 'praia', rotulo: 'Praia de Guaratiba', detalhe: 'Costa das Baleias, sul da Bahia', area: 'praia' },
    ],
    filmagem: {
      alt: 'Filmagem de drone do caminho da portaria até a praia: a estrada asfaltada, o Shopping Guaratiba, a La Vera, as quadras de saibro do GTC e a orla',
    },
  },
];

// A ficha que abre ao tocar numa área (como a dos lugares do lazer no Boca do Mar).
export const AREAS_INFO = {
  portaria: {
    kicker: '01 · Portaria',
    titulo: 'Segurança 24 horas.',
    texto: 'A portaria já está pronta, com segurança e monitoramento 24 horas. Quem chega passa pela rotatória e pela guarita, sob o pergolado.',
    fatos: ['Portaria pronta', 'Segurança e monitoramento 24 h', 'Rotatória e guarita'],
    // Na P5, segurar o dedo mostra a portaria filmada (CONTROLES.segurar).
    renders: [
      {
        previa: 5,
        nome: 'portaria-rotatoria',
        alt: 'Portaria vista do alto: guarita com pergolado sobre as duas pistas, canteiro florido na frente, um carro branco entrando e a avenida seguindo reta, com ipês rosa e brancos de um lado',
        legenda: 'A portaria e a rotatória',
      },
      {
        nome: 'portaria-noite',
        alt: 'Portaria vista do alto ao anoitecer, com a guarita e o pergolado acesos, a rotatória com canteiro, a avenida iluminada seguindo entre a mata e o mar ao fundo',
        legenda: 'A portaria ao anoitecer',
      },
      {
        nome: 'portaria-noite-perto',
        alt: 'Guarita e pergolado da portaria acesos ao anoitecer, vistos de perto e do alto, com as pistas de asfalto, os canteiros da rotatória e postes de luz',
        legenda: 'A guarita à noite',
      },
      {
        previa: 6,
        nome: 'portaria',
        alt: 'Carro prata com um casal passando sob o pergolado de madeira da portaria, ao lado da guarita envidraçada com uma câmera de segurança, e a avenida com ipês floridos ao fundo',
        legenda: 'Chegando pela portaria',
      },
      {
        previa: 17,
        nome: 'portaria-apoio',
        alt: 'Portaria vista do alto, com a guarita, o canteiro da rotatória e, ao lado, um prédio cinza envidraçado com estacionamento, palmeiras e jardim',
        legenda: 'A portaria e o prédio ao lado',
      },
    ],
    acao: 'Ver a portaria',
  },
  avenida: {
    kicker: '02 · Avenida',
    titulo: 'Asfalto, ipês e ciclovia.',
    texto: 'São 2 km de avenida asfaltada, ladeada por ipês rosa e brancos. O condomínio também tem ciclovia, para quem prefere a bicicleta.',
    fatos: ['2 km de asfalto', 'Ipês rosa e brancos', 'Ciclovia'],
    confirmar: '2 km de avenida (etiqueta do filme novo) e se o asfalto, os ipês e a ciclovia já existem',
    renders: [
      {
        previa: 7,
        nome: 'avenida-dos-ipes',
        alt: 'Avenida asfaltada com faixa dupla amarela, postes de luz de um lado e, do outro, calçada larga com uma fileira de ipês rosa e brancos floridos',
        legenda: 'A avenida principal',
      },
      {
        previa: 8,
        nome: 'ciclovia',
        alt: 'Casal pedalando lado a lado num caminho de piso intertravado claro, com uma faixa vermelha no meio, entre ipês floridos e o gramado',
        legenda: 'A ciclovia',
      },
    ],
    acao: 'Ver a avenida',
  },
  lotes: {
    kicker: '03 · Lotes',
    titulo: 'Lotes de 600 m².',
    texto: 'São mais de 1.300 lotes de 600 m², com 20 por 30 metros. Dá para construir a casa da família ou flats que gerem renda. O projeto tem rede elétrica e rede pluvial.',
    fatos: ['Mais de 1.300 lotes', '600 m², 20 x 30 m', 'Rede elétrica e pluvial'],
    confirmar: 'flats no regulamento e se as redes elétrica e pluvial já existem',
    // No filme, a P11 entra com "casa da família" e a P12 com "flats que geram renda". A casa abre a ficha e o
    // casal escolhendo o lote fica por último (pedido do Samuel em 21/12).
    renders: [
      {
        nome: 'lote-casa',
        alt: 'Casa térrea de telhado de barro com empena de vidro e pergolado de madeira num lote gramado, com piscina no jardim da frente',
        legenda: 'Exemplo de casa no lote',
      },
      {
        vivo: 'tour-casa',
        nome: 'tour-casa',
        alt: 'Vídeo: a câmera passeia por fora da casa de exemplo, do jardim com piscina até a fachada com pergolado e empena de vidro',
        legenda: 'Passeio pela casa de exemplo',
      },
      {
        previa: 11,
        nome: 'casa',
        alt: 'Casa térrea branca em L vista de cima, num lote murado com piscina, deck de madeira, gramado, horta, brinquedo de criança e um carro na entrada',
        legenda: 'A casa da família',
      },
      {
        previa: 12,
        nome: 'casas-do-alto',
        alt: 'Conjunto de casas brancas em volta de uma piscina, num lote murado visto do alto, com carros na frente, entre terrenos vazios e uma rua com ipês ao fundo',
        legenda: 'Flats para gerar renda',
      },
      {
        previa: 9,
        nome: 'lotes',
        alt: 'Casal caminhando numa rua de terra vermelha, ele apontando para um terreno de grama marcado com estacas e fita, com ipês rosa e brancos ao fundo',
        legenda: 'Escolhendo o lote',
      },
    ],
    acao: 'Ver os lotes',
  },
  lagos: {
    kicker: '04 · Lagos',
    titulo: 'Fim de tarde na beira d’água.',
    texto: 'São três lagos no meio do verde. Água para remar no fim da tarde e margem para reunir a família. Um bom lugar para não fazer nada.',
    fatos: ['3 lagos', 'Para remar no fim da tarde'],
    // Cada setinha abre com a imagem que mais parece aquele lago (pedido do Samuel em 21/12): o canal sinuoso com a
    // estrada passando entre a água, o lago do fundo, fechado pela mata, com o remo, e o comprido com o deck da família.
    porParte: { canal: 'lago-estrada', alto: 'vivo-remo', baixo: 'lago-deck-familia' },
    // O remo primeiro: é o render vivo dos lagos (feito da foto aprovada pela Arianna em 20/12).
    renders: [
      {
        vivo: 'vivo-remo',
        nome: 'vivo-remo',
        alt: 'Vídeo: mulher de pé numa prancha no lago ao fim da tarde, a água ondulando de leve, com a mata de um lado e, do outro, a margem gramada com um deck de madeira e um parquinho',
        legenda: 'Remando no fim da tarde',
      },
      {
        nome: 'lago-deck-familia',
        alt: 'Família no deck à beira do lago: o filho de pé segurando um peixe na linha, o pai ajoelhado ao lado e a mãe com a filha numa manta na grama',
        legenda: 'Pescaria em família',
      },
      {
        nome: 'lago-estrada',
        alt: 'Estrada do condomínio passando entre dois lagos, com gramados ajardinados nas margens e mata ao redor',
        legenda: 'A estrada entre os lagos',
      },
      {
        previa: 13,
        nome: 'lago-stand-up',
        alt: 'Mulher remando de pé numa prancha no lago ao pôr do sol, com duas pessoas num caiaque ao fundo e um gazebo com cortinas na margem gramada',
        legenda: 'Remando no fim da tarde',
      },
      {
        previa: 14,
        nome: 'lago-deck',
        alt: 'Família de quatro sentada numa manta na grama, ao lado de um pequeno deck de madeira sobre o lago, no pôr do sol, com gazebos e árvores na margem',
        legenda: 'A família na beira d’água',
      },
    ],
    acao: 'Ver os lagos',
  },
  mata: {
    kicker: '05 · Mata',
    titulo: 'Trilha, sombra e canto de pássaro.',
    texto: 'São mais de 300 mil m² de mata nativa, com trilha ecológica. Sombra de manhã, canto de pássaro o dia inteiro. Entre os vizinhos, o tucano e o bicho-preguiça.',
    fatos: ['Mais de 300 mil m²', '2 km de trilhas', 'Tucano e bicho-preguiça'],
    // A P16 primeiro: é a que vira render vivo (docs/04).
    renders: [
      {
        vivo: 'vivo-preguica-tucano',
        nome: 'vivo-preguica-tucano',
        alt: 'Vídeo: um bicho-preguiça se mexe devagar agarrado a um tronco, com um tucano-de-bico-preto pousado no galho ao lado, na mata',
        legenda: 'Bicho-preguiça e tucano',
      },
      {
        nome: 'mata-trilha',
        alt: 'Trilha de areia clara entrando na mata de restinga, com luz de fim de tarde entre as árvores finas e o capim',
        legenda: 'A trilha',
      },
      {
        nome: 'mata-corrego',
        alt: 'Córrego de água cor de chá correndo entre margens de areia branca, no meio da mata com palmeiras',
        legenda: 'O córrego na mata',
      },
      {
        previa: 16,
        nome: 'tucano-e-preguica',
        alt: 'Preguiça agarrada a um tronco coberto de musgo e bromélias, olhando para a câmera, e um tucano pousado num galho ao fundo, na mata',
        legenda: 'Tucano e bicho-preguiça',
      },
      {
        previa: 15,
        nome: 'trilha',
        alt: 'Mulher de mochila caminhando numa trilha de terra coberta de folhas, no meio da mata fechada, com bromélias, palmeiras e raios de sol entre as árvores',
        legenda: 'Trilha ecológica',
      },
    ],
    acao: 'Ver a mata',
  },
  // A praia: abre pela setinha "Praia de Guaratiba", no fim do passeio. Texto do antigo capítulo da praia
  // (docs/03) e da narração da Arianna (docs/04); a P3 e a P4 são as imagens da praia no plano (parada 6).
  praia: {
    kicker: '07 · Praia',
    titulo: 'Mar morno, praia tranquila.',
    texto: 'A Praia de Guaratiba fica a 900 m do condomínio, na Costa das Baleias, sul da Bahia. Mar morno o ano todo, numa praia tranquila e segura. Dá para ir a pé e voltar com calma.',
    fatos: ['900 m até a praia', 'Costa das Baleias', 'Mar morno o ano todo'],
    renders: [
      {
        previa: 3,
        nome: 'praia',
        alt: 'Praia de areia clara vista do alto, com um casal de mãos dadas na beira do mar, fileiras de guarda-sóis de palha e espreguiçadeiras, e coqueiros e mata atrás',
        legenda: 'A praia',
      },
      // A P4 (costa-do-alto, o canal com os ipês) saiu em 21/12/2026: não é praia (pedido do Samuel). No lugar,
      // uma praia gerada no Higgsfield (referências: a praia do VT e a P3) e a foto do entardecer que o Samuel mandou.
      {
        nome: 'praia-mar',
        alt: 'Praia larga de areia dourada com ondas baixas, coqueiros e mata baixa ao longo da orla e duas pessoas pequenas caminhando ao longe, no fim da tarde',
        legenda: 'A orla no fim da tarde',
      },
      {
        // Foto larga (2000×840), recortada em 6:5: a ficha mostra a imagem com cover, então o formato não importa,
        // e o 4:5 cortaria o mar. Se for a Praia de Guaratiba, o aviso pode virar "Imagem real" [A CONFIRMAR].
        nome: 'praia-entardecer',
        formato: '6x5',
        alt: 'A praia ao anoitecer: areia com marcas de pneu e uma linha de algas seguindo até o horizonte, o mar com ondas baixas à direita e o céu passando do azul ao laranja sobre a vegetação baixa à esquerda',
        legenda: 'A praia ao entardecer',
      },
    ],
    acao: 'Ver a praia',
  },
};

// Quando o drone chega ao mar: o slogan volta e o passeio vira a visita. O número e o nome do menu são os da ficha
// da praia (AREAS_INFO.praia.kicker).
export const FIM = {
  numero: '07',
  menu: 'Praia',
  slogan: 'O paraíso é acessível',
  titulo: 'Conheça de perto.',
  texto: 'Você já viu o condomínio de cima. Agora venha escolher o seu lote pessoalmente.',
  botao: 'Agende sua visita',
};

export const AVISOS = { render: 'Imagem ilustrativa', filmagem: 'Imagem real' };

// Endereço de um render (public/img/renders) com o ?v= das imagens: o navegador guarda por 30 dias. Ao trocar os
// renders, subir o número aqui e no index.html. A ficha e o passeio montam o srcset por aqui, para pedirem o mesmo arquivo.
// formato: o do arquivo (renders[].formato), 4:5 quando não diz.
export const fonteRender = (nome, largura, formato = '4x5') => `${import.meta.env.BASE_URL}img/renders/${nome}-${formato}-${largura}.webp?v=1`;
// Renders vivos (public/video): largura 1080 ou 720, ou 'poster' para o primeiro quadro em WebP.
export const fonteVivo = (nome, tipo) => (tipo === 'poster' ? `${import.meta.env.BASE_URL}video/${nome}-poster.webp?v=1` : `${import.meta.env.BASE_URL}video/${nome}-${tipo}.mp4?v=1`);

// O que os textos afirmam e a Arianna ainda precisa confirmar (vai junto com as mensagens de docs/04).
export const A_CONFIRMAR = [
  'Avenida asfaltada de 2 km (etiqueta do filme novo). Os 2 km de trilhas a Arianna confirmou em 16/12.',
  'Nenhum outro condomínio da Praia de Guaratiba tem avenida asfaltada, ladeada por ipês rosa e brancos, e ciclovia (o "único condomínio" da narração).',
  'O que já existe e o que é projeto: os textos falam de asfalto, ipês, ciclovia, lagos, trilha e redes elétrica e pluvial sem dizer se estão prontos; só a portaria aparece como pronta.',
  'Flats no lote: se o regulamento do condomínio permite (a narração fala em flats que geram renda; o site não fala em retorno).',
  'As setinhas do caminho até a praia, pelos pinos do VT (arquivo de janeiro de 2025): Shopping Guaratiba, "lojas, serviços e restaurantes"; La Vera, "pizzaria com forno a lenha" (do Instagram da casa); GTC, "quadras de saibro" (o nome já está no pino). A Villa Aloe saiu em 21/12/2026 (não existe mais).',
  'A aprovação de todas as falas e fichas, reescritas da narração dela (mar morno, praia tranquila e segura, o tucano e o bicho-preguiça como vizinhos).',
];

// Textos dos controles do passeio (opcional: o módulo do passeio usa se precisar).
export const CONTROLES = {
  seguir: { mouse: 'Role para seguir', toque: 'Deslize para seguir' },
  tocarArea: { mouse: 'Clique numa área para ver de perto', toque: 'Toque numa área para ver de perto' },
  proxima: 'Próxima parada',
  anterior: 'Parada anterior',
  paradas: 'Paradas',
  voltar: 'Voltar ao passeio',
  pular: 'Pular o passeio',
  carregando: 'Carregando o passeio',
  // Toque longo no render da portaria (P5), como em docs/03.
  segurar: 'Segure para ver o real',
  verReal: 'Ver o lugar real',
  verRender: 'Ver o render',
};
