// Pétalas de ipê: caem devagar (20 a 40 px/s), balançam, giram e viram de lado. Ficam no palco, por baixo
// de todo texto. No início, quando tocam a primeira onda do símbolo, viram três ou quatro pontos de espuma
// que correm de lado e somem em 1,2 s. 14 pétalas no celular, 28 no computador (meia tela).
// Pausam fora da tela e com a aba escondida; com movimento reduzido, nenhuma pétala.
import { VIEWBOX, ONDAS } from './simbolo-geometria.js';

const CORES = ['#d9899c', '#f2c4d0', '#f7eef0']; // ipe-rosa, ipe-claro, ipe-branco
const ESPUMA = ['#f4ede1', '#3ca8b4']; // areia-100, mare-300

export function iniciarPetalas({ reduzido, aguaAtiva = () => false }) {
  const canvas = document.querySelector('.petalas');
  if (!canvas || reduzido) return {};
  const cena = canvas.parentElement;
  const caixa = cena.querySelector('[data-simbolo-caixa]');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, agua = null;
  const petalas = [], espuma = [];
  let vento = 0, ventoT = 0, rodando = false, visivel = true, ultimo = 0;

  function nova(p, espalhada) {
    p.x = Math.random() * W;
    p.y = espalhada ? Math.random() * H : -20 - Math.random() * 80;
    p.s = 11 + Math.random() * 9;
    p.vy = 20 + Math.random() * 20;
    p.ph = Math.random() * 6.28;
    p.sw = 10 + Math.random() * 18;
    p.rot = Math.random() * 6.28;
    p.vr = (Math.random() - 0.5) * 1.6;
    p.flip = Math.random() * 6.28;
    p.vf = 1 + Math.random() * 2;
    p.c = CORES[(Math.random() * 3) | 0];
    return p;
  }

  function medir() {
    const r = cena.getBoundingClientRect();
    W = r.width; H = r.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // a linha d'água: o alto da primeira onda do símbolo, onde ele está parado no início
    const b = caixa.getBoundingClientRect();
    const k = b.height / VIEWBOX[3];
    agua = {
      y: b.top - r.top + (ONDAS.medias[0] - ONDAS.espessura / 2 - VIEWBOX[1]) * k,
      x0: b.left - r.left + (ONDAS.x0 - VIEWBOX[0]) * k,
      x1: b.left - r.left + (ONDAS.x1 - VIEWBOX[0]) * k,
      amp: ONDAS.amplitude * k,
      comp: ONDAS.comprimento * k,
    };
    const n = W < 600 ? 14 : 28;
    while (petalas.length < n) petalas.push(nova({}, true));
    petalas.length = n;
  }

  function desenhaPetala(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(Math.max(0.18, Math.abs(Math.cos(p.flip))), 1);
    const L = p.s;
    ctx.beginPath();
    ctx.moveTo(0, -L / 2);
    ctx.bezierCurveTo(L * 0.5, -L * 0.38, L * 0.42, L * 0.32, 0, L / 2);
    ctx.bezierCurveTo(-L * 0.42, L * 0.32, -L * 0.5, -L * 0.38, 0, -L / 2);
    ctx.fillStyle = p.c;
    ctx.fill();
    ctx.restore();
  }

  function quadro(agora) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    const t = agora / 1000;
    ventoT -= dt;
    if (ventoT <= 0) { vento = (Math.random() - 0.5) * 30; ventoT = 3 + Math.random() * 3; }
    ctx.clearRect(0, 0, W, H);
    const naAgua = agua && aguaAtiva();
    for (const p of petalas) {
      p.y += p.vy * dt;
      p.x += (vento + Math.sin(t * 1.3 + p.ph) * p.sw) * dt;
      p.rot += p.vr * dt;
      p.flip += p.vf * dt;
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (naAgua && p.x > agua.x0 && p.x < agua.x1) {
        const linha = agua.y + agua.amp * Math.sin((p.x / agua.comp) * 6.283 + t * 0.9);
        if (p.y >= linha && p.y < linha + 30) {
          for (let k = 0; k < 4; k++) {
            espuma.push({ x: p.x, y: linha + (Math.random() * 8 - 4), vx: (Math.random() - 0.5) * 70, vida: 1.2, r: 1.2 + Math.random() * 1.8, c: ESPUMA[k % 2] });
          }
          nova(p, false);
          continue;
        }
      }
      if (p.y > H + 20) { nova(p, false); continue; }
      desenhaPetala(p);
    }
    for (let j = espuma.length - 1; j >= 0; j--) {
      const f = espuma[j];
      f.vida -= dt;
      if (f.vida <= 0) { espuma.splice(j, 1); continue; }
      f.x += f.vx * dt;
      ctx.globalAlpha = f.vida / 1.2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fillStyle = f.c;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(quadro);
  }

  function ligar() {
    if (rodando || !visivel || document.hidden) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }
  const desligar = () => { rodando = false; };

  medir();
  new ResizeObserver(medir).observe(cena);
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; visivel ? ligar() : desligar(); }).observe(cena);
  document.addEventListener('visibilitychange', () => (document.hidden ? desligar() : ligar()));
  ligar();
  return { medir };
}
