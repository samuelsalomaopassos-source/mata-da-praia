// Os trechos de drone de verdade do passeio, tirados do VT de janeiro de 2025 (assets/videos/VT-MATA DA PRAIA.mp4).
// Quem gera os arquivos é ferramentas/videos.mjs (tempos, velocidades e o recorte do celular ficam lá).
//
// Cada trecho toca sempre para a frente e para no último quadro, que vira o fundo da parada; o -inicio de um é o
// mesmo quadro do -fim do anterior, então não há pulo na emenda. "duracao" é a do arquivo, em segundos.
//
// Marcas: onde ficam, no último quadro, as coisas para onde as setinhas apontam, em fração do quadro
// ([0, 0] no canto de cima à esquerda, [1, 1] no de baixo à direita), uma para o computador (1920×1080) e
// outra para o celular (720×1280). O VT já traz pinos vermelhos com os nomes gravados na imagem:
//   pino: true          a marca é o alto da cabeça do pino; a setinha não desenha a bolinha dela por cima.
//   nomeNoVideo: true   o nome já está escrito no vídeo; a setinha mostra só o detalhe (o nome fica para o leitor
//                       de tela).
//   detalheNoVideo: true o vídeo já diz tudo (nome e detalhe); essa marca não ganha setinha.
//   lado                de que lado do ponto fica o rótulo da setinha ('acima', 'abaixo', 'esquerda' ou
//                       'direita'), escolhido para não cobrir o nome gravado nem o texto da parada.
// textoNoAlto: nas paradas em que o nome gravado no vídeo fica embaixo, o texto da parada vai para o alto da tela
// (por formato), para não cobri-lo.
// Se algum trecho for gerado de novo com outros tempos, conferir as marcas nos novos -fim.webp.

const pasta = `${import.meta.env.BASE_URL}video`;
// Versão dos vídeos e dos quadros: os nomes não mudam e o servidor deixa o navegador guardar as mídias por 30 dias,
// então, ao gerar de novo qualquer trecho, subir VERSAO (senão quem já abriu o site vê o vídeo velho com as marcas novas).
const VERSAO = 9; // 9 (22/12): subida nova com a nuvem, o caminho ao shopping estabilizado e do GTC direto à orla; 2: GTC mais perto e a Villa Aloe fora; 3: a passagem do GTC ao mar gerada no Higgsfield (21/12/2026); 4: fusão do shopping ao GTC; 5: o caminho até o shopping com menos compressão; 6: do shopping ao GTC, corte no movimento no lugar da fusão; 7: a fusão do VT na orla a 2x, sem o clarão; 8: do shopping ao GTC, a fusão de volta (0,6 s, com o pino do shopping já fora)
const formato = (id, tipo, w, h) => ({
  src: `${pasta}/${id}-${tipo}.mp4?v=${VERSAO}`,
  w,
  h,
  inicio: `${pasta}/${id}-${tipo}-inicio.webp?v=${VERSAO}`,
  fim: `${pasta}/${id}-${tipo}-fim.webp?v=${VERSAO}`,
});
const trecho = (id, origem, duracao, marcas = [], extra = {}) => ({
  id,
  origem,
  duracao,
  ...extra,
  computador: formato(id, '1080', 1920, 1080),
  celular: formato(id, '720x1280', 720, 1280),
  marcas,
});

export const TRECHOS = [
  trecho('chegada', 'VT 3:49,03 a 3:54,00 (1x): a portaria vista de cima, com as placas de venda', 5, [
    {
      id: 'portaria',
      nome: 'Portaria',
      computador: [0.3641, 0.5556],
      celular: [0.6875, 0.5563],
      pino: true,
      lado: { computador: 'direita', celular: 'esquerda' },
    },
  ], { textoNoAlto: { computador: true, celular: true } }),
  trecho('saida-1', 'VT 3:54,00 a 4:32,51 (1,5x, 8x, 1x), com o balanço do drone corrigido (ferramentas/estabilizar.mjs): da portaria pela estrada até o Shopping Guaratiba', 6.367, [
    {
      id: 'shopping',
      nome: 'Shopping Guaratiba',
      computador: [0.6661, 0.3694],
      celular: [0.4736, 0.3688],
      pino: true,
      nomeNoVideo: true,
      lado: { computador: 'direita', celular: 'direita' }, // à esquerda, a legenda ficava embaixo do LA VERA gravado e parecia ser dele
    },
    {
      id: 'la-vera',
      nome: 'La Vera',
      computador: [0.6422, 0.2602],
      celular: [0.3917, 0.2563],
      pino: true,
      nomeNoVideo: true,
      lado: { computador: 'direita', celular: 'direita' },
    },
  ]),
  trecho('saida-2', 'VT 4:32,51 a 4:46,50 (até 8x) e, com fusão de 0,6 s, 5:11,40 a 5:12,90 (1,6x a 1x): sobre o shopping, e o GTC com as quadras de saibro enchendo o quadro', 3.167, [
    {
      id: 'gtc',
      nome: 'GTC',
      computador: [0.5663, 0.4975],
      celular: [0.4382, 0.4975],
      pino: true,
      nomeNoVideo: true,
      lado: { computador: 'acima', celular: 'direita' },
    },
  ], { textoNoAlto: { celular: true } }),
  // A Villa Aloe saiu em 21/12/2026. Do GTC até a orla, a passagem foi gerada no Higgsfield (4,28 s, com fusão de 0,3 s
  // no VT): até o meio da fusão o aviso é "Imagem ilustrativa". Desde 22/12 ela não para mais na rua da praia.
  trecho('saida-3', 'Higgsfield (do GTC à orla, num voo só) e, com fusão, VT 6:30,30 a 6:49,51: o drone sobe sobre a orla e o mar', 7.833, [
    {
      id: 'praia',
      nome: 'Praia de Guaratiba',
      computador: [0.5833, 0.5926],
      celular: [0.5, 0.4375],
      lado: { computador: 'acima', celular: 'acima' },
    },
  ], { ilustrativoAte: 4.13 }),
];

// A subida da portaria para a vista de cima (Higgsfield, Minimax H3, montada em ferramentas/subida-nuvem.mjs; 22/12/2026):
// do último quadro da chegada, o drone sobe, atravessa uma nuvem e inclina sobre os lotes e a avenida, até olhar reto
// para baixo. Não é filmagem: enquanto toca, o aviso é "Imagem ilustrativa".
// mapa: o último quadro é o próprio mapa (a Prévia 1), visto de cima, sem inclinação. cx e cy: o ponto dele, em px, que
// fica em [u, 0,5] do quadro; r: o rumo; s: px do quadro por px do mapa. O passeio põe o mapa vivo exatamente ali e o
// vídeo some sem emenda (passeio.js, subida). No celular o quadro é um recorte, então u cai fora dele.
export const SUBIDA = {
  id: 'subida',
  origem: 'Higgsfield (Minimax H3), com a passagem pela nuvem: da portaria ao alto da avenida',
  duracao: 3.633,
  ilustrativoAte: Infinity,
  computador: formato('subida', '1080', 1920, 1080),
  celular: formato('subida', '720x1280', 720, 1280),
  marcas: [],
  mapa: { cx: 819, cy: 2222, r: 16.8, computador: { u: 0.5, s: 1.5 }, celular: { u: -0.0531, s: 1.7778 } },
};
