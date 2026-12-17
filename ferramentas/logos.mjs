// Gera os logos do site em SVG a partir dos PDFs vetoriais da marca (assets/logos, enviados pela Arianna em
// 16/12/2026), recortados na arte e sem o retângulo de fundo das páginas escuras.
// Uso: node ferramentas/logos.mjs
//
// O PDF é do Illustrator: só caminhos, cores chapadas e um degradê (o GG). Este leitor entende só isso
// (q/Q, cm, m l c v y h re, f f* S B, W n, k rg g, gs, sh axial e radial, Do de formulário) e avisa se
// aparecer outra coisa. Cores: o PDF do Mata da Praia é CMYK, e cada cor vira o RGB que a K2 usou no logo
// do catálogo (assets/extraidos-do-pdf/logo-mata-da-praia.png), para a tela mostrar o tom do material deles.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import zlib from 'node:zlib';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(aqui, '../../assets/logos');
const destino = resolve(aqui, '../public/img');

// Uma saída por página do PDF, na ordem (null pula a página).
const ENTRADAS = [
  { pdf: 'Mata da Praia_Logotipo.pdf', paginas: ['logo-mata-da-praia.svg', 'logo-mata-da-praia-escuro.svg'] },
  { pdf: 'Grupo Guaratiba_Logotipo.pdf', paginas: ['logo-grupo-guaratiba.svg', 'logo-grupo-guaratiba-escuro.svg', 'logo-grupo-guaratiba-empilhado.svg', 'logo-grupo-guaratiba-empilhado-escuro.svg'] },
];

// CMYK do PDF (3 casas) → RGB do logo no catálogo da K2.
const CMYK_K2 = {
  '0.855 0.434 0.188 0.008': '#237295', // nome e onda de cima
  '0.871 0.266 1 0.133': '#1c753d', // fileira verde de cima
  '0.836 0.145 0.957 0.02': '#19904a', // fileira do meio
  '0.719 0.004 0.867 0': '#3fac5a', // fileira de baixo
  '0.77 0.203 0.242 0': '#2d94a5', // onda do meio
  '0.672 0.031 0.195 0': '#42b3bd', // onda de baixo
  '0.059 0.363 0.93 0': '#e3a23a', // troncos
  '0 0 0 0': '#ffffff',
  '0.887 0.527 0.676 0.559': '#0d3524', // fundo da página escura: fica de fora do SVG
};

// Matrizes no formato do PDF: [a b c d e f].
const mul = (M, N) => [
  M[0] * N[0] + M[1] * N[2], M[0] * N[1] + M[1] * N[3],
  M[2] * N[0] + M[3] * N[2], M[2] * N[1] + M[3] * N[3],
  M[4] * N[0] + M[5] * N[2] + N[4], M[4] * N[1] + M[5] * N[3] + N[5],
];
const ap = (M, x, y) => [x * M[0] + y * M[2] + M[4], x * M[1] + y * M[3] + M[5]];

const avisos = new Set();
const coresUsadas = new Map();

function lerPdf(arq) {
const buf = readFileSync(arq);
const txt = buf.toString('latin1');
// ---------- objetos do PDF ----------
class Ref { constructor(n) { this.n = n; } }
class Nome { constructor(s) { this.s = s; } }
const DELIM = '()<>[]{}/%';
function lexer(s, i = 0) {
  // devolve tokens: {t:'num'|'nome'|'str'|'op'|'[',']','<<','>>'}
  const toks = [];
  const n = s.length;
  while (i < n) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    if (ch === '/') {
      let j = i + 1;
      while (j < n && !/\s/.test(s[j]) && !DELIM.includes(s[j])) j++;
      toks.push({ t: 'nome', v: s.slice(i + 1, j).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) });
      i = j; continue;
    }
    if (ch === '(') {
      let j = i + 1, prof = 1, out = '';
      while (j < n && prof > 0) {
        const c = s[j];
        if (c === '\\') { out += s[j + 1]; j += 2; continue; }
        if (c === '(') prof++;
        if (c === ')') { prof--; if (!prof) break; }
        out += c; j++;
      }
      toks.push({ t: 'str', v: out }); i = j + 1; continue;
    }
    if (ch === '<' && s[i + 1] === '<') { toks.push({ t: '<<' }); i += 2; continue; }
    if (ch === '>' && s[i + 1] === '>') { toks.push({ t: '>>' }); i += 2; continue; }
    if (ch === '<') { const j = s.indexOf('>', i); toks.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; }
    if (ch === '[' || ch === ']' || ch === '{' || ch === '}') { toks.push({ t: ch }); i++; continue; }
    let j = i;
    while (j < n && !/\s/.test(s[j]) && !DELIM.includes(s[j])) j++;
    if (j === i) { i++; continue; }
    const w = s.slice(i, j);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) toks.push({ t: 'num', v: parseFloat(w) });
    else toks.push({ t: 'op', v: w });
    i = j;
  }
  return toks;
}
// monta valores a partir dos tokens (com referências N G R)
function valores(toks) {
  let k = 0;
  function um() {
    const tk = toks[k++];
    if (!tk) return undefined;
    if (tk.t === 'num') {
      if (toks[k]?.t === 'num' && toks[k + 1]?.t === 'op' && toks[k + 1].v === 'R') { k += 2; return new Ref(tk.v); }
      return tk.v;
    }
    if (tk.t === 'nome') return new Nome(tk.v);
    if (tk.t === 'str') return tk.v;
    if (tk.t === '[') { const a = []; while (toks[k] && toks[k].t !== ']') a.push(um()); k++; return a; }
    if (tk.t === '<<') {
      const d = {};
      while (toks[k] && toks[k].t !== '>>') { const chave = um(); d[chave.s] = um(); }
      k++; return d;
    }
    if (tk.t === 'op') { if (tk.v === 'true') return true; if (tk.v === 'false') return false; if (tk.v === 'null') return null; return { op: tk.v }; }
    return undefined;
  }
  return um();
}

const objetos = new Map(); // n -> {dic, dados}
{
  const re = /(\d+)\s+(\d+)\s+obj\b/g;
  let m;
  while ((m = re.exec(txt))) {
    const n = +m[1];
    const ini = m.index + m[0].length;
    const fimObj = txt.indexOf('endobj', ini);
    const ps = txt.indexOf('stream', ini);
    if (ps !== -1 && ps < fimObj && txt.slice(ini, ps).includes('<<')) {
      const dic = valores(lexer(txt.slice(ini, ps)));
      let comeco = ps + 6;
      if (txt[comeco] === '\r') comeco++;
      if (txt[comeco] === '\n') comeco++;
      objetos.set(n, { dic, comeco, bruto: true });
    } else {
      objetos.set(n, { dic: valores(lexer(txt.slice(ini, fimObj))) });
    }
    re.lastIndex = fimObj;
  }
}
const pegar = (v) => (v instanceof Ref ? pegar(objetos.get(v.n)?.dic) : v);
function dadosDe(n) {
  const o = objetos.get(n);
  if (!o?.bruto) return null;
  if (o.dados) return o.dados;
  const len = pegar(o.dic.Length);
  let d = buf.subarray(o.comeco, o.comeco + len);
  let filtros = pegar(o.dic.Filter);
  if (filtros && !Array.isArray(filtros)) filtros = [filtros];
  for (const f of filtros || []) {
    if (f.s === 'FlateDecode') d = zlib.inflateSync(d);
    else avisos.add(`filtro não suportado: ${f.s}`);
  }
  o.dados = d;
  return d;
}
// objetos dentro de /ObjStm
for (const [n, o] of [...objetos]) {
  if (o.bruto && pegar(o.dic.Type)?.s === 'ObjStm') {
    const d = dadosDe(n).toString('latin1');
    const N = pegar(o.dic.N), first = pegar(o.dic.First);
    const nums = d.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < N; i++) {
      const on = nums[2 * i], off = nums[2 * i + 1];
      const fim = i + 1 < N ? nums[2 * i + 3] : d.length - first;
      if (!objetos.has(on)) objetos.set(on, { dic: valores(lexer(d.slice(first + off, first + fim))) });
    }
  }
}
const refNum = (v) => (v instanceof Ref ? v.n : null);
function streamDe(v) {
  const n = refNum(v);
  return n == null ? null : { dic: objetos.get(n).dic, dados: dadosDe(n) };
}

// ---------- páginas na ordem ----------
const raizCat = [...objetos.values()].find((o) => pegar(o.dic?.Type)?.s === 'Catalog');
const paginas = [];
(function andar(no) {
  const d = pegar(no);
  if (pegar(d.Type)?.s === 'Pages') for (const k of pegar(d.Kids)) andar(k);
  else paginas.push({ d, herda: d });
})(raizCat.dic.Pages);

// ---------- cores ----------
const cmykRgb = ([c, m, y, k]) => [(1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k)];
const hex = (rgb) => '#' + rgb.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('');
function corCss(cor) {
  let rgb;
  if (cor.esp === 'cmyk') {
    const k2 = CMYK_K2[cor.v.map((x) => +x.toFixed(3)).join(' ')];
    if (k2) { coresUsadas.set(k2, (coresUsadas.get(k2) || 0) + 1); return k2; }
    avisos.add('CMYK sem par na tabela da K2: ' + cor.v.join(' '));
    rgb = cmykRgb(cor.v);
  }
  else if (cor.esp === 'gray') rgb = [cor.v[0], cor.v[0], cor.v[0]];
  else rgb = cor.v;
  const h = hex(rgb);
  const chave = `${h} (${cor.esp} ${cor.v.map((x) => +x.toFixed(3)).join(' ')})`;
  coresUsadas.set(chave, (coresUsadas.get(chave) || 0) + 1);
  return h;
}


// ---------- interpretação do conteúdo ----------
function espacoDe(nome, recursos) {
  if (['DeviceRGB', 'DeviceCMYK', 'DeviceGray'].includes(nome)) return { DeviceRGB: 'rgb', DeviceCMYK: 'cmyk', DeviceGray: 'gray' }[nome];
  const cs = pegar(pegar(recursos?.ColorSpace)?.[nome]);
  if (Array.isArray(cs)) {
    const tipo = pegar(cs[0]).s;
    if (tipo === 'ICCBased') { const n = pegar(streamDe(cs[1]).dic.N); return n === 4 ? 'cmyk' : n === 1 ? 'gray' : 'rgb'; }
    avisos.add(`espaço de cor não suportado: ${tipo}`);
  }
  return 'rgb';
}

function interpretar(pagina) {
  const caixa = pegar(pagina.d.MediaBox);
  const [x0, y0, x1, y1] = caixa;
  const W = x1 - x0, H = y1 - y0;
  const FLIP = [1, 0, 0, -1, -x0, y1];
  const pecas = []; // {d, estilo, caixa, fundo}
  const defs = [];
  let gid = 0;

  function executar(conteudo, recursos, estado0) {
    const toks = lexer(conteudo.toString('latin1'));
    let est = { ...estado0 };
    const pilha = [];
    let ops = [];
    let caminho = []; // segmentos em coordenadas da página (já com CTM)
    let pendenteClip = null;
    const pt = (x, y) => ap(est.ctm, x, y);
    let atual = null, inicio = null;

    function fechar() { if (inicio) { caminho.push(['Z']); atual = inicio; } }
    function pintar(preencher, regra, contornar) {
      if (!caminho.length) return;
      const caixaPath = caixaDe(caminho);
      const d = dPath(caminho, FLIP);
      if (preencher) {
        const area = (caixaPath[2] - caixaPath[0]) * (caixaPath[3] - caixaPath[1]);
        const fundo = area > 0.9 * W * H;
        pecas.push({ d, caixa: caixaPath, fundo, estilo: `fill="${corCss(est.fill)}"${regra === 'evenodd' ? ' fill-rule="evenodd"' : ''}${est.ca < 1 ? ` fill-opacity="${+est.ca.toFixed(3)}"` : ''}` });
      }
      if (contornar) {
        const esc = Math.sqrt(Math.abs(est.ctm[0] * est.ctm[3] - est.ctm[1] * est.ctm[2]));
        pecas.push({ d, caixa: caixaPath, estilo: `fill="none" stroke="${corCss(est.stroke)}" stroke-width="${+(est.lw * esc).toFixed(3)}"${est.CA < 1 ? ` stroke-opacity="${+est.CA.toFixed(3)}"` : ''}` });
        avisos.add('há contornos (stroke)');
      }
    }

    for (const tk of toks) {
      if (tk.t !== 'op') { ops.push(tk); continue; }
      const nums = ops.filter((o) => o.t === 'num').map((o) => o.v);
      const op = tk.v;
      switch (op) {
        case 'q': pilha.push({ ...est }); break;
        case 'Q': est = pilha.pop(); break;
        case 'cm': est.ctm = mul(nums, est.ctm); break;
        case 'w': est.lw = nums[0]; break;
        case 'm': atual = inicio = pt(nums[0], nums[1]); caminho.push(['M', ...atual]); break;
        case 'l': atual = pt(nums[0], nums[1]); caminho.push(['L', ...atual]); break;
        case 'c': { const a = pt(nums[0], nums[1]), b = pt(nums[2], nums[3]), c = pt(nums[4], nums[5]); caminho.push(['C', ...a, ...b, ...c]); atual = c; break; }
        case 'v': { const b = pt(nums[0], nums[1]), c = pt(nums[2], nums[3]); caminho.push(['C', ...atual, ...b, ...c]); atual = c; break; }
        case 'y': { const a = pt(nums[0], nums[1]), c = pt(nums[2], nums[3]); caminho.push(['C', ...a, ...c, ...c]); atual = c; break; }
        case 'h': fechar(); break;
        case 're': {
          const [x, y, w, h] = nums;
          const p1 = pt(x, y), p2 = pt(x + w, y), p3 = pt(x + w, y + h), p4 = pt(x, y + h);
          caminho.push(['M', ...p1], ['L', ...p2], ['L', ...p3], ['L', ...p4], ['Z']);
          atual = inicio = p1; break;
        }
        case 'f': case 'F': pintar(true, 'nonzero'); caminho = []; break;
        case 'f*': pintar(true, 'evenodd'); caminho = []; break;
        case 'S': pintar(false, null, true); caminho = []; break;
        case 's': fechar(); pintar(false, null, true); caminho = []; break;
        case 'B': pintar(true, 'nonzero', true); caminho = []; break;
        case 'B*': pintar(true, 'evenodd', true); caminho = []; break;
        case 'b': fechar(); pintar(true, 'nonzero', true); caminho = []; break;
        case 'b*': fechar(); pintar(true, 'evenodd', true); caminho = []; break;
        case 'W': pendenteClip = 'nonzero'; break;
        case 'W*': pendenteClip = 'evenodd'; break;
        case 'n':
          if (pendenteClip) { est.clip = { d: dPath(caminho, FLIP), caixa: caixaDe(caminho), regra: pendenteClip }; pendenteClip = null; }
          caminho = []; break;
        case 'k': est.fill = { esp: 'cmyk', v: nums }; break;
        case 'K': est.stroke = { esp: 'cmyk', v: nums }; break;
        case 'rg': est.fill = { esp: 'rgb', v: nums }; break;
        case 'RG': est.stroke = { esp: 'rgb', v: nums }; break;
        case 'g': est.fill = { esp: 'gray', v: nums }; break;
        case 'G': est.stroke = { esp: 'gray', v: nums }; break;
        case 'cs': est.csF = espacoDe(ops.at(-1).v, recursos); break;
        case 'CS': est.csS = espacoDe(ops.at(-1).v, recursos); break;
        case 'sc': case 'scn': if (ops.at(-1)?.t === 'nome') avisos.add('padrão/separação em scn'); else est.fill = { esp: est.csF || 'rgb', v: nums }; break;
        case 'SC': case 'SCN': if (ops.at(-1)?.t === 'nome') avisos.add('padrão/separação em SCN'); else est.stroke = { esp: est.csS || 'rgb', v: nums }; break;
        case 'gs': {
          const g = pegar(pegar(recursos.ExtGState)?.[ops.at(-1).v]) || {};
          if (g.ca != null) est.ca = pegar(g.ca);
          if (g.CA != null) est.CA = pegar(g.CA);
          const sm = pegar(g.SMask);
          if (sm && !(sm instanceof Nome && sm.s === 'None')) avisos.add('SMask (máscara de transparência) ignorada');
          const bm = pegar(g.BM);
          if (bm && !(bm instanceof Nome && ['Normal', 'Compatible'].includes(bm.s))) avisos.add(`modo de mesclagem ignorado: ${bm.s || bm}`);
          break;
        }
        case 'sh': {
          const shd = pegar(pegar(recursos.Shading)?.[ops.at(-1).v]);
          const tipo = pegar(shd.ShadingType);
          const esp = espacoDe(pegar(shd.ColorSpace)?.s || 'DeviceRGB', recursos);
          const stops = paradas(pegar(shd.Function), esp);
          const id = `g${gid++}`;
          const M = mul(est.ctm, FLIP).map((x) => +x.toFixed(5)).join(' ');
          const co = pegar(shd.Coords);
          if (tipo === 2) defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${co[0]}" y1="${co[1]}" x2="${co[2]}" y2="${co[3]}" gradientTransform="matrix(${M})">${stops}</linearGradient>`);
          else if (tipo === 3) defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" fx="${co[0]}" fy="${co[1]}" fr="${co[2]}" cx="${co[3]}" cy="${co[4]}" r="${co[5]}" gradientTransform="matrix(${M})">${stops}</radialGradient>`);
          else avisos.add(`shading tipo ${tipo} não suportado`);
          if (!est.clip) avisos.add('sh sem recorte');
          else pecas.push({ d: est.clip.d, caixa: est.clip.caixa, estilo: `fill="url(#${id})"${est.clip.regra === 'evenodd' ? ' fill-rule="evenodd"' : ''}` });
          break;
        }
        case 'Do': {
          const ref = pegar(recursos.XObject)?.[ops.at(-1).v];
          const x = streamDe(ref);
          if (!x) break;
          const sub = pegar(x.dic.Subtype)?.s;
          if (sub === 'Form') {
            const M = pegar(x.dic.Matrix) || [1, 0, 0, 1, 0, 0];
            const r2 = pegar(x.dic.Resources) || recursos;
            const salvo = { ...est };
            executar(x.dados, r2, { ...est, ctm: mul(M, est.ctm) });
            est = salvo;
          } else avisos.add(`XObject ${sub} ignorado`);
          break;
        }
        case 'BT': avisos.add('há texto (BT/ET)'); break;
        case 'BI': avisos.add('imagem embutida'); break;
        default: break; // BDC, EMC, BMC, d, j, J, M, i, ri, gs já tratado...
      }
      ops = [];
    }
  }

  const recursos = pegar(pagina.d.Resources);
  let cont = pegar(pagina.d.Contents);
  const lista = Array.isArray(cont) ? cont : [pagina.d.Contents];
  const dados = Buffer.concat(lista.map((r) => Buffer.concat([dadosDe(refNum(r)), Buffer.from('\n')])));
  executar(dados, recursos, { ctm: [1, 0, 0, 1, 0, 0], fill: { esp: 'gray', v: [0] }, stroke: { esp: 'gray', v: [0] }, lw: 1, ca: 1, CA: 1, clip: null });
  return { pecas, defs, W, H, FLIP };
}

function paradas(f, esp) {
  const cor = (v) => corCss({ esp, v });
  const tipo = pegar(f.FunctionType);
  if (tipo === 2) {
    const c0 = pegar(f.C0) || [0], c1 = pegar(f.C1) || [1];
    if (pegar(f.N) !== 1) avisos.add(`degradê com N=${pegar(f.N)}`);
    return `<stop offset="0" stop-color="${cor(c0)}"/><stop offset="1" stop-color="${cor(c1)}"/>`;
  }
  if (tipo === 3) {
    const fs = pegar(f.Functions).map(pegar), lim = pegar(f.Bounds), enc = pegar(f.Encode), dom = pegar(f.Domain) || [0, 1];
    const bordas = [dom[0], ...lim, dom[1]];
    let s = '';
    fs.forEach((sf, i) => {
      const c0 = pegar(sf.C0), c1 = pegar(sf.C1);
      const [e0, e1] = [enc[2 * i], enc[2 * i + 1]];
      const ini = e0 === 0 ? c0 : c1, fim = e1 === 1 ? c1 : c0;
      const o = (x) => +((x - dom[0]) / (dom[1] - dom[0])).toFixed(4);
      s += `<stop offset="${o(bordas[i])}" stop-color="${cor(ini)}"/><stop offset="${o(bordas[i + 1])}" stop-color="${cor(fim)}"/>`;
    });
    return s;
  }
  avisos.add(`função de degradê tipo ${tipo}`);
  return '';
}

// ---------- geometria ----------
function caixaDe(segs) {
  let a = [Infinity, Infinity, -Infinity, -Infinity];
  const inc = (x, y) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; };
  let p = null;
  for (const s of segs) {
    if (s[0] === 'M' || s[0] === 'L') { inc(s[1], s[2]); p = [s[1], s[2]]; }
    else if (s[0] === 'C') {
      const P = [p, [s[1], s[2]], [s[3], s[4]], [s[5], s[6]]];
      inc(...P[3]);
      for (const eixo of [0, 1]) {
        const [p0, p1, p2, p3] = P.map((q) => q[eixo]);
        const A = -p0 + 3 * p1 - 3 * p2 + p3, B = 2 * (p0 - 2 * p1 + p2), C = p1 - p0;
        const ts = [];
        if (Math.abs(A) < 1e-12) { if (Math.abs(B) > 1e-12) ts.push(-C / B); }
        else { const disc = B * B - 4 * A * C; if (disc >= 0) { const r = Math.sqrt(disc); ts.push((-B + r) / (2 * A), (-B - r) / (2 * A)); } }
        for (const t of ts) if (t > 0 && t < 1) {
          const ponto = [0, 1].map((e) => { const [a0, a1, a2, a3] = P.map((q) => q[e]); const u = 1 - t; return u * u * u * a0 + 3 * u * u * t * a1 + 3 * u * t * t * a2 + t * t * t * a3; });
          inc(...ponto);
        }
      }
      p = [s[5], s[6]];
    }
  }
  return a;
}
const r2 = (x) => { const v = Math.round(x * 100) / 100; return Object.is(v, -0) ? '0' : String(v); };
function dPath(segs, F) {
  return segs.map((s) => {
    if (s[0] === 'Z') return 'Z';
    const pts = [];
    for (let i = 1; i < s.length; i += 2) { const [x, y] = ap(F, s[i], s[i + 1]); pts.push(r2(x), r2(y)); }
    return s[0] + pts.join(' ');
  }).join('');
}


return paginas.map(interpretar);
}

// Junta caminhos seguidos com o mesmo estilo num só (menos elementos, mesma ordem de pintura).
function juntar(pecas) {
  const out = [];
  for (const p of pecas) {
    const ult = out.at(-1);
    if (ult && ult.estilo === p.estilo && !p.estilo.includes('url(')) ult.d += p.d;
    else out.push({ ...p });
  }
  return out;
}

const relatorio = [];
for (const { pdf, paginas } of ENTRADAS) {
  const lidas = lerPdf(resolve(origem, pdf));
  if (lidas.length !== paginas.length) avisos.add(`${pdf}: ${lidas.length} páginas, esperava ${paginas.length}`);
  lidas.forEach(({ pecas, defs, FLIP }, i) => {
    const nome = paginas[i];
    if (!nome) return;
    // Fica de fora o retângulo de fundo e o caminho sem área (sobra do arquivo do Illustrator).
    const visivel = (p) => !p.fundo && p.caixa[2] - p.caixa[0] > 0.01 && p.caixa[3] - p.caixa[1] > 0.01;
    const arte = juntar(pecas.filter(visivel));
    let c = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pecas.filter(visivel)) {
      const [ax, ay] = ap(FLIP, p.caixa[0], p.caixa[1]), [bx, by] = ap(FLIP, p.caixa[2], p.caixa[3]);
      c = [Math.min(c[0], ax, bx), Math.min(c[1], ay, by), Math.max(c[2], ax, bx), Math.max(c[3], ay, by)];
    }
    const vb = [c[0], c[1], c[2] - c[0], c[3] - c[1]].map((x) => Math.round(x * 100) / 100);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}` +
      arte.map((p) => `<path d="${p.d}" ${p.estilo}/>`).join('') + '</svg>\n';
    writeFileSync(resolve(destino, nome), svg);
    relatorio.push(`${nome}: viewBox ${vb.join(' ')} (proporção ${(vb[2] / vb[3]).toFixed(4)}), ${arte.length} caminhos, ${svg.length} bytes`);
  });
}
console.log(relatorio.join('\n'));
console.log('cores:', [...coresUsadas.keys()].join(' '));
if (avisos.size) { console.log('avisos:', [...avisos].join(' | ')); process.exitCode = 1; }
