// Trechos de drone de verdade do passeio, tirados do VT de janeiro de 2025
// (assets/videos/VT-MATA DA PRAIA.mp4: 7 min 16 s, 3840×2160, 29,97 qps, com a marca do Grupo Guaratiba
// no canto de cima à direita e os pinos com nomes gravados na imagem).
//
// Como o site usa: o passeio anda por paradas. Entre duas paradas toca um trecho curto, sempre para a frente,
// que para no último quadro; esse quadro vira o fundo da parada. Cada trecho começa no mesmo quadro do VT em
// que o anterior terminou (o -inicio de um é idêntico ao -fim do anterior), então não há pulo na emenda.
//
// Os trechos (tempos do VT; a velocidade é em relação ao real e nunca passa de 8x):
//   chegada  3:49,03 a 3:54,00   1x. As nuvens se abrem sobre a portaria (a fusão do VT termina em 3:49,0;
//            o letreiro "MATA DA PRAIA" se escreve até 3:49,5) e o drone avança devagar sobre a guarita,
//            a rotatória e as placas de venda.
//   saida-1  3:54,00 a 4:32,51   1,5x → 8x → 1x. Da portaria pela estrada até o Shopping Guaratiba, com o
//            pino da La Vera logo atrás. Uma tomada só, sem corte.
//   saida-2  4:32,51 a 4:46,50   1,5x → 8x → 2,5x, passando sobre o shopping até o pino dele sair por baixo;
//            fusão de 0,6 s para
//            5:11,40 a 5:12,90   1,6x → 1x, o GTC parado logo no começo da tomada, quando as quadras de
//            saibro enchem o quadro (pedido do Samuel em 21/12; antes ia até 5:19,6, com metade de mata).
//   saida-3  gtc-mar.mp4 (Higgsfield, 21/12/2026), 0 a 6,54 s, 1x → 2,2x → 1,4x: do último quadro do GTC, o drone sobe e
//            voa sobre a restinga e as casas até a rua que termina na praia (o quadro final é o 6:21,85 do VT,
//            que a IA recebeu como fim); fusão de 0,3 s para
//            6:21,85 a 6:49,51   1,8x → 3x → 5x → 8x → 1x: a rua que termina na praia (depois da fusão do VT, que
//            vinha da Villa Aloe) e dela para a orla (6:29,4); o drone sobe e mostra a praia, o mar e o céu,
//            onde entra o slogan. Antes (até 21/12) o drone recuava do GTC por 5:12,90 a 5:15,50 e fundia aqui.
//            Gerado com --crf=30,29 (com o padrão, a parte da IA deixava o trecho com 7,4 MB no computador).
// A Villa Aloe saiu em 21/12/2026 (não existe mais): a rua de 5:20 a 5:46, onde o pino dela aparecia, e a
// volta em torno dela (6:15 a 6:21). O trecho saida-4 deixou de existir; a praia agora é o fim do saida-3.
// Ficaram de fora também: a estrada depois do shopping (4:44 a 4:55), as cortinas coloridas do VT (4:56,
// 5:09 e 6:04), o shopping visto de cima (4:57 a 5:09), o letreiro do GTC se escrevendo (5:10 a 5:11) e o rio
// junto da areia (6:50 a 7:08).
//
// Celular: recorte 9:16 (1216×2160) do 4K, reduzido para 720×1280. A posição x do recorte (em pixels do 4K,
// de 0 a 2624) é marcada em cada tomada e, quando muda, desliza suave: chegada 560 (guarita e pino); saida-1
// de 560 a 1990 (shopping e La Vera); GTC 1650; rua 1300; praia 1850. Os rótulos gravados
// cabem no recorte, menos o "MATA DA PRAIA" da chegada, mais largo que ele. A marca do grupo fica de fora.
//
// Saída em public/video/, para cada trecho:
//   <id>-1080.mp4          computador, 1920×1080 (o quadro inteiro, com a marca do grupo no canto)
//   <id>-720x1280.mp4      celular, 720×1280
//   <id>-1080-inicio.webp, <id>-1080-fim.webp, <id>-720x1280-inicio.webp, <id>-720x1280-fim.webp
// H.264 High, yuv420p, 30 qps, sem áudio, GOP de 1 s (-g 30), +faststart, BT.709. CRF 27 no computador e 26
// no celular, com zonas do x264 (ver zonas()): onde o drone corre, o movimento esconde a compressão e o QP
// sobe; nos últimos 10 quadros, o fundo da parada, ele desce. Assim o total fica perto de 15 MB no computador
// e 8 MB no celular; com CRF 26 puro seriam 30 e 13 MB. Os WebP (qualidade 80) saem dos quadros antes da
// compressão do vídeo, com o mesmo recorte, e são mais nítidos que o último quadro do mp4.
// Os dados para o site (durações e marcas) ficam em src/dados/videos.js, escrito à mão: se mudar algum
// tempo aqui, conferir as durações que o script mostra e as marcas nos novos -fim.webp.
//
// Uso (na pasta site/):
//   node ferramentas/videos.mjs                     todos os trechos
//   node ferramentas/videos.mjs saida-2 saida-3     só os trechos passados
//   node ferramentas/videos.mjs --plano             só mostra quadros e durações, sem gerar nada
//   node ferramentas/videos.mjs --crf=27,26         CRF base do computador e do celular
//   node ferramentas/videos.mjs --zonas=2,2         QP a mais a cada vez que a velocidade dobra (0 desliga)
//   node ferramentas/videos.mjs --preset=slow       preset do x264 (padrão veryslow)
//   node ferramentas/videos.mjs --destino=C:/tmp/x  outra pasta de saída (para testes)
// Variáveis de ambiente: FFMPEG (caminho do ffmpeg; padrão, o do WinGet deste PC), VT (outro caminho do
// VT), HWACCEL (padrão "auto"; "none" decodifica só na CPU).
// Leva uns 5 minutos para os cinco trechos neste PC (cada trecho decodifica o 4K inteiro do pedaço do VT).
// Não usa dependências além do ffmpeg. O material bruto em assets/ não é alterado.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, rmSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const aqui = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG
  || 'C:/Users/samue/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe';
const VT = process.env.VT || resolve(aqui, '../../assets/videos/VT-MATA DA PRAIA.mp4');
const HWACCEL = process.env.HWACCEL || 'auto';

const QUADRO = 1001 / 30000; // duração de um quadro do VT (29,97 qps)
const FPS = 30; // dos trechos
const RECORTE_L = 1216; // largura do recorte 9:16 no 4K (2160 × 9/16 = 1215, arredondado para par)

// CRF base e zonas (QP a mais a cada vez que a velocidade dobra) do computador e do celular; ver zonas().
const CRF_PADRAO = '27,26';
const ZONAS_PADRAO = '2,2';

// O VT não traz as marcas de cor. É vídeo HD, que os navegadores leem como BT.709: só se marca, sem converter
// (e os WebP saem com as mesmas cores do vídeo).
const COR = 'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709';

// Tempo do VT em "m:ss.sss" → segundos.
const s = (mmss) => { const [m, r] = mmss.split(':'); return Number(m) * 60 + Number(r); };

// Cada trecho é uma ou mais partes (tomadas ou pedaços de tomada) emendadas.
//   de, ate: primeiro e último quadro da parte (tempo do VT; arredondado para o quadro mais próximo).
//   vel: [tempo do VT, velocidade]; entre dois pontos a velocidade muda em rampa.
//   x: [tempo do VT, x do recorte do celular no 4K]; entre dois pontos o recorte desliza suave.
//   fundir: segundos de fusão (dissolve) com a parte anterior, no lugar do corte seco; o trecho fica mais
//           curto nesse tanto. transicao: outro efeito do xfade do ffmpeg no lugar do dissolve (ex.: zoomin).
//   arquivo, qps: a parte vem de outro vídeo (caminho a partir de site/) com essa taxa de quadros; de, ate,
//           vel e x são no tempo dele. O quadro é ampliado para 3840×2160 antes do recorte, então x continua em
//           pixels do 4K. Usado no saida-3, com a passagem do GTC ao mar gerada no Higgsfield.
const GTC_ORLA = '../docs/renders-novos/transicoes/gtc-orla.mp4'; // Minimax H3, 2560×1440, 24 qps, 6,58 s
const ESTAVEL = '../docs/renders-novos/transicoes/saida-1-estavel.mp4'; // ferramentas/estabilizar.mjs, 3840×2160, 30 qps

export const TRECHOS = [
  {
    id: 'chegada',
    partes: [
      { de: '3:49.029', ate: '3:54.000', vel: [['3:49.029', 1]], x: [['3:49.029', 560]] },
    ],
  },
  {
    id: 'saida-1',
    partes: [
      {
        // VT de 3:54,000 a 4:32,506, já na velocidade do site e com o balanço do drone corrigido (22/12). O primeiro e
        // o último quadro são os do VT. Gerar com --crf=31,30: a zona de velocidade não enxerga os 8x deste arquivo.
        arquivo: ESTAVEL, qps: 30, de: '0:00.000', ate: '0:06.333',
        vel: [['0:00.000', 1]],
        x: [['0:00.000', 560], ['0:06.333', 1990]],
      },
    ],
  },
  {
    id: 'saida-2',
    partes: [
      {
        // O pino SHOPPING sai pela borda de baixo em 4:44,6. A fusão ocupa o último 0,6 s do shopping, então ele vai
        // até 4:46,50 e passa de 4:44,70 em diante a 3,5x → 2,5x: a fusão começa com o pino já fora, e sobra só o pino
        // da La Vera, quase no lugar do pino do GTC (um vira o outro).
        de: '4:32.506', ate: '4:46.500',
        vel: [['4:32.506', 1.5], ['4:35.000', 8], ['4:43.500', 8], ['4:44.700', 3.5], ['4:46.500', 2.5]],
        x: [['4:32.506', 1990]],
      },
      // Do shopping para o GTC, fusão de 0,6 s. Histórico: corte seco; fusão de 0,5 s (f49ef58), que deixava os pinos
      // SHOPPING, LA VERA e GTC juntos na tela; corte no movimento (f0df713), que o Samuel reprovou no vídeo das 21h57
      // ("transição seca... antes tinha uma transição, não sei por que tirou"). Voltou a fusão, a mesma linguagem do
      // GTC → mar, que ele aprovou: os dois planos andando para a frente (o shopping desacelera até 2,5x, o GTC entra
      // a 1,6x e assenta a 1x). Começa em 5:11,40, com o letreiro do GTC já escrito (ele se escreve até 5:11,3). O fim
      // (5:12,90) não muda: é o quadro em que começa a passagem do GTC ao mar (saida-3) e o das marcas do GTC.
      { de: '5:11.400', ate: '5:12.900', fundir: 0.6, vel: [['5:11.400', 1.6], ['5:12.900', 1]], x: [['5:11.400', 1650]] },
    ],
  },
  {
    id: 'saida-3',
    partes: [
      {
        // 22/12: o drone sobe das quadras, passa por cima das casas e já cai na orla (antes chegava à rua da praia e a
        // fusão do VT levava à orla: o Samuel achou "muito seco"). O último quadro é o do VT em 6:30,3.
        arquivo: GTC_ORLA, qps: 24, de: '0:00.000', ate: '0:06.542',
        vel: [['0:00.000', 1], ['0:01.000', 1.4], ['0:04.000', 1.4], ['0:05.200', 2], ['0:06.542', 2.6]],
        x: [['0:00.000', 1650], ['0:06.542', 1850]],
      },
      {
        de: '6:30.300', ate: '6:49.509', fundir: 0.3,
        vel: [['6:30.300', 2.5], ['6:32.500', 6], ['6:34.500', 8], ['6:43.500', 8], ['6:49.509', 1]],
        x: [['6:30.300', 1850]],
      },
    ],
  },
];

// Quadros que a fusão de uma parte com a anterior sobrepõe (a primeira parte não funde).
const sobreposicao = (parte, i = 1) => (i > 0 && parte.fundir ? Math.round(parte.fundir * FPS) : 0);

const n6 = (v) => Number(v.toFixed(6)).toString(); // número sem notação científica

// Prepara uma parte: quadros, duração no VT (S, do 1.º ao último quadro) e os pontos em segundos desde o 1.º.
export function preparar(p) {
  const Q = p.arquivo ? 1 / p.qps : QUADRO;
  const q0 = Math.round(s(p.de) / Q);
  const q1 = Math.round(s(p.ate) / Q);
  const t0 = q0 * Q;
  const S = (q1 - q0) * Q;
  const pontos = (lista) => {
    const r = lista.map(([t, v]) => [Math.min(S, Math.max(0, s(t) - t0)), v]).sort((a, b) => a[0] - b[0]);
    if (r[0][0] > 0) r.unshift([0, r[0][1]]);
    if (r.at(-1)[0] < S) r.push([S, r.at(-1)[1]]);
    return r;
  };
  const vel = pontos(p.vel);
  if (vel.some(([, v]) => !(v > 0 && v <= 8))) throw new Error('velocidade fora de 0 a 8x');
  return { q0, q1, t0, S, Q, vel, x: pontos(p.x), arquivo: p.arquivo ? resolve(aqui, '..', p.arquivo) : null };
}

// Tempo de saída para avançar "ate" segundos do VT num pedaço de L segundos em que a velocidade vai de v0
// a v1 (rampa linear no tempo do VT): ∫ du / v(u).
const trechoSaida = (L, v0, v1, ate = L) =>
  Math.abs(v1 - v0) < 1e-9 ? ate / v0 : (L / (v1 - v0)) * Math.log((v0 + (v1 - v0) * ate / L) / v0);

// Converte o tempo do VT (desde o 1.º quadro da parte) em tempo de saída. Devolve a função, a expressão do
// setpts (em T, segundos), a duração e o número de quadros a 30 qps (o último é o último quadro da parte).
export function remapear(vel) {
  const pedacos = [];
  let acc = 0;
  for (let i = 0; i < vel.length - 1; i++) {
    const [a, v0] = vel[i]; const [b, v1] = vel[i + 1];
    if (b - a < 1e-9) continue;
    pedacos.push({ a, b, v0, v1, acc });
    acc += trechoSaida(b - a, v0, v1);
  }
  const S = vel.at(-1)[0]; const vFim = vel.at(-1)[1];
  const f = (t) => {
    for (const p of pedacos) if (t <= p.b) return p.acc + trechoSaida(p.b - p.a, p.v0, p.v1, t - p.a);
    return acc + (t - S) / vFim;
  };
  const termo = (p, x) => Math.abs(p.v1 - p.v0) < 1e-9
    ? `(${x})/${n6(p.v0)}`
    : `${n6((p.b - p.a) / (p.v1 - p.v0))}*log((${n6(p.v0)}+${n6((p.v1 - p.v0) / (p.b - p.a))}*(${x}))/${n6(p.v0)})`;
  // Depois do último quadro vêm cópias dele (tpad), na velocidade final: garantem que o fps entregue o
  // quadro final inteiro; o trim corta as cópias.
  let expr = `${n6(acc)}+(T-${n6(S)})/${n6(vFim)}`;
  for (let i = pedacos.length - 1; i >= 0; i--) {
    const p = pedacos[i];
    expr = `if(lt(T,${n6(p.b)}),${n6(p.acc)}+${termo(p, `T-${n6(p.a)}`)},${expr})`;
  }
  return { f, expr, duracao: acc, quadros: Math.round(acc * FPS) + 1 };
}

// Velocidade (em relação ao real) de cada quadro de saída do trecho, na ordem.
export function velocidades(trecho) {
  const lista = [];
  for (const [i, p] of trecho.partes.map(preparar).entries()) {
    const r = remapear(p.vel);
    const sobra = sobreposicao(trecho.partes[i], i);
    const v = (u) => {
      for (let i = 0; i < p.vel.length - 1; i++) {
        const [a, va] = p.vel[i]; const [b, vb] = p.vel[i + 1];
        if (u <= b) return b - a < 1e-9 ? vb : va + (vb - va) * (u - a) / (b - a);
      }
      return p.vel.at(-1)[1];
    };
    for (let k = sobra; k < r.quadros; k++) {
      // inverte f por bisseção: o tempo do VT que cai no quadro k
      let lo = 0; let hi = p.S;
      for (let it = 0; it < 50; it++) { const m = (lo + hi) / 2; if (r.f(m) < k / FPS) lo = m; else hi = m; }
      lista.push(v(lo));
    }
  }
  return lista;
}

// Zonas do x264. Nos pedaços rápidos o movimento esconde a compressão, então o QP sobe com a velocidade
// (porDobro a cada vez que ela dobra: com 2, 8x fica +6); nos últimos quadros, que ficam parados como fundo
// da parada, o QP desce (fimDelta). Na comparação de quadros, a 8x não se vê diferença, e o peso cai à metade.
export function zonas(trecho, { porDobro = 2, fimQuadros = 10, fimDelta = -3 } = {}) {
  const d = velocidades(trecho).map((v) => Math.max(0, Math.round(porDobro * Math.log2(v))));
  for (let i = Math.max(0, d.length - fimQuadros); i < d.length; i++) d[i] = fimDelta;
  const lista = [];
  for (let i = 0; i < d.length;) {
    let j = i;
    while (j + 1 < d.length && d[j + 1] === d[i]) j++;
    if (d[i] !== 0) lista.push(`${i},${j},b=${(2 ** (-d[i] / 6)).toFixed(3)}`);
    i = j + 1;
  }
  return lista.join('/');
}

// Expressão do x do recorte em t (segundos de saída da parte), com rampa suave (smoothstep) entre os pontos.
function exprX(x, f) {
  const pts = x.map(([t, v]) => [f(t), v]);
  let expr = n6(pts.at(-1)[1]);
  for (let i = pts.length - 2; i >= 0; i--) {
    const [ta, xa] = pts[i]; const [tb, xb] = pts[i + 1];
    if (xa === xb || tb - ta < 1e-6) { expr = `if(lt(t,${n6(tb)}),${n6(xa)},${expr})`; continue; }
    const u = `clip((t-${n6(ta)})/${n6(tb - ta)},0,1)`;
    expr = `if(lt(t,${n6(tb)}),${n6(xa)}+${n6(xb - xa)}*${u}*${u}*(3-2*${u}),${expr})`;
  }
  return expr;
}

function rodar(args, { saida = false } = {}) {
  const r = spawnSync(FFMPEG, args, { stdio: ['ignore', 'inherit', saida ? 'pipe' : 'inherit'], encoding: 'utf8' });
  if (r.error) throw new Error(`não consegui rodar o ffmpeg (${FFMPEG}): ${r.error.message}. Use a variável FFMPEG.`);
  if (r.status !== 0) throw new Error(`o ffmpeg terminou com erro (${r.status})${saida ? `: ${r.stderr.slice(-400)}` : ''}`);
  return r.stderr;
}

// Conta os quadros de um mp4 pronto (só com o ffmpeg, sem decodificar).
function contarQuadros(arquivo) {
  const log = rodar(['-hide_banner', '-nostdin', '-i', arquivo, '-map', '0:v:0', '-c', 'copy', '-f', 'null', '-'], { saida: true });
  const m = [...log.matchAll(/frame=\s*(\d+)/g)].at(-1);
  return m ? Number(m[1]) : NaN;
}

function gerar(trecho, opcoes) {
  const temp = join(tmpdir(), `mata-videos-${process.pid}-${trecho.id}`);
  mkdirSync(temp, { recursive: true });
  try {
    return gerarEm(temp, trecho, opcoes);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function gerarEm(temp, trecho, { destino, crf, porDobro, preset }) {
  const partes = trecho.partes.map(preparar);
  const args = ['-hide_banner', '-v', 'error', '-stats', '-y'];
  let fc = '';
  let quadros = 0;
  partes.forEach((p, i) => {
    // -ss meio quadro antes do 1.º e -t até meio quadro depois do último: entram exatamente q0…q1.
    if (HWACCEL !== 'none') args.push('-hwaccel', HWACCEL);
    args.push('-ss', n6(Math.max(0, (p.q0 - 0.5) * p.Q)), '-t', n6((p.q1 - p.q0 + 1) * p.Q), '-i', p.arquivo || VT);
    const r = remapear(p.vel);
    quadros += r.quadros - sobreposicao(trecho.partes[i], i);
    fc += `[${i}:v]${p.arquivo ? 'scale=3840:2160:flags=lanczos,' : ''}setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=12,setpts='(${r.expr})/TB',fps=${FPS},`
      + `trim=end_frame=${r.quadros},split=2[c${i}][m${i}];`;
    fc += `[c${i}]scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p,${COR}[cc${i}];`;
    fc += `[m${i}]crop=${RECORTE_L}:2160:x='${exprX(p.x, r.f)}':y=0,scale=720:1280:flags=lanczos,setsar=1,format=yuv420p,${COR}[mm${i}];`;
  });
  const n = partes.length;
  // Emenda as partes: corte seco (concat) ou fusão (xfade) quando a parte pede "fundir".
  const juntar = (pref) => {
    let fio = '';
    let atual = `[${pref}0]`;
    let feitos = remapear(partes[0].vel).quadros;
    for (let i = 1; i < n; i++) {
      const q = remapear(partes[i].vel).quadros;
      const so = sobreposicao(trecho.partes[i], i);
      const saida = `[${pref}j${i}]`;
      fio += so
        ? `${atual}[${pref}${i}]xfade=transition=${trecho.partes[i].transicao || 'fade'}:duration=${n6(so / FPS)}:offset=${n6((feitos - so) / FPS)}${saida};`
        : `${atual}[${pref}${i}]concat=n=2:v=1:a=0${saida};`;
      atual = saida;
      feitos += q - so;
    }
    return { fio, atual };
  };
  // Para os WebP: o 1.º quadro e os últimos 3, numerados (regravar o mesmo arquivo falha no Windows quando o
  // antivírus o abre); depois vale o de número maior.
  const jc = juntar('cc');
  const jm = juntar('mm');
  fc += `${jc.fio}${jc.atual}split=3[c][ci][cf0];[cf0]select='gte(n,${quadros - 3})'[cf];`;
  fc += `${jm.fio}${jm.atual}split=3[m][mi][mf0];[mf0]select='gte(n,${quadros - 3})'[mf]`;

  const saidas = [
    { rotulo: 'c', nome: `${trecho.id}-1080`, crf: crf[0], zonas: zonas(trecho, { porDobro: porDobro[0] }) },
    { rotulo: 'm', nome: `${trecho.id}-720x1280`, crf: crf[1], zonas: zonas(trecho, { porDobro: porDobro[1] }) },
  ];
  const x264 = (o) => ['-c:v', 'libx264', '-preset', preset, '-crf', String(o.crf), ...(o.zonas ? ['-x264-params', `zones=${o.zonas}`] : []),
    '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', String(FPS), '-r', String(FPS), '-movflags', '+faststart', '-an'];
  args.push('-filter_complex', fc);
  for (const o of saidas) {
    args.push('-map', `[${o.rotulo}]`, ...x264(o), join(destino, `${o.nome}.mp4`));
    args.push('-map', `[${o.rotulo}i]`, '-frames:v', '1', '-c:v', 'png', join(temp, `${o.nome}-inicio.png`));
    args.push('-map', `[${o.rotulo}f]`, '-c:v', 'png', join(temp, `${o.nome}-fim-%02d.png`));
  }
  console.log(`\n${trecho.id}: ${n} parte(s), ${quadros} quadros (${(quadros / FPS).toFixed(2)} s)`);
  rodar(args);

  const res = { id: trecho.id, quadros, arquivos: {} };
  for (const o of saidas) {
    const fins = readdirSync(temp).filter((f) => f.startsWith(`${o.nome}-fim-`)).sort();
    if (!fins.length) throw new Error(`não saiu o último quadro de ${o.nome}`);
    const png = { inicio: join(temp, `${o.nome}-inicio.png`), fim: join(temp, fins.at(-1)) };
    for (const qual of ['inicio', 'fim']) {
      const webp = join(destino, `${o.nome}-${qual}.webp`);
      rodar(['-hide_banner', '-v', 'error', '-y', '-i', png[qual], '-c:v', 'libwebp', '-quality', '80',
        '-compression_level', '6', '-preset', 'photo', webp]);
      res.arquivos[`${o.nome}-${qual}.webp`] = statSync(webp).size;
    }
    const mp4 = join(destino, `${o.nome}.mp4`);
    res.arquivos[`${o.nome}.mp4`] = statSync(mp4).size;
    const q = contarQuadros(mp4);
    if (q !== quadros) console.warn(`atenção: ${o.nome}.mp4 tem ${q} quadros, e o esperado era ${quadros}`);
  }
  return res;
}

function main() {
  const argv = process.argv.slice(2);
  const opcao = (nome, padrao) => { const a = argv.find((x) => x.startsWith(`--${nome}=`)); return a ? a.slice(nome.length + 3) : padrao; };
  const par = (nome, padrao) => {
    const v = opcao(nome, padrao).split(',').map(Number);
    if (v.length !== 2 || v.some((x) => !(x >= 0 && x <= 51))) throw new Error(`--${nome}=COMPUTADOR,CELULAR, por exemplo --${nome}=${padrao}`);
    return v;
  };
  const crf = par('crf', CRF_PADRAO);
  const porDobro = par('zonas', ZONAS_PADRAO);
  const destino = resolve(opcao('destino', resolve(aqui, '../public/video')));
  const preset = opcao('preset', 'veryslow');
  const ids = argv.filter((x) => !x.startsWith('--'));
  const lista = ids.length ? TRECHOS.filter((t) => ids.includes(t.id)) : TRECHOS;
  if (ids.length && lista.length !== ids.length) throw new Error(`trecho desconhecido; os trechos são: ${TRECHOS.map((t) => t.id).join(', ')}`);
  if (argv.includes('--plano')) {
    // Só mostra quadros e durações, sem rodar o ffmpeg.
    for (const t of lista) {
      const ps = t.partes.map(preparar);
      const rs = ps.map((p) => remapear(p.vel));
      const total = rs.reduce((a, r, k) => a + r.quadros - sobreposicao(t.partes[k], k), 0);
      console.log(`${t.id.padEnd(9)} ${total} quadros = ${(total / FPS).toFixed(2)} s  ` + ps.map((p, k) =>
        `[${p.arquivo ? 'IA' : 'VT'} ${p.t0.toFixed(3)}-${(p.q1 * p.Q).toFixed(3)} s (quadros ${p.q0}-${p.q1}), ${p.S.toFixed(2)} s → ${rs[k].duracao.toFixed(2)} s, média ${(p.S / rs[k].duracao).toFixed(1)}x]`).join(' + '));
    }
    return;
  }
  if (!existsSync(VT)) throw new Error(`não achei o VT em ${VT} (use a variável VT)`);
  mkdirSync(destino, { recursive: true });

  const t0 = Date.now();
  const resultados = lista.map((t) => gerar(t, { destino, crf, porDobro, preset }));
  const kb = (b) => String(Math.round(b / 1024)).padStart(5);
  console.log('\ntrecho     duração   computador: mp4 + 2 webp   celular: mp4 + 2 webp');
  const soma = { c: 0, cw: 0, m: 0, mw: 0 };
  for (const r of resultados) {
    const a = r.arquivos;
    const c = a[`${r.id}-1080.mp4`]; const cw = a[`${r.id}-1080-inicio.webp`] + a[`${r.id}-1080-fim.webp`];
    const m = a[`${r.id}-720x1280.mp4`]; const mw = a[`${r.id}-720x1280-inicio.webp`] + a[`${r.id}-720x1280-fim.webp`];
    soma.c += c; soma.cw += cw; soma.m += m; soma.mw += mw;
    console.log(`${r.id.padEnd(9)} ${(r.quadros / FPS).toFixed(2).padStart(5)} s   ${kb(c)} KB + ${kb(cw)} KB        ${kb(m)} KB + ${kb(mw)} KB`);
  }
  const mb = (b) => (b / 1048576).toFixed(1);
  console.log(`total: computador ${mb(soma.c)} MB de vídeo + ${mb(soma.cw)} MB de WebP; celular ${mb(soma.m)} MB + ${mb(soma.mw)} MB; em ${Math.round((Date.now() - t0) / 1000)} s`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(`erro: ${e.message}`); process.exitCode = 1; }
}
