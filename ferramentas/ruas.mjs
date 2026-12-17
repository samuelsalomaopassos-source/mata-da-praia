// Gera src/dados/ruas.js: os cartões das ruas (textos de docs/03, seção "Ruas que contam histórias") com as
// posições dos rótulos tiradas do PDF do mapa (docs/dados/ruas-do-mapa.json). Só entram ruas com cartão.
// Uso: node ferramentas/ruas.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const dados = JSON.parse(readFileSync(resolve(aqui, '../../docs/dados/ruas-do-mapa.json'), 'utf8'));

// conferir: true marca o que o roteiro pede para confirmar com a cliente.
const CARTOES = {
  'Rua Aosta': ['Capital do Vale de Aosta, nos Alpes italianos.'],
  'Rua Susa': ['Cidade do Piemonte, no vale que leva aos Alpes.'],
  'Rua Pinerolo': ['Cidade do Piemonte, perto de Turim.'],
  'Rua Superga': ['Colina sobre Turim, com uma basílica no alto.'],
  'Rua dello Stelvio': ['O Passo do Stelvio, uma das estradas mais altas dos Alpes.'],
  'Rua Varzo': ['Vila do Piemonte, no caminho do Passo do Simplon.'],
  'Rua Zeda': ['Monte Zeda, nos Alpes do Piemonte.', true],
  'Rua Moro': ['Passo do Monte Moro, entre a Itália e a Suíça.', true],
  'Rua Bognanco': ['Vale do Piemonte conhecido pelas águas termais.'],
  'Rua Crodo': ['Vila do Piemonte conhecida pela água mineral.'],
  'Rua Pollino': ['Maciço e parque nacional no sul da Itália.'],
  'Rua Stella Alpina': ['Estrela alpina: a flor edelvais, símbolo dos Alpes.'],
  'Rua Belvedere': ['Mirante, em italiano.'],
  'Rua del Pini': ['Dos pinheiros, em italiano.'],
  'Rua delle Orchidee': ['Das orquídeas, em italiano.'],
  'Rua Stresa': ['Cidade às margens do Lago Maior, no norte da Itália.'],
  'Rua Lombardia': ['Região do norte da Itália.'],
  'Rua Adda': ['Rio da Lombardia, no norte da Itália.'],
  'Rua Taranto': ['Cidade do sul da Itália, no golfo de mesmo nome.'],
  'Avenida Gran Paradiso': ['Maciço dos Alpes e primeiro parque nacional da Itália.'],
  'Avenida del Sole': ['Do sol, em italiano.'],
  'Rua Monza': ['Circuito italiano de Fórmula 1, o templo da velocidade.'],
  'Rua Imola': ['Circuito italiano de Fórmula 1.'],
  'Rua Montecarlo': ['O circuito de rua de Mônaco.'],
  'Rua Suzuka': ['Circuito de Fórmula 1 no Japão.'],
  'Rua Estoril': ['Circuito em Portugal que recebeu a Fórmula 1.'],
  'Rua Montreal': ['Circuito de Fórmula 1 no Canadá.'],
  'Rua Adelaide': ['Cidade australiana que recebeu a Fórmula 1 até 1995.'],
  'Rua Spa': ['O circuito de Spa-Francorchamps, na Bélgica.', true],
  'Rua Gerez de la Frontera': ['Jerez de la Frontera, circuito na Espanha.', true],
  'Rua Nonna Isa': ['Vó Isa, em italiano. Homenagem à avó da família Pelletti.'],
  'Avenida Pelletti': ['Sobrenome da família que fundou o Grupo Guaratiba.'],
  'Travessa Pelletti': ['Sobrenome da família que fundou o Grupo Guaratiba.'],
};

// Rótulo com a grafia errada no mapa da K2: o cartão mostra o nome certo e usa a posição do rótulo errado.
// "Pelletti" é a grafia certa (a Arianna, em 16/12).
const GRAFIA_DO_MAPA = { 'Travessa Pelletti': 'Travessa Pelltti' };

const nomesNoMapa = new Set(dados.rotulos.map((r) => r.nome));
const noMapa = (nome) => GRAFIA_DO_MAPA[nome] ?? nome;
const ruas = Object.entries(CARTOES)
  .filter(([nome]) => nomesNoMapa.has(noMapa(nome)))
  .map(([nome, [texto, conferir]]) => ({
    nome,
    texto,
    ...(conferir ? { conferir: true } : {}),
    rotulos: dados.rotulos.filter((r) => r.nome === noMapa(nome)).map((r) => [r.x, r.y, r.angulo]),
  }));
const faltam = Object.keys(CARTOES).filter((n) => !nomesNoMapa.has(noMapa(n)));

writeFileSync(resolve(aqui, '../src/dados/ruas.js'),
  `// Gerado por ferramentas/ruas.mjs a partir de docs/dados/ruas-do-mapa.json e docs/03. Não editar à mão.\n` +
  `// rotulos: [x, y, ângulo], com x e y de 0 a 1 a partir do canto superior esquerdo do mapa.\n` +
  `export const RUAS = ${JSON.stringify(ruas)};\n`);
console.log(`${ruas.length} ruas, ${ruas.reduce((s, r) => s + r.rotulos.length, 0)} rótulos`);
if (faltam.length) console.log('sem rótulo no mapa:', faltam.join(', '));
