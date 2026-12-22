// Transições geradas no Higgsfield (Minimax H3, 2560×1440, 24 qps) em 21/12/2026, a pedido do Samuel, com o
// quadro de início e o de fim tirados do próprio site. Os originais ficam em docs/renders-novos/transicoes/ e não
// são alterados. No site, enquanto tocam, o aviso é "Imagem ilustrativa".
//
//   abertura  abertura-satelite-nuvens.mp4, 0 a 6,54 s, 1,3x: a costa vista do satélite (o mesmo recorte que a
//             imagem da abertura mostra no computador), a câmera desce no alfinete, atravessa as nuvens e chega
//             na vista de cima do condomínio, igual à chegada do passeio no computador.
//   subida    portaria-avenida-nuvem.mp4 (montado por ferramentas/subida-nuvem.mjs em 22/12/2026): da chegada filmada,
//             o drone sobe, atravessa uma nuvem e inclina sobre os lotes e a avenida, até olhar reto para baixo. O
//             último quadro é o próprio mapa do site, na posição que SUBIDA.mapa (src/dados/videos.js) descreve.
// (O terceiro, gtc-orla.mp4, entra como parte do trecho saida-3, em ferramentas/videos.mjs.)
//
// Celular: recorte 9:16 do quadro (810×1440), reduzido para 720×1280. x é a esquerda do recorte, em pixels do
// original (0 a 1750): a abertura fica no meio, no alfinete; a subida começa onde a chegada termina no celular
// (560 de 3840 no VT = 373 aqui) e desliza até a avenida.
//
// Saída em public/video/: <id>-1080.mp4 (1920×1080), <id>-720x1280.mp4 e, na subida, os quadros -inicio e -fim
// em WebP (o site usa como pôster e como fundo no fim; a abertura dissolve no mapa e não precisa deles).
// CRF alto: o movimento é rápido e esconde a compressão, e a abertura é a primeira coisa que o site baixa.
// H.264 High, yuv420p, 30 qps, sem som, GOP de 1 s, +faststart, BT.709.
// Uso (na pasta site/): node ferramentas/transicoes.mjs [abertura] [subida]
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, rmSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const aqui = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const origem = resolve(aqui, '../../docs/renders-novos/transicoes');
const destino = resolve(aqui, '../public/video');
const COR = 'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709';
const RECORTE_L = 810; // 1440 × 9/16

const TRANSICOES = [
  { id: 'abertura', arquivo: 'abertura-satelite-nuvens.mp4', ate: 6.542, vel: 1.3, x: [875, 875], crf: [31, 31], quadros: false },
  { id: 'subida', arquivo: 'portaria-avenida-nuvem.mp4', ate: 3.633, vel: 1, x: [373, 1323], crf: [30, 30], quadros: true },
];

const kb = (f) => Math.round(statSync(f).size / 1024);
function rodar(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.error || r.status !== 0) throw new Error(`o ffmpeg falhou (${r.error?.message || r.status})`);
}

function gerar(t) {
  const temp = join(tmpdir(), `mata-transicao-${process.pid}-${t.id}`);
  mkdirSync(temp, { recursive: true });
  try {
    const dur = t.ate / t.vel;
    // x do recorte com rampa suave (smoothstep) no tempo de saída.
    const u = `clip(t/${dur.toFixed(4)},0,1)`;
    const x = t.x[0] === t.x[1] ? String(t.x[0]) : `${t.x[0]}+${t.x[1] - t.x[0]}*${u}*${u}*(3-2*${u})`;
    const fc = `[0:v]trim=end=${(t.ate + 0.02).toFixed(3)},setpts=(PTS-STARTPTS)/${t.vel},fps=30,split=2[a][b];`
      + `[a]scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,${COR},split=3[c][ci][cf0];`
      + `[b]crop=${RECORTE_L}:1440:x='${x}':y=0,scale=720:1280:flags=lanczos,setsar=1,format=yuv420p,${COR},split=3[m][mi][mf0];`
      + '[cf0]reverse,trim=end_frame=1[cf];[mf0]reverse,trim=end_frame=1[mf]';
    const x264 = (crf) => ['-an', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(crf), '-profile:v', 'high',
      '-pix_fmt', 'yuv420p', '-g', '30', '-r', '30', '-movflags', '+faststart'];
    const args = ['-i', join(origem, t.arquivo), '-filter_complex', fc];
    for (const [r, nome, crf] of [['c', `${t.id}-1080`, t.crf[0]], ['m', `${t.id}-720x1280`, t.crf[1]]]) {
      args.push('-map', `[${r}]`, ...x264(crf), join(destino, `${nome}.mp4`));
      args.push('-map', `[${r}i]`, '-frames:v', '1', join(temp, `${nome}-inicio.png`));
      args.push('-map', `[${r}f]`, '-frames:v', '1', join(temp, `${nome}-fim.png`));
    }
    rodar(args);
    for (const png of t.quadros ? readdirSync(temp) : []) {
      const webp = join(destino, png.replace(/\.png$/, '.webp'));
      rodar(['-i', join(temp, png), '-c:v', 'libwebp', '-quality', '72', '-compression_level', '6', '-preset', 'photo', webp]);
    }
    const lista = readdirSync(destino).filter((f) => f.startsWith(`${t.id}-`)).map((f) => `${f} ${kb(join(destino, f))} KB`);
    console.log(`${t.id}: ${dur.toFixed(3)} s\n  ${lista.join('\n  ')}`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

mkdirSync(destino, { recursive: true });
const ids = process.argv.slice(2);
for (const t of TRANSICOES.filter((x) => !ids.length || ids.includes(x.id))) gerar(t);
