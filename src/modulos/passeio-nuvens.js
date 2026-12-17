/*
  passeio-nuvens.js · Mata da Praia · a descida pelas nuvens do passeio (OFFSET studio, 16/12/2026)
  Feito a partir do estudo de nuvens (canvas 2D, sem WebGL): as nuvens são pintadas uma vez em sprites
  e, a cada quadro, só carimbadas. Nada é alocado por quadro. A pintura roda em pedaços (um sprite por
  tarefa), para não travar a página ao carregar; quando termina, "pronto" resolve e as nuvens entram com
  um fade (antes disso, só o branco aparece).

  Câmera: um drone olhando reto para baixo. O chão (a Prévia 1) fica na altura 0 e a câmera desce da
  altura 1 até "alturaFinal", indo em direção ao "alvo" (a rotatória da portaria). Um ponto na altura z
  aparece com escala 1 / (h - z): a nuvem, mais perto da câmera que o chão, cresce mais rápido que ele e
  foge do centro (paralaxe). O passeio guia a câmera do chão pela mesma conta (camera(p).centro e
  .escala), então chão, nuvens e sombras andam juntos até o pico, quando o branco cobre a tela e a
  filmagem da portaria entra por baixo. Do pico a 1, as nuvens abrem um furo do meio para fora.

  Uso (em passeio.js):
    const nuvens = criarNuvens(canvas, { alvo: { x, y } });
    nuvens.apontar({ inicio: { x, y }, zoomInicio });   // de onde a câmera parte (o enquadramento do alto)
    nuvens.desenhar(p, performance.now() / 1000);       // p: 0 no alto, nuvens.pico tudo branco, 1 abertas
*/

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dobrar = (v, inicio, largura) => inicio + (((v - inicio) % largura) + largura) % largura;
const cssCor = c => `rgb(${c[0]},${c[1]},${c[2]})`;

function novaTela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// sorteio com semente (mulberry32): as mesmas nuvens em toda visita
function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ruído de valor em grade 256 (barato; usado só na pintura dos sprites)
function criarRuido(rnd) {
  const perm = new Uint8Array(512), val = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; val[i] = rnd(); }
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, k = perm[i]; perm[i] = perm[j]; perm[j] = k; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  return (x, y) => {
    const xf = Math.floor(x), yf = Math.floor(y);
    let u = x - xf, v = y - yf;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const X = xf & 255, Y = yf & 255, A = perm[X] + Y, B = perm[X + 1] + Y;
    const a = val[perm[A]], b = val[perm[B]], c = val[perm[A + 1]], d = val[perm[B + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/* ---------- pintura de um cúmulo visto de cima (uma vez só, num canvas fora da tela) ----------
   1. forma: um cacho de domos (meias esferas achatadas) em quatro gerações: 2 ou 3 grandes no
      corpo e, depois, médios, pequenos e miúdos nascendo na borda e em cima dos anteriores. É a
      couve-flor do cúmulo. Cada domo novo nasce enterrado no que já existe (a base dele é a
      altura mais baixa embaixo dele), então a união nunca tem degrau, só vincos macios.
   2. luz: a normal do relevo contra o sol, com luz "enrolada" (o lado da sombra fica azulado,
      nunca cinza-chumbo), a sombra que cada bolota joga na vizinha e um pouco de escuro nos vincos.
   3. borda: a transparência segue a espessura (a borda fina deixa ver o chão) e é desfiada por
      um ruído; um halo leve em volta tira o recorte de tesoura.
   Devolve o sprite da nuvem e duas silhuetas borradas e pequenas: a escura (sombra no chão) e a
   branca (a nuvem ainda se formando, sem detalhe). */
const ACHATAR = .75; // altura de cada domo em relação ao raio (1 = meia esfera)

function caixaBorrar(src, N, raio, passes) { // borrão de caixa separável (soma corrida), in-place
  const tmp = new Float32Array(N * N), w = 2 * raio + 1;
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < N; j++) { // horizontal: src -> tmp
      const l = j * N; let s = 0;
      for (let i = -raio; i <= raio; i++) s += src[l + limitar(i, 0, N - 1)];
      for (let i = 0; i < N; i++) {
        tmp[l + i] = s / w;
        s += src[l + Math.min(N - 1, i + raio + 1)] - src[l + Math.max(0, i - raio)];
      }
    }
    for (let i = 0; i < N; i++) { // vertical: tmp -> src
      let s = 0;
      for (let j = -raio; j <= raio; j++) s += tmp[limitar(j, 0, N - 1) * N + i];
      for (let j = 0; j < N; j++) {
        src[j * N + i] = s / w;
        s += tmp[Math.min(N - 1, j + raio + 1) * N + i] - tmp[Math.max(0, j - raio) * N + i];
      }
    }
  }
  return src;
}

function pintarNuvem(N, rnd, ruido, luz, cores) {
  // 1. o cacho de domos
  const domos = [];
  const alturaEm = (x, y) => {
    let h = 0;
    for (let i = 0; i < domos.length; i++) {
      const d = domos[i], dx = x - d.x, dy = y - d.y, q = d.r * d.r - dx * dx - dy * dy;
      if (q > 0) { const v = d.b + ACHATAR * Math.sqrt(q); if (v > h) h = v; }
    }
    return h;
  };
  const baseEm = (x, y, r) => { // a altura mais baixa embaixo do domo (centro e 8 pontos da borda)
    let m = alturaEm(x, y);
    for (let i = 0; i < 8 && m > 0; i++) { const a = (i * TAU) / 8; m = Math.min(m, alturaEm(x + Math.cos(a) * r, y + Math.sin(a) * r)); }
    return m;
  };
  const eixo = rnd() * TAU, ex = Math.cos(eixo), ey = Math.sin(eixo);
  const nCorpo = 2 + ((rnd() * 3) | 0), passo = .09 + rnd() * .05, curva = (rnd() - .5) * .12;
  for (let i = 0; i < nCorpo; i++) {
    const t = (i - (nCorpo - 1) / 2) * passo;
    domos.push({ x: ex * t - ey * curva * (t * t) * 30 + (rnd() - .5) * .04, y: ey * t + ex * curva * (t * t) * 30 + (rnd() - .5) * .04, r: .13 + rnd() * .06, b: 0 });
  }
  // [quantos, raio mínimo, raio máximo, chance de nascer na borda (senão nasce em cima), distância máxima do pai]
  for (const [n, r0, r1, pBorda, longe] of [[8, .07, .1, .8, 1.2], [24, .042, .06, .66, 1.12], [56, .024, .036, .6, 1.08], [80, .013, .02, .6, 1.05]]) {
    const pais = domos.slice();
    for (let feitos = 0, tent = 0; feitos < n && tent < n * 12; tent++) {
      const pai = pais[(rnd() * pais.length) | 0], r = r0 + rnd() * (r1 - r0), a = rnd() * TAU;
      const naBorda = rnd() < pBorda, dist = naBorda ? pai.r * (.8 + rnd() * (longe - .8)) : pai.r * Math.sqrt(rnd()) * .5;
      const x = pai.x + Math.cos(a) * dist, y = pai.y + Math.sin(a) * dist;
      if (Math.abs(x) + r > .44 || Math.abs(y) + r > .44) continue;
      domos.push({ x, y, r, b: Math.max(0, baseEm(x, y, r) - .002) });
      feitos++;
    }
  }

  // 2. relevo: união macia dos domos (vinco arredondado onde um encontra o outro), num espaço
  //    entortado por um ruído lento: os domos deixam de ser círculos perfeitos (nada de bolha)
  const NN = N * N, H = new Float32Array(NN), K = .01, WX = new Float32Array(NN), WY = new Float32Array(NN);
  const torcer = .055, wx0 = rnd() * 200, wy0 = rnd() * 200;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i / N, y = j / N;
    WX[k] = x - .5 + (ruido(x * 4.5 + wx0, y * 4.5 + wy0) - .5) * torcer + (ruido(x * 12 + wy0, y * 12 + wx0) - .5) * torcer * .45;
    WY[k] = y - .5 + (ruido(x * 4.5 + wy0 + 17, y * 4.5 + wx0 + 5) - .5) * torcer + (ruido(x * 12 + wx0 + 3, y * 12 + wy0 + 9) - .5) * torcer * .45;
  }
  const folga = Math.ceil(torcer * .75 * N) + 1;
  for (const d of domos) {
    const cx = (d.x + .5) * N, cy = (d.y + .5) * N, rp = d.r * N + folga, r2 = d.r * d.r;
    const i0 = Math.max(0, Math.floor(cx - rp)), i1 = Math.min(N - 1, Math.ceil(cx + rp));
    const j0 = Math.max(0, Math.floor(cy - rp)), j1 = Math.min(N - 1, Math.ceil(cy + rp));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0, k = j * N + i0; i <= i1; i++, k++) {
        const dx = WX[k] - d.x, dy = WY[k] - d.y, q = r2 - dx * dx - dy * dy;
        if (q <= 0) continue;
        const h = d.b + ACHATAR * Math.sqrt(q), a = H[k];
        if (a <= 0) { H[k] = h; continue; }
        const t = K - Math.abs(a - h);
        H[k] = (a > h ? a : h) + (t > 0 ? (t * t) / (4 * K) : 0);
      }
    }
  }
  // o relevo médio em volta (para achar os vincos) e o ruído que desfia a borda
  const Hm = caixaBorrar(H.slice(), N, Math.max(2, Math.round(N * .022)), 2);
  // o relevo da luz é um pouco borrado: as bolotas miúdas ficam macias (sem cara de espuma)
  const Hl = caixaBorrar(H.slice(), N, Math.max(1, Math.round(N * .007)), 2);
  const ox = rnd() * 200, oy = rnd() * 200, E = new Float32Array(NN);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i / N, y = j / N;
    E[k] = ruido(x * 11 + ox, y * 11 + oy) * .6 + ruido(x * 27 + oy, y * 27 + ox) * .4;
  }

  // 3. luz e transparência
  const ce = Math.cos(luz.elev), lx = luz.x * ce, ly = luz.y * ce, lz = Math.sin(luz.elev), subida = Math.tan(luz.elev) / N;
  const o = Math.max(1, Math.round(N / 128)), inv = N / (2 * o); // diferença de 2 a 3 px: sombreado macio
  const passo2 = Math.max(1, N / 96), nPassos = 9;
  const A = new Float32Array(NN), V = new Float32Array(NN);
  for (let j = o; j < N - o; j++) {
    for (let i = o, k = j * N + o; i < N - o; i++, k++) {
      const h = H[k];
      if (h <= 0) continue;
      const gx = (Hl[k + o] - Hl[k - o]) * inv, gy = (Hl[k + o * N] - Hl[k - o * N]) * inv;
      const lam = (lz - gx * lx - gy * ly) / Math.sqrt(gx * gx + gy * gy + 1);
      const difusa = limitar((lam + .2) / 1.2, 0, 1);
      // sombra própria: anda em direção ao sol e vê se algum domo passa por cima do raio
      let ocl = 0;
      for (let m = 1; m <= nPassos; m++) {
        const s = m * passo2, xi = (i + luz.x * s) | 0, yj = (j + luz.y * s) | 0;
        if (xi < 0 || yj < 0 || xi >= N || yj >= N) break;
        const exc = H[yj * N + xi] - (h + s * subida);
        if (exc > ocl) ocl = exc;
      }
      const sombra = 1 - .75 * suave(0, .022, ocl);
      const vinco = 1 - .35 * suave(0, .016, Hm[k] - h);
      V[k] = limitar((.14 + .86 * difusa * sombra) * vinco, 0, 1);
      A[k] = suave(0, .065, h + (E[k] - .5) * .05);
    }
  }
  // halo: a silhueta borrada, bem leve e desfiada, em volta da nuvem (tira o recorte duro)
  const Ab = caixaBorrar(A.slice(), N, Math.max(2, Math.round(N * .028)), 2);
  const tela = novaTela(N, N), g = tela.getContext('2d'), img = g.createImageData(N, N), px = img.data;
  const L0 = cores.sombra, L1 = cores.luz;
  for (let k = 0; k < NN; k++) {
    const halo = Ab[k] * .55 * suave(.25, .75, E[k]);
    const a = Math.max(A[k], halo);
    if (a <= .004) continue;
    const v = A[k] >= halo ? V[k] : .62 + .2 * V[k];
    const p = k * 4;
    px[p] = L0[0] + (L1[0] - L0[0]) * v;
    px[p + 1] = L0[1] + (L1[1] - L0[1]) * v;
    px[p + 2] = L0[2] + (L1[2] - L0[2]) * v;
    px[p + 3] = 255 * a;
  }
  g.putImageData(img, 0, 0);

  // silhuetas: a forma reduzida para 1/5 e borrada (o resto do borrão vem de graça ao ampliar)
  const M = Math.max(24, Math.round(N / 5)), f = N / M, S = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    let s = 0, c = 0;
    for (let y = Math.floor(j * f); y < Math.floor((j + 1) * f); y++) for (let x = Math.floor(i * f); x < Math.floor((i + 1) * f); x++) { s += A[y * N + x]; c++; }
    S[j * M + i] = s / c;
  }
  caixaBorrar(S, M, 1, 2);
  const silhueta = cor => {
    const c = novaTela(M, M), gc = c.getContext('2d'), id = gc.createImageData(M, M), q = id.data;
    for (let k = 0; k < M * M; k++) { q[k * 4] = cor[0]; q[k * 4 + 1] = cor[1]; q[k * 4 + 2] = cor[2]; q[k * 4 + 3] = 255 * suave(.05, .55, S[k]); }
    gc.putImageData(id, 0, 0);
    return c;
  };
  return { img: tela, sombra: silhueta(cores.chao), branca: silhueta(cores.veu) };
}

// névoa: branco com transparência variando devagar (o "dentro da nuvem"); bordas somem
function pintarNevoa(M, rnd, ruido, cores) {
  const tela = novaTela(M, M), g = tela.getContext('2d'), img = g.createImageData(M, M), px = img.data;
  const ox = rnd() * 200, oy = rnd() * 200;
  for (let j = 0, o = 0; j < M; j++) {
    for (let i = 0; i < M; i++, o += 4) {
      const x = i / M, y = j / M;
      const n = ruido(x * 3 + ox, y * 3 + oy) * .55 + ruido(x * 7 + oy, y * 7 + ox) * .3 + ruido(x * 15 + 5, y * 15 + 9) * .15;
      const t = suave(.28, .74, n), borda = suave(0, .2, Math.min(x, 1 - x, y, 1 - y));
      px[o] = lerp(cores.nevoa[0], cores.veu[0], t);
      px[o + 1] = lerp(cores.nevoa[1], cores.veu[1], t);
      px[o + 2] = lerp(cores.nevoa[2], cores.veu[2], t);
      px[o + 3] = 255 * (.25 + .75 * t) * borda;
    }
  }
  g.putImageData(img, 0, 0);
  return tela;
}

export function criarNuvens(canvas, opcoes = {}) {
  const O = {
    semente: 1216,
    pico: .72,          // progresso em que o branco cobre a tela inteira: trocar a Prévia 1 pelo vídeo aqui
    alturaFinal: .3,    // altura da câmera em p = 1 (o chão chega a 1 / 0,3 = 3,3x)
    densidade: 1,       // multiplica a quantidade de nuvens soltas e da camada
    forcaSombra: .3,    // transparência máxima da sombra das nuvens no chão
    orcamento: 900000,  // pixels máximos da camada (em tela grande a resolução cai; nuvem é macia)
    variantes: 6,       // quantos sprites diferentes
    tamanhoSprite: 'auto', // 224 px; 288 px em tela grande (TV, iPad), onde as nuvens ficam bem maiores que o sprite
    entrada: .8,        // segundos do fade das nuvens quando a pintura termina (0 = aparecem de uma vez)
    reduzido: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    ...opcoes,
  };
  const img = { largura: 1536, altura: 2752, ...opcoes.imagem };        // tamanho do chão (Prévia 1)
  let inicio = { x: .5, y: .5, ...opcoes.inicio };                    // de onde a câmera parte, em fração da imagem
  let alvo = { x: .743, y: .880, ...opcoes.alvo };                    // a rotatória da portaria na Prévia 1
  const sol = { x: .55, y: -.83, elevacao: 64, ...opcoes.sol };         // as árvores da Prévia 1 fazem sombra para baixo e à esquerda
  const vento = { x: 1, y: .2, velocidade: .012, ...opcoes.vento };     // velocidade em telas (lado menor) por segundo, no chão
  const cores = {
    luz: [255, 251, 244],     // branco quente de dia
    sombra: [168, 184, 207],  // o lado das bolotas contra o sol (azulado, nunca cinza-chumbo)
    veu: [246, 244, 238],     // o branco da travessia
    nevoa: [211, 220, 232],   // as manchas mais frias dentro do branco
    chao: [10, 28, 30],       // cor da sombra das nuvens no chão
    ...opcoes.cores,
  };
  const corVeu = cssCor(cores.veu);

  const ctx = canvas.getContext('2d');
  const veu = novaTela(1, 1), vctx = veu.getContext('2d'); // o branco é montado em 1/3 da resolução (é macio; custa 1/9)

  // direção do sol (no plano da imagem) e deslocamento da sombra por unidade de altura
  const sl = Math.hypot(sol.x, sol.y) || 1, sx = sol.x / sl, sy = sol.y / sl;
  const recuo = .866 / Math.tan((sol.elevacao * Math.PI) / 180);
  const somX = -sx * recuo, somY = -sy * recuo;
  const ventoL = Math.hypot(vento.x, vento.y) || 1, vx = vento.x / ventoL, vy = vento.y / ventoL;
  const luzSprite = { x: sx, y: sy, elev: (38 * Math.PI) / 180 }; // sol mais baixo que o real nos sprites: mais volume

  const sprites = [];
  let nevoa = [], prontoEm = 0, tempoGeracao = 0, maiorTarefa = 0;
  // o furo que abre o branco é apagado com as silhuetas borradas das nuvens (destination-out): borda macia e em gomos, nunca um círculo
  const borrachas = [{ a: 0, d: 0, s: .95, sp: 0 }];
  { const r = sorteio(O.semente + 99); for (let i = 0; i < 6; i++) borrachas.push({ a: (i / 6) * TAU + (r() - .5) * .7, d: .42 + r() * .2, s: .6 + r() * .3, sp: (i + 1) % O.variantes }); }

  // altura da câmera: desce em ritmo exponencial (zoom constante) e passa pela camada no pico
  const hFim = O.alturaFinal, hPico = .47;
  const expo = Math.log(Math.log(hPico) / Math.log(hFim)) / Math.log(O.pico);
  const altura = p => (O.reduzido ? 1 : Math.pow(hFim, Math.pow(p, expo)));
  const progressoNaAltura = z => limitar(Math.pow(Math.log(z) / Math.log(hFim), 1 / expo), 0, 1);

  let W = 1, H = 1, S = 1, escala = 1, cw = 1, ch = 1, vkx = 1, vky = 1, k0 = 1, L = 1, g0x = 0, g0y = 0, Tx = 0, Ty = 0;
  let fatias = [], campo = { x0: 0, y0: 0, w: 1, h: 1 }, destruido = false;

  // câmera no chão: aproxima do alvo sem nunca mostrar fora da imagem; depois do pico só desce
  // (sem andar de lado), para o branco abrir bem no meio da tela
  function cameraEm(p) {
    const h = altura(p), k = k0 / h, pp = Math.min(p, O.pico), kk = k0 / altura(pp), m = O.reduzido ? 0 : suave(0, O.pico, pp);
    const hx = W / 2 / kk, hy = H / 2 / kk;
    const gx = limitar(lerp(g0x, Tx, m), hx, img.largura - hx), gy = limitar(lerp(g0y, Ty, m), hy, img.altura - hy);
    return { h, k, gx, gy };
  }

  // quanto o branco cobre a tela (0 a 1): sobe na entrada da camada, fecha no pico e abre logo depois
  function cobertura(p) {
    p = limitar(+p || 0, 0, 1);
    const pc = O.pico;
    if (O.reduzido) return Math.min(suave(pc - .25, pc - .02, p), 1 - suave(pc + .02, pc + .25, p));
    return Math.min(suave(pc - .17, pc - .015, p), 1 - suave(pc + .03, pc + .13, p));
  }

  // o transform do chão (a Prévia 1 em tamanho natural, transform-origin 0 0) para a mesma câmera
  function camera(p) {
    const c = cameraEm(limitar(+p || 0, 0, 1)), x = W / 2 - c.gx * c.k, y = H / 2 - c.gy * c.k;
    return { escala: c.k, zoom: c.k / k0, x, y, centro: [c.gx, c.gy], transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${c.k.toFixed(5)})` };
  }

  // cada nuvem tem duas fatias: a base, larga, e o topo, menor e mais perto da câmera (a paralaxe entre elas dá volume)
  function nuvem(rnd, x, y, z, r, tipo) {
    const n = O.variantes, sp = (rnd() * n) | 0, a = tipo.a || 1;
    const base = { x, y, z, r, sp, asp: .8 + rnd() * .35, a, solta: !!tipo.solta, anel: !!tipo.anel, camada: !!tipo.camada, sombra: true, fase: rnd() * TAU };
    fatias.push(base);
    const ang = rnd() * TAU, off = r * (.1 + rnd() * .25);
    fatias.push({ ...base, x: x + Math.cos(ang) * off, y: y + Math.sin(ang) * off, z: z + .016 + rnd() * .014, r: r * (.5 + rnd() * .22),
      sp: (sp + 1 + ((rnd() * (n - 1)) | 0)) % n, asp: .85 + rnd() * .3, a: a * .95, sombra: false });
  }

  function montarCena() {
    const rnd = sorteio(O.semente);
    fatias = [];
    const cP = cameraEm(O.pico);
    const gpx = (cP.gx - g0x) / L, gpy = (cP.gy - g0y) / L; // onde a câmera está no pico, em telas
    // nuvens soltas: espalhadas por tudo o que a câmera vê da largada ao pico
    const zMin = .36, zMax = .52, mx = (W / 2 / S) * (1 - zMin) + .3, my = (H / 2 / S) * (1 - zMin) + .3;
    campo = { x0: Math.min(0, gpx) - mx, y0: Math.min(0, gpy) - my, w: Math.abs(gpx) + 2 * mx, h: Math.abs(gpy) + 2 * my };
    // "melhor candidato": de 10 pontos sorteados fica o mais longe das nuvens já postas (sem fila nem buraco);
    // a distância dá a volta no campo, porque o vento leva as nuvens de uma borda para a outra
    const nS = Math.max(3, Math.round(campo.w * campo.h * 5.5 * O.densidade)), pts = [];
    for (let i = 0; i < nS; i++) {
      let melhor = null, folga = -1;
      for (let c = 0; c < 10; c++) {
        const x = campo.x0 + rnd() * campo.w, y = campo.y0 + rnd() * campo.h;
        let m = Infinity;
        for (const q of pts) {
          let dx = Math.abs(x - q.x), dy = Math.abs(y - q.y);
          dx = Math.min(dx, campo.w - dx); dy = Math.min(dy, campo.h - dy);
          m = Math.min(m, dx * dx + dy * dy);
        }
        if (m > folga) { folga = m; melhor = { x, y }; }
      }
      pts.push(melhor);
      const z = lerp(zMin, zMax, rnd()), r = .06 + Math.pow(rnd(), 1.15) * .12;
      nuvem(rnd, melhor.x, melhor.y, z, r, { solta: true });
      if (r > .11 && rnd() < .6) { // nuvem grande puxa uma pequena ao lado: o céu fica em grupos, não em confete
        const a = rnd() * TAU, d = r * (1.15 + rnd() * .5);
        nuvem(rnd, melhor.x + Math.cos(a) * d, melhor.y + Math.sin(a) * d, z + (rnd() - .5) * .02, r * (.3 + rnd() * .2), { solta: true });
      }
    }
    if (!O.reduzido) {
      // a camada da travessia: grandes, no caminho da descida e em volta dele
      const nC = Math.round(12 * O.densidade);
      for (let i = 0; i < nC; i++) {
        const z = lerp(hPico + .05, hPico - .04, (i + rnd()) / nC), c = cameraEm(progressoNaAltura(z));
        const r = .16 + rnd() * .14, ang = rnd() * TAU, dist = i % 3 === 0 ? rnd() * r * .4 : r * (.45 + rnd() * .65);
        nuvem(rnd, (c.gx - g0x) / L + Math.cos(ang) * dist, (c.gy - g0y) / L + Math.sin(ang) * dist, z, r, { camada: true });
      }
      // o anel de baixo: com um vazio no meio, é ele que "abre" sobre a portaria depois do branco
      const nA = 7, fx = gpx, fy = gpy, a0 = rnd() * TAU;
      for (let i = 0; i < nA; i++) {
        const r = .15 + rnd() * .07, ang = a0 + ((i + (rnd() - .5) * .5) * TAU) / nA, dist = r * (1.1 + rnd() * .35), z = .2 + rnd() * .05;
        nuvem(rnd, fx + Math.cos(ang) * dist, fy + Math.sin(ang) * dist, z, r, { anel: true, a: .92 });
      }
    }
    fatias.sort((a, b) => b.z - a.z); // de cima para baixo: desenho com destination-over (a de cima por cima)
  }

  function redimensionar() {
    if (destruido) return;
    W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    S = Math.min(W, H);
    escala = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(O.orcamento / (W * H)));
    cw = Math.max(1, Math.round(W * escala)); ch = Math.max(1, Math.round(H * escala));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    veu.width = Math.max(1, Math.round(cw / 3)); veu.height = Math.max(1, Math.round(ch / 3));
    vkx = veu.width / W; vky = veu.height / H;
    k0 = Math.max(W / img.largura, H / img.altura) * (O.zoomInicio || 1); // a Prévia 1 cobrindo a tela no começo
    L = S / k0;                                       // pixels da imagem por "tela" (lado menor)
    const hx = W / 2 / k0, hy = H / 2 / k0;
    g0x = limitar(inicio.x * img.largura, hx, img.largura - hx); g0y = limitar(inicio.y * img.altura, hy, img.altura - hy);
    Tx = alvo.x * img.largura; Ty = alvo.y * img.altura;
    montarCena();
  }

  // o branco da travessia, montado no canvas pequeno, em camadas:
  //   1. branco liso só no fim da subida, para fechar o que faltar (cobertura total no pico);
  //   2. névoa com textura (manchas azuladas que crescem: a câmera passa por dentro);
  //   3. dois cúmulos enormes atravessando (o sombreado deles dá volume ao branco, nada de tela lisa);
  //   4. o furo: primeiro o branco afina, depois abre do meio para fora, apagado com as silhuetas
  //      borradas das nuvens (borda macia, em gomos).
  // Devolve true quando o branco está fechado (então nada por trás dele precisa ser desenhado).
  function desenharVeu(p, t, cov) {
    const g = vctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, veu.width, veu.height);
    g.setTransform(vkx, 0, 0, vky, 0, 0); // daqui em diante, em px de CSS
    const liso = suave(.7, 1, cov);
    if (liso > 0) { g.globalAlpha = liso; g.fillStyle = corVeu; g.fillRect(0, 0, W, H); }
    const base = Math.max(W, H) * 1.45, avanco = Math.max(0, p - (O.pico - .16));
    for (let i = 0; i < 2; i++) {
      const lado = base * (i ? 1.9 : 1.15) * (1 + avanco * (i ? 5 : 3));
      const dx = Math.sin(t * .031 + i * 2.1) * W * .025, dy = Math.cos(t * .027 + i) * H * .02;
      g.globalAlpha = cov * (i ? .7 : 1);
      g.drawImage(nevoa[i], W / 2 - lado / 2 + dx, H / 2 - lado / 2 + dy, lado, lado);
    }
    for (let i = 0; i < 2; i++) { // volumes: crescem e escorregam para fora, cada um para um lado
      const k = 1 + avanco * (i ? 9 : 6), lado = S * (i ? 2.6 : 2) * k, ang = i ? 2.4 : -.7;
      const px = W / 2 + Math.cos(ang) * S * .22 * k, py = H / 2 + Math.sin(ang) * S * .22 * k;
      g.globalAlpha = cov * .55;
      g.drawImage(sprites[i % sprites.length].img, px - lado / 2, py - lado / 2, lado, lado);
    }
    const ab = suave(O.pico + .004, O.pico + .12, p);
    if (ab > 0) { // o raio acelera como numa perspectiva: começa devagar no meio e sai voando pelas bordas
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = suave(0, .35, ab); // primeiro o branco afina, depois abre (nada de furo de agulha)
      const rb = Math.hypot(W, H) * (.12 + .72 * Math.pow(ab, 1.3));
      for (const b of borrachas) {
        const lado = rb * b.s * 2.4, x = W / 2 + Math.cos(b.a) * rb * b.d, y = H / 2 + Math.sin(b.a) * rb * b.d;
        g.drawImage(sprites[b.sp].sombra, x - lado / 2, y - lado / 2, lado, lado);
      }
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
    return liso > .999 && ab <= 0;
  }

  function desenhar(progresso, tempo = 0) {
    if (destruido || W < 2 || H < 2) return;
    const p = limitar(+progresso || 0, 0, 1), t = O.reduzido ? 0 : +tempo || 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cw, ch);
    const cov = cobertura(p), ok = prontoEm > 0;

    // 1) o branco primeiro, no canvas vazio (o furo só apaga o branco)
    let fechado = false;
    if (cov > .003) {
      if (O.reduzido || !ok) { ctx.globalAlpha = cov; ctx.fillStyle = corVeu; ctx.fillRect(0, 0, cw, ch); fechado = cov > .999; }
      else { fechado = desenharVeu(p, t, cov); ctx.globalAlpha = 1; ctx.drawImage(veu, 0, 0, cw, ch); }
    }
    ctx.globalAlpha = 1;
    if (fechado || !ok) return; // branco fechado (ou pintura ainda rodando): nada por trás aparece

    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    const cam = cameraEm(p), h = cam.h, Gx = (cam.gx - g0x) / L, Gy = (cam.gy - g0y) / L;
    const cx = W / 2, cy = H / 2, der = t * vento.velocidade, dvx = vx * der, dvy = vy * der;
    const entradaK = O.entrada > 0 ? suave(0, O.entrada * 1000, performance.now() - prontoEm) : 1;
    const fimK = (1 - suave(.9, 1, p)) * entradaK;                    // no fim não sobra nuvem
    const anelK = suave(O.pico - .05, O.pico - .01, p);                // o anel nasce escondido pelo branco
    const somemK = O.reduzido ? 1 - suave(.08, O.pico - .12, p) : 1;  // movimento reduzido: as nuvens só esmaecem

    // 2) nuvens por TRÁS do branco (destination-over), da mais alta (mais perto) para a mais baixa
    ctx.globalCompositeOperation = 'destination-over';
    for (let i = 0; i < fatias.length; i++) {
      const f = fatias[i], d = h - f.z;
      if (d <= .004) continue; // a câmera já passou por ela
      let x = f.x, y = f.y;
      if (f.solta) { x = dobrar(x + dvx, campo.x0, campo.w); y = dobrar(y + dvy, campo.y0, campo.h); }
      else { x += Math.sin(t * .05 + f.fase) * .012; y += Math.cos(t * .043 + f.fase) * .012; } // a camada só respira
      // perto da câmera a nuvem passa e some (senão vira um borrão do tamanho da tela)
      const a = f.a * (1 - suave(2.4, 4.6, f.r / d)) * fimK * somemK * (f.anel ? anelK : 1);
      // a camada da travessia se forma com a aproximação (a vista de cima começa limpa): primeiro uma
      // névoa branca sem detalhe, depois a nuvem com relevo por cima (meio transparente, o relevo vira mancha)
      const forma = f.camada ? 1 - suave(.16, .3, d) : 1, detalhe = f.camada ? suave(.45, 1, forma) : 1;
      if (a * forma < .008) continue;
      const s = S / d, R = f.r * s, Ry = R * f.asp, px = cx + (x - Gx) * s, py = cy + (y - Gy) * s;
      if (px + R < 0 || px - R > W || py + Ry < 0 || py - Ry > H) continue;
      if (detalhe > .008) { ctx.globalAlpha = a * detalhe; ctx.drawImage(sprites[f.sp].img, px - R, py - Ry, 2 * R, 2 * Ry); }
      const branca = f.camada ? Math.min(1, forma * 2.2) * (1 - detalhe) * .8 : 0;
      if (branca > .008) { ctx.globalAlpha = a * branca; ctx.drawImage(sprites[f.sp].branca, px - R, py - Ry, 2 * R, 2 * Ry); }
    }

    // 3) sombras no chão, atrás de tudo: na escala do chão (menores que as nuvens) e deslocadas pelo sol
    const sombraK = O.forcaSombra * (1 - suave(.3, O.pico - .04, p)) * somemK * (1 - cov) * entradaK;
    if (sombraK > .004) {
      const sg = S / h;
      for (let i = 0; i < fatias.length; i++) {
        const f = fatias[i];
        if (!f.sombra || f.anel) continue;
        let x = f.x, y = f.y;
        if (f.solta) { x = dobrar(x + dvx, campo.x0, campo.w); y = dobrar(y + dvy, campo.y0, campo.h); }
        const R = f.r * sg * 1.08, Ry = R * f.asp, px = cx + (x + somX * f.z - Gx) * sg, py = cy + (y + somY * f.z - Gy) * sg;
        if (px + R < 0 || px - R > W || py + Ry < 0 || py - Ry > H) continue;
        ctx.globalAlpha = sombraK * f.a * (f.camada ? 1 - suave(.16, .3, h - f.z) : 1);
        ctx.drawImage(sprites[f.sp].sombra, px - R, py - Ry, 2 * R, 2 * Ry);
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // O passeio diz de onde a câmera parte (o enquadramento do alto, já aproximado) e para onde ela desce.
  function apontar({ inicio: i, alvo: a, zoomInicio } = {}) {
    if (i) inicio = { ...inicio, ...i };
    if (a) alvo = { ...alvo, ...a };
    if (zoomInicio) O.zoomInicio = zoomInicio;
    redimensionar();
  }

  function destruir() {
    if (destruido) return;
    destruido = true;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of sprites) for (const c of [s.img, s.sombra, s.branca]) c.width = c.height = 0; // devolve a memória
    for (const c of nevoa) c.width = c.height = 0;
    veu.width = veu.height = 0;
    sprites.length = 0; nevoa = []; fatias = [];
  }

  redimensionar();

  // a pintura, em pedaços: um sprite por tarefa (cada uma leva de 15 a 40 ms num PC), e a névoa na última
  const N = O.tamanhoSprite === 'auto' ? (S * escala > 640 ? 288 : 224) : O.tamanhoSprite;
  const rndPintura = sorteio(O.semente * 31 + 7), ruido = criarRuido(rndPintura);
  const pronto = new Promise(resolver => {
    let i = 0;
    const passo = () => {
      if (destruido) return resolver();
      const t0 = performance.now();
      if (i < O.variantes) sprites.push(pintarNuvem(N, rndPintura, ruido, luzSprite, cores));
      else nevoa = [pintarNevoa(112, rndPintura, ruido, cores), pintarNevoa(112, rndPintura, ruido, cores)];
      const dt = performance.now() - t0;
      tempoGeracao += dt; maiorTarefa = Math.max(maiorTarefa, dt);
      if (++i <= O.variantes) setTimeout(passo, 0);
      else { prontoEm = performance.now(); resolver(); }
    };
    setTimeout(passo, 0);
  });

  return {
    desenhar, redimensionar, apontar, destruir, camera, cobertura, pronto, pico: O.pico,
    get tempoGeracao() { return tempoGeracao; }, // soma das tarefas de pintura, em ms
    get maiorTarefa() { return maiorTarefa; },   // a tarefa de pintura mais longa, em ms
  };
}
