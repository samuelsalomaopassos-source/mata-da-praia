// Fotos e renders vivos gerados no Higgsfield em 17/12/2026 e aprovados pela Arianna em 20/12/2026
// (docs/renders-novos). Vira o mesmo padrão dos renders da K2 na ficha: WebP 4:5 em 1200 e 800 px, e os vivos em
// MP4 4:5 sem som, em 1080 e 720 px de largura, com o primeiro quadro em WebP como pôster.
// O material em docs/ não é alterado. Precisa do ffmpeg no PATH.
// Uso: node ferramentas/renders-novos.mjs            (tudo)
//      node ferramentas/renders-novos.mjs fotos|vivos|satelite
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
  { arquivo: '9-praia-mar.png', nome: 'praia-mar' }, // 2ª imagem da praia, gerada em 21/12/2026 (Nano Banana 3)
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

// Foto que o Samuel mandou em 21/12/2026 (docs/fotos-recebidas): a praia ao entardecer, 2000×848 com uma faixa
// preta de 8 px embaixo. Recorte 6:5 (1008×840) a partir de x 640: a crista de areia indo ao horizonte, o laranja
// do poente e o mar. A de 1200 px amplia um pouco o original (não há versão maior).
if (!so || so === 'fotos') {
  const foto = resolve(aqui, '../../docs/fotos-recebidas/praia-entardecer.jpg');
  for (const [w, q] of [[1200, 66], [800, 68]]) {
    const saida = resolve(imgDestino, `praia-entardecer-6x5-${w}.webp`);
    if (!ff(['-i', foto, '-vf', `crop=1008:840:640:0,scale=${w}:${w * 5 / 6}:flags=lanczos`,
      '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-preset', 'photo', saida])) { process.exitCode = 1; continue; }
    console.log(`praia-entardecer-6x5-${w}.webp  ${kb(saida)} KB`);
  }
}

// O satélite do "Onde fica" (Prévia 2) ampliado no Higgsfield em 21/12/2026 (3840×2160 e 2160×3840, mesmo
// enquadramento, então os pontos de src/modulos/onde.js continuam valendo). Nome próprio, para o imagens.mjs
// não sobrescrever. No máximo 2048 px no lado maior.
// 2880 e 1620 (21/12/2026): o zoom do scroll no "Onde fica" amplia a foto até 1,4x; com a de 2048 ela ficava borrada.
const SATELITE = [
  { arquivo: 'onde-satelite-16x9-4k.png', nome: 'onde-satelite-16x9', larguras: [[2880, 56], [2048, 58], [1536, 60], [1024, 62]] },
  { arquivo: 'onde-satelite-9x16-4k.png', nome: 'onde-satelite-9x16', larguras: [[1620, 56], [1152, 58], [1080, 60], [720, 62]] },
];
if (!so || so === 'satelite') {
  for (const s of SATELITE) {
    for (const [w, q] of s.larguras) {
      const saida = resolve(imgDestino, `${s.nome}-${w}.webp`);
      if (!ff(['-i', resolve(docs, 'satelite', s.arquivo), '-vf', `scale=${w}:-2:flags=lanczos`,
        '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-preset', 'photo', saida])) { process.exitCode = 1; continue; }
      console.log(`${s.nome}-${w}.webp  ${kb(saida)} KB`);
    }
  }
}
