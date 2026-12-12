// Converte os renders da K2 Ads (assets/renders, 1536×2752) em WebP para o site:
//   9:16 para o celular (1080×1920 e 720×1280) e 4:5 para a metade do palco no computador (1200×1500 e 800×1000).
// O material bruto em assets/ não é alterado. Precisa do ffmpeg no PATH.
// Uso: npm run imagens            (todos)
//      npm run imagens -- trilha  (só os nomes passados)
// "foco" é a altura do recorte 4:5 dentro do render: 0 = topo, 0,5 = centro, 1 = base.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(aqui, '../../assets/renders');
const destino = resolve(aqui, '../public/img/renders');
mkdirSync(destino, { recursive: true });

// Prévia → nome no site. Focos conferidos olhando o render: trilha e tucano (11/12/2026); os demais em 0,5 até o capítulo ser feito.
const RENDERS = [
  { previa: '1.jpg', nome: 'satelite-loteamento', foco: 0.5 },
  { previa: '2.jpg', nome: 'satelite-costa', foco: 0.5 },
  { previa: '3.jpg', nome: 'praia', foco: 0.5 },
  { previa: '4.jpg', nome: 'costa-do-alto', foco: 0 }, // o recorte 4:5 pega o mar, que fica no alto
  { previa: '5.jpg', nome: 'portaria-rotatoria', foco: 0.5 },
  { previa: '6.jpg', nome: 'portaria', foco: 0.5 },
  { previa: '7.jpg', nome: 'avenida-dos-ipes', foco: 0.5 },
  { previa: '8.jpg', nome: 'ciclovia', foco: 0.5 },
  { previa: '9.png', nome: 'lotes', foco: 0.5 },
  { previa: '11.jpg', nome: 'casa', foco: 0.5 },
  { previa: '12.jpg', nome: 'casas-do-alto', foco: 0.5 },
  { previa: '13.jpg', nome: 'lago-stand-up', foco: 0.5 },
  { previa: '14.jpg', nome: 'lago-deck', foco: 0.5 },
  { previa: '15.jpg', nome: 'trilha', foco: 0.62 },
  { previa: '16.jpg', nome: 'tucano-e-preguica', foco: 0.6 },
  { previa: '17.jpg', nome: 'portaria-apoio', foco: 0.5 },
];

const SAIDAS = [
  { sufixo: '9x16-1080', filtro: () => 'crop=iw:min(ih\\,iw*16/9):0:(ih-oh)/2,scale=1080:1920:flags=lanczos', q: 58 },
  { sufixo: '9x16-720', filtro: () => 'crop=iw:min(ih\\,iw*16/9):0:(ih-oh)/2,scale=720:1280:flags=lanczos', q: 62 },
  { sufixo: '4x5-1200', filtro: (f) => `crop=iw:iw*5/4:0:(ih-iw*5/4)*${f},scale=1200:1500:flags=lanczos`, q: 60 },
  { sufixo: '4x5-800', filtro: (f) => `crop=iw:iw*5/4:0:(ih-iw*5/4)*${f},scale=800:1000:flags=lanczos`, q: 64 },
];

const filtroNomes = process.argv.slice(2);
let total = 0;

// Logos (do PDF do catálogo), com transparência: o do Mata da Praia em cores e o do Grupo Guaratiba em branco.
const LOGOS = [
  { arquivo: '../../assets/extraidos-do-pdf/logo-mata-da-praia.png', saida: 'logo-mata-da-praia-cor.webp', largura: 607 },
  { arquivo: '../../assets/extraidos-do-pdf/logo-grupo-guaratiba-branco.png', saida: 'logo-grupo-guaratiba.webp', largura: 480 },
];
if (!filtroNomes.length || filtroNomes.includes('logos')) {
  for (const l of LOGOS) {
    const saida = resolve(aqui, '../public/img', l.saida);
    const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', resolve(aqui, l.arquivo), '-vf', `scale=${l.largura}:-1:flags=lanczos`,
      '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', saida], { stdio: 'inherit' });
    if (res.status !== 0) { console.error('erro em', saida); process.exitCode = 1; continue; }
    console.log(`${l.saida}  ${Math.round(statSync(saida).size / 1024)} KB`);
  }
}
// Recortes especiais: a praia e o satélite em 16:9 (cenas de largura total no computador) e o close das
// flores de ipê da avenida (Prévia 7) para o "Conheça de perto".
const EXTRAS = [
  { nome: 'praia-16x9', previa: '3.jpg', filtro: 'crop=iw:iw*9/16:0:(ih-iw*9/16)*0.64', larguras: [1536, 1024], q: 60 },
  { nome: 'satelite-costa-16x9', previa: '2.jpg', filtro: 'crop=iw:iw*9/16:0:(ih-iw*9/16)*0.456', larguras: [1536, 1024], q: 60 },
  { nome: 'flores-ipe-4x5', previa: '7.jpg', filtro: 'crop=1000:1250:520:180', larguras: [1000, 720], q: 62 },
  { nome: 'flores-ipe-4x3', previa: '7.jpg', filtro: 'crop=1200:900:336:200', larguras: [1080, 720], q: 62 },
];
if (!filtroNomes.length || filtroNomes.includes('extras')) {
  for (const e of EXTRAS) {
    for (const w of e.larguras) {
      const saida = resolve(destino, `${e.nome}-${w}.webp`);
      const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', resolve(origem, `Prévia ${e.previa}`), '-vf', `${e.filtro},scale=${w}:-2:flags=lanczos`,
        '-c:v', 'libwebp', '-quality', String(e.q), '-compression_level', '6', '-preset', 'photo', saida], { stdio: 'inherit' });
      if (res.status !== 0) { console.error('erro em', saida); process.exitCode = 1; continue; }
      const kb = Math.round(statSync(saida).size / 1024);
      total += kb;
      console.log(`${e.nome}-${w}.webp  ${kb} KB`);
    }
  }
}

// O mapa humanizado (6000×10666) para o capítulo do mapa: 4800 px de altura no computador, 3200 no celular.
if (!filtroNomes.length || filtroNomes.includes('mapa')) {
  for (const [w, h] of [[2700, 4800], [1800, 3200]]) {
    const saida = resolve(aqui, '../public/img', `mapa-${h}.webp`);
    const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', resolve(aqui, '../../assets/extraidos-do-pdf/mapa-humanizado-6000x10666.jpg'),
      '-vf', `scale=${w}:${h}:flags=lanczos`, '-c:v', 'libwebp', '-quality', '66', '-compression_level', '6', saida], { stdio: 'inherit' });
    if (res.status !== 0) { console.error('erro em', saida); process.exitCode = 1; continue; }
    const kb = Math.round(statSync(saida).size / 1024);
    total += kb;
    console.log(`mapa-${h}.webp  ${kb} KB`);
  }
}

for (const r of RENDERS) {
  if (filtroNomes.length && !filtroNomes.includes(r.nome)) continue;
  const entrada = resolve(origem, `Prévia ${r.previa}`);
  if (!existsSync(entrada)) { console.warn('faltando:', entrada); continue; }
  for (const s of SAIDAS) {
    const saida = resolve(destino, `${r.nome}-${s.sufixo}.webp`);
    const res = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', entrada, '-vf', s.filtro(r.foco),
      '-c:v', 'libwebp', '-quality', String(s.q), '-compression_level', '6', '-preset', 'photo', saida], { stdio: 'inherit' });
    if (res.status !== 0) { console.error('erro em', saida); process.exitCode = 1; continue; }
    const kb = Math.round(statSync(saida).size / 1024);
    total += kb;
    console.log(`${r.nome}-${s.sufixo}.webp  ${kb} KB`);
  }
}
console.log(`total: ${total} KB`);
