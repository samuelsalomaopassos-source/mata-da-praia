// Fotos e renders vivos gerados no Higgsfield em 17/12/2026 e aprovados pela Arianna em 20/12/2026
// (docs/renders-novos). Vira o mesmo padrão dos renders da K2 na ficha: WebP 4:5 em 1200 e 800 px, e os vivos em
// MP4 4:5 sem som, em 1080 e 720 px de largura, com o primeiro quadro em WebP como pôster.
// O material em docs/ não é alterado. Precisa do ffmpeg no PATH.
// Uso: node ferramentas/renders-novos.mjs            (tudo)
//      node ferramentas/renders-novos.mjs fotos|vivos
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const docs = resolve(aqui, '../../docs/renders-novos');
const imgDestino = resolve(aqui, '../public/img/renders');
const vidDestino = resolve(aqui, '../public/video');
mkdirSync(imgDestino, { recursive: true });
mkdirSync(vidDestino, { recursive: true });

// As fotos já saem em 4:5 (1817×2272); o recorte só acerta o último pixel.
const FOTOS = [
  { arquivo: '1-lago-estrada-v3.png', nome: 'lago-estrada' },
  { arquivo: '3-lagos-deck-familia.png', nome: 'lago-deck-familia' },
  { arquivo: '4-mata-corrego.png', nome: 'mata-corrego' },
  { arquivo: '5-mata-trilha.png', nome: 'mata-trilha' },
  { arquivo: '6-portaria-noite-mar.png', nome: 'portaria-noite' },
  { arquivo: '7-portaria-noite-perto.png', nome: 'portaria-noite-perto' },
  { arquivo: '8-lote-casa-do-projeto.png', nome: 'lote-casa' },
];

// Vivos: os loops já prontos (vivos/) e o tour externo da casa, com o som tirado.
const VIVOS = [
  { arquivo: 'vivo-preguica-tucano-loop.mp4', nome: 'vivo-preguica-tucano' },
  { arquivo: 'vivo-remo-3-loop.mp4', nome: 'vivo-remo' }, // ida e volta dos 3 primeiros segundos (job ecb93221)
  { arquivo: 'original-tour-casa.mp4', nome: 'tour-casa', crf: [32, 30] }, // 15 s em movimento: mais compressão
];

const so = process.argv[2];
const ff = (args) => spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' }).status === 0;
const kb = (f) => Math.round(statSync(f).size / 1024);
const RECORTE = 'crop=floor(min(iw\\,ih*4/5)/2)*2:floor(min(ih\\,iw*5/4)/2)*2';

if (!so || so === 'fotos') {
  for (const f of FOTOS) {
    for (const [w, q] of [[1200, 60], [800, 64]]) {
      const saida = resolve(imgDestino, `${f.nome}-4x5-${w}.webp`);
      if (!ff(['-i', resolve(docs, 'fotos', f.arquivo), '-vf', `${RECORTE},scale=${w}:${w * 5 / 4}:flags=lanczos`,
        '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-preset', 'photo', saida])) { process.exitCode = 1; continue; }
      console.log(`${f.nome}-4x5-${w}.webp  ${kb(saida)} KB`);
    }
  }
}

if (!so || so === 'vivos') {
  for (const v of VIVOS) {
    const entrada = resolve(docs, 'vivos', v.arquivo);
    for (const [w, crf] of [[1080, v.crf?.[0] ?? 26], [720, v.crf?.[1] ?? 28]]) {
      const saida = resolve(vidDestino, `${v.nome}-${w}.mp4`);
      if (!ff(['-i', entrada, '-vf', `${RECORTE},scale=${w}:${w * 5 / 4}:flags=lanczos,format=yuv420p`, '-an',
        '-c:v', 'libx264', '-profile:v', 'high', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', saida])) { process.exitCode = 1; continue; }
      console.log(`${v.nome}-${w}.mp4  ${kb(saida)} KB`);
    }
    const poster = resolve(vidDestino, `${v.nome}-poster.webp`);
    if (ff(['-i', entrada, '-frames:v', '1', '-vf', `${RECORTE},scale=800:1000:flags=lanczos`, '-c:v', 'libwebp', '-quality', '64', poster]))
      console.log(`${v.nome}-poster.webp  ${kb(poster)} KB`);
  }
}
