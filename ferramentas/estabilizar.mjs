// Estabiliza o voo da portaria ao shopping (trecho saida-1). O VT passa ali a até 8x, e o balanço do drone vira tremida
// (até 25 px na vertical em 1080p; pedido do Samuel em 22/12/2026: "ele dá umas tremidinhas").
//
//   1. remapear: o trecho já na velocidade do site, em 4K a 30 qps, numa pasta de trabalho.
//   2. medir: vidstabdetect só na faixa de longe (onde o avanço do drone quase não desloca nada), quadro a quadro.
//   3. corrigir: o caminho da câmera é alisado (gaussiana) e a diferença é aplicada em cada quadro, com subpixel. A
//      correção e o zoom são zero no primeiro e no último quadro, que continuam iguais aos dos trechos vizinhos.
//      O logo do Grupo Guaratiba, gravado no canto, balançaria junto: ele é apagado antes e recolocado parado depois.
//
// Saída: docs/renders-novos/transicoes/saida-1-estavel.mp4 (4K, quase sem perda); ferramentas/videos.mjs usa esse
// arquivo no trecho saida-1. Uso (na pasta site/): node ferramentas/estabilizar.mjs <pasta de trabalho> [1] [2] [3]
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { preparar, remapear } from './videos.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const VT = resolve(aqui, '../../assets/videos/VT-MATA DA PRAIA.mp4');
const SAIDA = resolve(aqui, '../../docs/renders-novos/transicoes/saida-1-estavel.mp4');
const pasta = resolve(process.argv[2] || 'estabilizar-tmp');
const passos = process.argv.slice(3);
const faz = (n) => !passos.length || passos.includes(n);
mkdirSync(pasta, { recursive: true });
const L = 3840; const A = 2160;
const SIGMA = 14; // quadros
const LONGE = { x: 60, y: 60, l: 1500, a: 470 }; // em 1080p
const LOGO = { x: 3200, y: 80, l: 480, a: 220 }; // em 4K
const ff = (args, cwd = pasta) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { cwd, encoding: 'utf8', maxBuffer: 1e8 });
  if (r.status !== 0) throw new Error(r.stderr.slice(-600));
};

// O trecho original, com os tempos e as velocidades que o site usa.
export const ORIGEM = {
  de: '3:54.000', ate: '4:32.506',
  vel: [['3:54.000', 1.5], ['3:56.500', 8], ['4:25.500', 8], ['4:32.506', 1]],
  x: [['3:54.000', 560], ['4:32.506', 1990]],
};
const p = preparar(ORIGEM);
const r = remapear(p.vel);
const N = r.quadros;

if (faz('1')) {
  ff(['-hwaccel', 'auto', '-ss', String((p.q0 - 0.5) * p.Q), '-t', String((p.q1 - p.q0 + 1) * p.Q), '-i', VT, '-vf',
    `setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=12,setpts='(${r.expr})/TB',fps=30,trim=end_frame=${N},format=yuv420p`,
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', 'bruto.mp4']);
  console.log(`remapeado: ${N} quadros`);
}
if (faz('2')) {
  const corte = `scale=1920:1080:flags=area,crop=${LONGE.l}:${LONGE.a}:${LONGE.x}:${LONGE.y}`;
  ff(['-i', 'bruto.mp4', '-vf', `${corte},vidstabdetect=shakiness=10:accuracy=15:stepsize=4:mincontrast=0.2:result=m.trf`, '-f', 'null', '-']);
  ff(['-i', 'bruto.mp4', '-vf', `${corte},vidstabtransform=input=m.trf:debug=1`, '-f', 'null', '-']);
  console.log('medido');
}
// 4. medir2: mede o que sobrou no vídeo já estabilizado; rodar o 3 de novo soma essa sobra à correção.
if (faz('4')) {
  const p2 = join(pasta, 'sobra'); mkdirSync(p2, { recursive: true });
  const corte = `scale=1920:1080:flags=area,crop=${LONGE.l}:${LONGE.a}:${LONGE.x}:${LONGE.y}`;
  ff(['-i', SAIDA, '-vf', `${corte},vidstabdetect=shakiness=10:accuracy=15:stepsize=4:mincontrast=0.2:result=m.trf`, '-f', 'null', '-'], p2);
  ff(['-i', SAIDA, '-vf', `${corte},vidstabtransform=input=m.trf:debug=1`, '-f', 'null', '-'], p2);
  console.log('sobra medida');
}
if (faz('3')) {
  const ler = (f) => { const m = readFileSync(f, 'utf8').split('\n').filter((l) => /^\d/.test(l)).map((l) => l.trim().split(/\s+/).map(Number));
    while (m.length < N) m.unshift([0, 0, 0, 0, 0]); // o primeiro quadro não tem movimento
    return m.slice(-N); };
  const medidas = [join(pasta, 'global_motions.trf'), join(pasta, 'sobra', 'global_motions.trf')].filter(existsSync).map(ler);
  const soma = (mov, c) => { let s = 0; return mov.map((m, i) => (i ? s += m[c] : 0)); };
  // Gaussiana com as pontas refletidas em torno do valor da ponta (não puxa o começo nem o fim).
  const alisar = (v) => v.map((_, i) => {
    let w = 0; let t = 0;
    for (let k = -3 * SIGMA; k <= 3 * SIGMA; k += 1) {
      const j = i + k; const n = v.length - 1;
      const val = j < 0 ? 2 * v[0] - v[Math.min(n, -j)] : j > n ? 2 * v[n] - v[Math.max(0, 2 * n - j)] : v[j];
      const e = Math.exp((-k * k) / (2 * SIGMA * SIGMA)); w += e; t += e * val;
    }
    return t / w;
  });
  const suave = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
  const janela = (i) => suave(i / 12) * suave((N - 1 - i) / 12);
  const [cx, cy, ca] = [1, 2, 3].map((c) => medidas.map((mov) => { const v = soma(mov, c); const a = alisar(v); return v.map((x, i) => (c < 3 ? (x - a[i]) * (L / 1920) : a[i] - x) * janela(i)); }).reduce((p, q) => p.map((x, i) => x + q[i]))); // no vidstab, x e y vêm com o sinal da correção
  const centro = [(LONGE.x + LONGE.l / 2) * 2, (LONGE.y + LONGE.a / 2) * 2];
  // O zoom que cobre a borda em cada quadro, com envelope (máximo na vizinhança, depois alisado).
  const falta = cx.map((x, i) => Math.max(Math.abs(x) + Math.abs(ca[i]) * A, 0) / (L / 2) + 0);
  const faltaY = cy.map((y, i) => (Math.abs(y) + Math.abs(ca[i]) * L) / (A / 2));
  const pico = falta.map((f, i) => Math.max(...Array.from({ length: 41 }, (_, k) => { const j = Math.min(N - 1, Math.max(0, i + k - 20)); return Math.max(falta[j], faltaY[j]); })));
  const zoom = alisar(pico).map((z, i) => 1 + Math.max(z, falta[i], faltaY[i]) * suave(i / 14) * suave((N - 1 - i) / 14));
  console.log(`correção: x até ${Math.max(...cx.map(Math.abs)).toFixed(0)} px, y até ${Math.max(...cy.map(Math.abs)).toFixed(0)} px (4K); zoom até ${Math.max(...zoom).toFixed(3)}`);

  // O logo: branco parado. O mínimo de cada ponto ao longo do trecho mostra só ele; vira a transparência.
  const tamanho = (L * A * 3) / 2;
  const leitor = (saidaCb) => new Promise((ok, erro) => {
    const f = spawn(FFMPEG, ['-v', 'error', '-i', join(pasta, 'bruto.mp4'), '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
    (async () => {
      let q = Buffer.allocUnsafe(tamanho); let n = 0; let i = 0;
      for await (const c of f.stdout) {
        let o = 0;
        while (o < c.length) {
          const k = Math.min(tamanho - n, c.length - o);
          c.copy(q, n, o, o + k); n += k; o += k;
          if (n === tamanho) { await saidaCb(q, i); i += 1; n = 0; }
        }
      }
      ok(i);
    })().catch(erro);
  });
  const minimo = new Uint8Array(LOGO.l * LOGO.a).fill(255);
  const arqLogo = join(pasta, 'logo.gray');
  ff(['-i', 'bruto.mp4', '-vf', `crop=${LOGO.l}:${LOGO.a}:${LOGO.x}:${LOGO.y},format=gray`, '-f', 'rawvideo', arqLogo]);
  const g = readFileSync(arqLogo);
  for (let f = 0; f < g.length / minimo.length; f += 1) for (let k = 0; k < minimo.length; k += 1) minimo[k] = Math.min(minimo[k], g[f * minimo.length + k]);
  // O fundo de cada ponto é a abertura (mínimo e depois máximo da vizinhança): o céu claro não conta como logo.
  const filtro = (v, R, op) => {
    const h = new Uint8Array(v.length); const o = new Uint8Array(v.length);
    for (let y = 0; y < LOGO.a; y += 1) for (let x = 0; x < LOGO.l; x += 1) { let m = v[y * LOGO.l + x]; for (let k = Math.max(0, x - R); k <= Math.min(LOGO.l - 1, x + R); k += 1) m = op(m, v[y * LOGO.l + k]); h[y * LOGO.l + x] = m; }
    for (let y = 0; y < LOGO.a; y += 1) for (let x = 0; x < LOGO.l; x += 1) { let m = h[y * LOGO.l + x]; for (let k = Math.max(0, y - R); k <= Math.min(LOGO.a - 1, y + R); k += 1) m = op(m, h[k * LOGO.l + x]); o[y * LOGO.l + x] = m; }
    return o;
  };
  const fundo = filtro(filtro(minimo, 16, Math.min), 16, Math.max);
  const alfa = Float32Array.from(minimo, (v, k) => Math.min(1, Math.max(0, (v - fundo[k] - 14) / Math.max(30, 225 - fundo[k] - 14))));

  const cod = spawn(FFMPEG, ['-hide_banner', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${L}x${A}`, '-r', '30', '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fimCod = new Promise((ok, erro) => cod.on('close', (c) => (c ? erro(new Error(`ffmpeg ${c}`)) : ok())));

  // Apaga o logo só onde há traço dele (com 4 px de folga) e preenche com a média da vizinhança, da mais perto para
  // a mais longe (pirâmide): os traços são finos e o fundo ali passa rápido, então o remendo não aparece.
  const mascara = new Uint8Array(alfa.length);
  for (let y = 0; y < LOGO.a; y += 1) for (let x = 0; x < LOGO.l; x += 1) {
    let m = 0; for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) { const X = x + dx; const Y = y + dy; if (X >= 0 && Y >= 0 && X < LOGO.l && Y < LOGO.a) m = Math.max(m, alfa[Y * LOGO.l + X]); }
    mascara[y * LOGO.l + x] = m > 0.25 ? 1 : 0;
  }
  const meia = new Uint8Array(alfa.length / 4);
  for (let y = 0; y < LOGO.a / 2; y += 1) for (let x = 0; x < LOGO.l / 2; x += 1) { const k = 2 * y * LOGO.l + 2 * x; meia[y * (LOGO.l / 2) + x] = mascara[k] | mascara[k + 1] | mascara[k + LOGO.l] | mascara[k + LOGO.l + 1]; }
  spawnSync(FFMPEG, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${LOGO.l}x${LOGO.a}`, '-i', '-', join(pasta, 'mascara.png')], { input: Buffer.from(mascara.map((v) => v * 255)) });
  function preencher(q, base, passo, x0, y0, l, a, m) {
    const niveis = [{ l, a, v: new Float32Array(l * a), w: new Float32Array(l * a) }];
    for (let y = 0; y < a; y += 1) for (let x = 0; x < l; x += 1) { const k = y * l + x; niveis[0].w[k] = m[k] ? 0 : 1; niveis[0].v[k] = m[k] ? 0 : q[base + (y0 + y) * passo + x0 + x]; }
    while (Math.min(niveis.at(-1).l, niveis.at(-1).a) > 2) {
      const c = niveis.at(-1); const n = { l: (c.l + 1) >> 1, a: (c.a + 1) >> 1 }; n.v = new Float32Array(n.l * n.a); n.w = new Float32Array(n.l * n.a);
      for (let y = 0; y < c.a; y += 1) for (let x = 0; x < c.l; x += 1) { const k = y * c.l + x; const d = (y >> 1) * n.l + (x >> 1); n.v[d] += c.v[k] * c.w[k]; n.w[d] += c.w[k]; }
      for (let k = 0; k < n.v.length; k += 1) if (n.w[k]) { n.v[k] /= n.w[k]; n.w[k] = Math.min(1, n.w[k]); }
      niveis.push(n);
    }
    for (let i = niveis.length - 2; i >= 0; i -= 1) {
      const c = niveis[i]; const g = niveis[i + 1];
      for (let y = 0; y < c.a; y += 1) for (let x = 0; x < c.l; x += 1) {
        const k = y * c.l + x; if (c.w[k] >= 1) continue;
        const X = Math.min(g.l - 1, Math.max(0, x / 2 - 0.25)); const Y = Math.min(g.a - 1, Math.max(0, y / 2 - 0.25));
        const xi = Math.min(g.l - 2, X | 0); const yi = Math.min(g.a - 2, Y | 0); const fx = X - xi; const fy = Y - yi; const p = yi * g.l + xi;
        const z = (g.v[p] * (1 - fx) + g.v[p + 1] * fx) * (1 - fy) + (g.v[p + g.l] * (1 - fx) + g.v[p + g.l + 1] * fx) * fy;
        c.v[k] = c.v[k] * c.w[k] + z * (1 - c.w[k]); c.w[k] = 1;
      }
    }
    for (let y = 0; y < a; y += 1) for (let x = 0; x < l; x += 1) { const k = y * l + x; if (m[k]) q[base + (y0 + y) * passo + x0 + x] = niveis[0].v[k]; }
  }
  function apagar(q) {
    preencher(q, 0, L, LOGO.x, LOGO.y, LOGO.l, LOGO.a, mascara);
    for (const base of [L * A, (L * A * 5) / 4]) preencher(q, base, L / 2, LOGO.x / 2, LOGO.y / 2, LOGO.l / 2, LOGO.a / 2, meia);
  }
  const sai = Buffer.allocUnsafe(tamanho);
  // Leva um plano pelo inverso da correção (bilinear no 4K; o site usa em 1080p, então não perde nitidez).
  function levar(q, base, l, a, k, i) {
    const z = 1 / zoom[i]; const co = Math.cos(-ca[i]) * z; const si = Math.sin(-ca[i]) * z;
    const ox = L / 2 / k; const oy = A / 2 / k; const tx = cx[i] / k; const ty = cy[i] / k;
    const gx = centro[0] / k; const gy = centro[1] / k;
    for (let y = 0; y < a; y += 1) {
      // zoom em volta do meio do quadro; giro em volta do meio da faixa medida
      let X = gx + co * (0 - ox + (ox - gx - tx) * zoom[i]) - si * (y - oy + (oy - gy - ty) * zoom[i]);
      let Y = gy + si * (0 - ox + (ox - gx - tx) * zoom[i]) + co * (y - oy + (oy - gy - ty) * zoom[i]);
      let o = base + y * l;
      for (let x = 0; x < l; x += 1, X += co, Y += si, o += 1) {
        const xx = X < 0 ? 0 : X > l - 1.001 ? l - 1.001 : X; const yy = Y < 0 ? 0 : Y > a - 1.001 ? a - 1.001 : Y;
        const xi = xx | 0; const yi = yy | 0; const fx = xx - xi; const fy = yy - yi; const s = base + yi * l + xi;
        const t = q[s] + (q[s + 1] - q[s]) * fx; const b = q[s + l] + (q[s + l + 1] - q[s + l]) * fx;
        sai[o] = t + (b - t) * fy + 0.5;
      }
    }
  }
  const feitos = await leitor(async (q, i) => {
    const parado = i === 0 || i === N - 1;
    if (parado) q.copy(sai);
    else {
      apagar(q);
      levar(q, 0, L, A, 1, i);
      levar(q, L * A, L / 2, A / 2, 2, i);
      levar(q, (L * A * 5) / 4, L / 2, A / 2, 2, i);
      for (let y = 0; y < LOGO.a; y += 1) for (let x = 0; x < LOGO.l; x += 1) {
        const m = alfa[y * LOGO.l + x]; if (!m) continue;
        const o = (LOGO.y + y) * L + LOGO.x + x; sai[o] += (235 - sai[o]) * m;
        if (!(x & 1) && !(y & 1)) for (const base of [L * A, (L * A * 5) / 4]) { const c = base + ((LOGO.y + y) >> 1) * (L / 2) + ((LOGO.x + x) >> 1); sai[c] += (128 - sai[c]) * m; }
      }
    }
    if (!cod.stdin.write(Buffer.from(sai))) await new Promise((ok) => cod.stdin.once('drain', ok));
  });
  cod.stdin.end();
  await fimCod;
  console.log(`estabilizado: ${feitos} quadros em ${SAIDA}`, existsSync(SAIDA));
}
