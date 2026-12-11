// O símbolo do Mata da Praia: três fileiras em "M" (as duas árvores), dois troncos e três ondas.
// PROVISÓRIO: traçado a partir do PNG extraído do PDF do mapa (assets/extraidos-do-pdf), em unidades do
// recorte do símbolo ampliado 4x. Quando chegar o vetor oficial, só este arquivo muda; o SVG estático
// (ferramentas/simbolo-svg.mjs gera o que vai no index.html), a abertura e o 3D leem daqui.

export const VIEWBOX = [40, 14, 763, 750]; // x, y, largura, altura
export const CENTRO = { x: 421.5, y: 389 };

export const CORES = {
  fileiras: ['#186c3c', '#189048', '#3ca854'], // mata-700, mata-500, mata-300
  tronco: '#d89c30', // tronco-500
  ondas: ['#186c90', '#24909c', '#3ca8b4'], // mare-700, mare-500, mare-300
};

// Fileira de cima. As outras duas descem PASSO unidades cada. Todos os traços a 45°.
export const FILEIRA = {
  linha: [[125, 203], [280, 48], [421, 189], [562, 48], [717, 203]],
  espessura: 42.4,
  passo: 127,
  // contorno do traço (pontas cortadas a 90°, cantos em ponta), para extrudar no 3D
  contorno: [[110, 188], [280, 18], [421, 159], [562, 18], [732, 188], [702, 218], [562, 78], [421, 219], [280, 78], [140, 218]],
};

// Troncos sob os picos, entrando na primeira onda.
export const TRONCOS = [
  { x: 258.5, y: 420, largura: 43, altura: 120 },
  { x: 540.5, y: 420, largura: 43, altura: 120 },
];

// Ondas: cristas em x = 280 e 562 (sob os troncos), vale no centro (421).
export const ONDAS = {
  medias: [540, 628, 716],
  amplitude: 21,
  comprimento: 282,
  crista: 280,
  espessura: 45,
  x0: 40,
  x1: 803,
};

// Caminho de uma onda (crista, vale, crista...) entre xIni e xFim, com curvas cúbicas.
// c = 1 - 2/π deixa a inclinação no meio igual à da senoide.
export function caminhoOnda(media, xIni = ONDAS.crista - 2 * ONDAS.comprimento, xFim = ONDAS.x1 + ONDAS.comprimento) {
  const h = ONDAS.comprimento / 2;
  const c = 1 - 2 / Math.PI;
  const a = ONDAS.amplitude;
  // começa numa crista à esquerda de xIni
  let x = ONDAS.crista + Math.floor((xIni - ONDAS.crista) / ONDAS.comprimento) * ONDAS.comprimento;
  let y = media - a;
  const f = (n) => Math.round(n * 10) / 10;
  let d = `M${f(x)} ${f(y)}`;
  let primeira = true;
  while (x < xFim) {
    const y2 = y === media - a ? media + a : media - a;
    if (primeira) {
      d += `C${f(x + c * h)} ${f(y)} ${f(x + (1 - c) * h)} ${f(y2)} ${f(x + h)} ${f(y2)}`;
      primeira = false;
    } else {
      d += `S${f(x + (1 - c) * h)} ${f(y2)} ${f(x + h)} ${f(y2)}`;
    }
    x += h;
    y = y2;
  }
  return d;
}

export const caminhoFileira = (i) =>
  'M' + FILEIRA.linha.map(([x, y]) => `${x} ${y + i * FILEIRA.passo}`).join('L');
