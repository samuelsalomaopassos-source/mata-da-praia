// A subida da portaria à avenida (22/12/2026), a partir de docs/renders-novos/transicoes/portaria-avenida-2.mp4
// (Higgsfield, Minimax H3, 24 qps). O vídeo tem um corte seco no quadro 94: antes, o drone sobe da portaria; depois, a
// câmera inclina sobre os lotes e a avenida até olhar reto para baixo, na posição exata do mapa do site. Aqui o drone
// atravessa uma nuvem, como na abertura do site, e a troca acontece com a tela coberta.
// Saída: docs/renders-novos/transicoes/portaria-avenida-nuvem.mp4 (2560×1440, 30 qps), usada em transicoes.mjs.
// Uso (na pasta site/): node ferramentas/subida-nuvem.mjs <pasta de trabalho>   (os pedaços a 30 qps ficam guardados nela)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const pasta = resolve(aqui, '../../docs/renders-novos/transicoes');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const L = 2560; const A = 1440; const TAM = L * A * 3;
// Os dois pedaços, em quadros do original, e a velocidade de cada um.
const P1 = { de: 0, ate: 62, vel: 1.45 };
const P2 = { de: 95, ate: 157, vel: 1.35 };
const NUVEM = { entra: 0.6, cheia: 0.1, sai: 0.7 }; // segundos: cobrir, tela coberta, abrir

const quadrosDe = (p) => Math.floor(((p.ate - p.de) / 24 / p.vel) * 30) + 1;
const n1 = quadrosDe(P1); const n2 = quadrosDe(P2);
const cobre = Math.round(NUVEM.cheia * 30); // quadros em que os dois pedaços se sobrepõem, já cobertos
const total = n1 + n2 - cobre;
const troca = n1 - cobre / 2; // meio da nuvem

const trabalho = resolve(process.argv[2] || 'subida-tmp'); mkdirSync(trabalho, { recursive: true });
// Leva cada pedaço a 30 qps com quadros intermediários de verdade (demora uns 2 min; fica guardado).
function interpolar(p, n) {
  const saida = `${trabalho}/p-${p.de}-${p.ate}-${p.vel}.mp4`;
  if (existsSync(saida)) return saida;
  return new Promise((ok, erro) => spawn(FFMPEG, ['-v', 'error', '-y', '-i', `${pasta}/portaria-avenida-2.mp4`, '-vf',
    `trim=start_frame=${p.de}:end_frame=${p.ate + 1},setpts=(PTS-STARTPTS)/${p.vel},tpad=stop_mode=clone:stop=6,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=end_frame=${n}`,
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', `${saida}.tmp.mp4`], { stdio: 'inherit' })
    .on('close', (c) => { if (c) erro(new Error(`ffmpeg ${c}`)); else { renameSync(`${saida}.tmp.mp4`, saida); ok(saida); } }));
}
function ler(arquivo) {
  const f = spawn(FFMPEG, ['-v', 'error', '-i', arquivo, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const it = f.stdout[Symbol.asyncIterator](); let resto = Buffer.alloc(0);
  return async () => {
    const q = Buffer.allocUnsafe(TAM); let k = 0;
    while (k < TAM) {
      if (!resto.length) { const r = await it.next(); if (r.done) return null; resto = r.value; }
      const c = Math.min(resto.length, TAM - k); resto.copy(q, k, 0, c); resto = resto.subarray(c); k += c;
    }
    return q;
  };
}

// Ruído em nuvem que se repete, 1024×1024, com relevo (a luz vem do alto à esquerda).
const R = 1024;
let sem = 7; const acaso = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
function fbm() {
  const o = new Float32Array(R * R); let amp = 1; let soma = 0;
  for (let c = 4; c <= 256; c *= 2) {
    const g = Float32Array.from({ length: c * c }, acaso); const m = R / c;
    for (let y = 0; y < R; y += 1) for (let x = 0; x < R; x += 1) {
      const X = x / m; const Y = y / m; const xi = X | 0; const yi = Y | 0; let fx = X - xi; let fy = Y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const x1 = (xi + 1) % c; const y1 = (yi + 1) % c;
      o[y * R + x] += amp * ((g[yi * c + xi] * (1 - fx) + g[yi * c + x1] * fx) * (1 - fy) + (g[y1 * c + xi] * (1 - fx) + g[y1 * c + x1] * fx) * fy);
    }
    soma += amp; amp *= 0.52;
  }
  let a = 9; let b = -9; for (const v of o) { a = Math.min(a, v); b = Math.max(b, v); }
  return o.map((v) => (v - a) / (b - a));
}
const suave = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
const camadas = [0, 1].map(() => { const d = fbm(); const luz = new Float32Array(R * R); for (let y = 0; y < R; y += 1) for (let x = 0; x < R; x += 1) luz[y * R + x] = Math.min(1, Math.max(0, 0.62 + 3.2 * (d[y * R + x] - d[((y + R - 14) % R) * R + ((x + R - 10) % R)]) * -1 + 0.35 * (d[y * R + x] - 0.5))); return { d, luz }; });
const amostra = (t, x, y) => { x = ((x % R) + R) % R; y = ((y % R) + R) % R; const xi = x | 0; const yi = y | 0; const fx = x - xi; const fy = y - yi; const x1 = (xi + 1) % R; const y1 = (yi + 1) % R; return (t[yi * R + xi] * (1 - fx) + t[yi * R + x1] * fx) * (1 - fy) + (t[y1 * R + xi] * (1 - fx) + t[y1 * R + x1] * fx) * fy; };

// A nuvem é calculada em 1/4 do tamanho e ampliada: é macia, e o traço fino não aparece.
const l = L / 4; const a = A / 4;
function nuvem(i) {
  const s = (i - troca) / 30; // segundos em relação ao meio
  const meio = NUVEM.cheia / 2;
  const c = 1 - Math.max(0, (Math.abs(s) - meio) / (s < 0 ? NUVEM.entra : NUVEM.sai)) ** 1.15; // quanto está coberto; sem patamar, para a tela não ficar branca parada
  if (c <= 0) return null;
  const al = new Float32Array(l * a); const cor = new Float32Array(l * a);
  camadas.forEach(({ d, luz }, k) => {
    const z = (k ? 0.62 : 0.95) * Math.exp(-(k ? 1.05 : 0.75) * s); // a nuvem vem em direção à câmera
    const lim = 1.02 - c * 0.86; // o limiar cai: primeiro os miolos, depois tudo
    for (let y = 0; y < a; y += 1) for (let x = 0; x < l; x += 1) {
      const X = (x - l / 2) * z; const Y = (y - a / 2) * z - s * 40; // cada camada gira um tanto: a grade do ruído não aparece
      const g = k ? -0.5 : 0.35; const u = 512 + k * 210 + X * Math.cos(g) - Y * Math.sin(g); const v = 470 + k * 330 + X * Math.sin(g) + Y * Math.cos(g);
      const p = suave(lim, lim + 0.42, amostra(d, u, v)); const q = y * l + x;
      cor[q] = cor[q] * (1 - p) + amostra(luz, u, v) * p; al[q] = 1 - (1 - al[q]) * (1 - p);
    }
  });
  // Só em volta da troca um véu fecha os vãos que sobraram.
  const veu = suave(0.84, 0.97, c);
  if (veu > 0) for (let q = 0; q < al.length; q += 1) { const p = al[q] + (1 - al[q]) * veu; cor[q] = (cor[q] + 0.55 * (1 - al[q]) * veu); al[q] = p; }
  return { al, cor, c };
}
function pintar(q, n) {
  const pega = (t, x, y) => { const X = Math.min(l - 1.001, Math.max(0, x / 4 - 0.375)); const Y = Math.min(a - 1.001, Math.max(0, y / 4 - 0.375)); const xi = X | 0; const yi = Y | 0; const fx = X - xi; const fy = Y - yi; const k = yi * l + xi; return (t[k] * (1 - fx) + t[k + 1] * fx) * (1 - fy) + (t[k + l] * (1 - fx) + t[k + l + 1] * fx) * fy; };
  for (let y = 0; y < A; y += 1) for (let x = 0; x < L; x += 1) {
    const p = pega(n.al, x, y); if (p < 0.003) continue;
    const b = pega(n.cor, x, y) / Math.max(p, 0.001); const o = (y * L + x) * 3; const w = Math.min(1, b);
    q[o] += (168 + 76 * w - q[o]) * p; q[o + 1] += (184 + 62 * w - q[o + 1]) * p; q[o + 2] += (198 + 50 * w - q[o + 2]) * p;
  }
}

const cod = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${L}x${A}`, '-r', '30', '-i', '-', '-an',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  `${pasta}/portaria-avenida-nuvem.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const fim = new Promise((ok, erro) => cod.on('close', (c) => (c ? erro(new Error(`ffmpeg ${c}`)) : ok())));
const [um, dois] = (await Promise.all([interpolar(P1, n1), interpolar(P2, n2)])).map(ler);
let ultimo = null;
for (let i = 0; i < total; i += 1) {
  const x = i < n1 ? await um() : null; const y = i >= n1 - cobre ? await dois() : null;
  const q = Buffer.from((i < troca ? x : y) || ultimo); ultimo = i < troca ? x || ultimo : y || ultimo;
  const n = nuvem(i); if (n) pintar(q, n);
  if (!cod.stdin.write(q)) await new Promise((ok) => cod.stdin.once('drain', ok));
}
cod.stdin.end(); await fim;
console.log(`subida: ${total} quadros (${(total / 30).toFixed(3)} s), nuvem no meio em ${(troca / 30).toFixed(2)} s`);
