// A vida de cada parada do passeio, desenhada na própria vista de cima (um SVG dentro de .passeio-mundo, então
// anda, gira e inclina junto com a câmera): a água dos lagos brilhando ao sol, as pétalas dos ipês caindo na
// avenida e um bando de garças saindo da mata. Só a parada da vez anima; as outras ficam escondidas e paradas.
// Com movimento reduzido, nada disso aparece. Estilos em src/estilos/passeio.css (A vida das paradas).
import { P1, AREAS } from '../dados/geometria.js';

const NS = 'http://www.w3.org/2000/svg';
const L = P1.largura;
const A = P1.altura;

// Sorteio com semente (mulberry32): o mesmo desenho em toda visita.
function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function dentro([x, y], pontos) {
  let sim = false;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    const [xi, yi] = pontos[i];
    const [xj, yj] = pontos[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) sim = !sim;
  }
  return sim;
}
// Área de um polígono em px da imagem.
function areaDe(pontos) {
  let s = 0;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) s += (pontos[j][0] + pontos[i][0]) * (pontos[j][1] - pontos[i][1]);
  return Math.abs(s / 2) * L * A;
}
// Pontos sorteados dentro de um polígono (frações da imagem), devolvidos em px.
function pontosDentro(contorno, n, rnd) {
  let x0 = 1; let y0 = 1; let x1 = 0; let y1 = 0;
  contorno.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const lista = [];
  for (let tentativa = 0; lista.length < n && tentativa < n * 60; tentativa += 1) {
    const p = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
    if (dentro(p, contorno)) lista.push([p[0] * L, p[1] * A]);
  }
  return lista;
}
const el = (nome, attrs = {}) => {
  const e = document.createElementNS(NS, nome);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  return e;
};
const fixo = (v) => v.toFixed(1);

export function criarVida({ mundo, gsap, camera, reduzido }) {
  const svg = el('svg', { class: 'passeio-vida', viewBox: `0 0 ${L} ${A}`, 'aria-hidden': 'true', focusable: 'false' });
  mundo.append(svg);
  const grupos = {};
  const grupo = (id) => {
    const g = el('g', { class: 'vida-grupo', 'data-vida': id });
    svg.append(g);
    grupos[id] = g;
    return g;
  };

  // ---------- lagos: brilhos de sol na água ----------
  // Pontinhos que acendem e apagam sem parar, cada um no seu tempo; mais brilhos onde há mais água.
  if (AREAS.lagos?.contornos?.length) {
    const g = grupo('lagos');
    const rnd = sorteio(2209);
    AREAS.lagos.contornos.forEach((c) => {
      const n = Math.round(Math.min(34, Math.max(7, areaDe(c) / 650)));
      pontosDentro(c, n, rnd).forEach(([x, y]) => {
        const b = el('ellipse', { class: 'vida-brilho', cx: fixo(x), cy: fixo(y), rx: fixo(2.2 + rnd() * 2.2), ry: fixo(0.8 + rnd() * 0.6) });
        b.style.animationDuration = `${(2.4 + rnd() * 2.6).toFixed(2)}s`;
        b.style.animationDelay = `${(-rnd() * 5).toFixed(2)}s`;
        g.append(b);
      });
    });
  }

  // ---------- avenida: pétalas dos ipês caindo ----------
  // Os ipês ficam do lado leste do asfalto. As pétalas nascem nas copas, giram e assentam um pouco adiante,
  // levadas pelo vento (o mesmo das nuvens, para leste).
  const av = AREAS.avenida;
  if (av?.eixo?.length > 1) {
    const g = grupo('avenida');
    const rnd = sorteio(1712);
    const pts = av.eixo.map(([x, y]) => [x * L, y * A]);
    const [ax, ay] = pts[0];
    const [bx, by] = pts[pts.length - 1];
    const comp = Math.hypot(bx - ax, by - ay);
    const dir = [(bx - ax) / comp, (by - ay) / comp];
    const leste = dir[1] > 0 ? [dir[1], -dir[0]] : [-dir[1], dir[0]];
    const meia = ((av.largura || 0.0176) * L) / 2;
    const ponto = (t) => {
      // t de 0 a 1 ao longo do eixo (pelo comprimento de cada trecho)
      const trechos = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      let resto = t * trechos.reduce((s, v) => s + v, 0);
      for (let i = 0; i < trechos.length; i += 1) {
        if (resto <= trechos[i] || i === trechos.length - 1) {
          const k = Math.min(1, resto / trechos[i]);
          return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
        }
        resto -= trechos[i];
      }
      return pts[pts.length - 1];
    };
    // A metade de baixo da avenida (a que a parada mostra): de y 0,55 a 0,87 da imagem.
    const t0 = Math.max(0, (0.55 * A - ay) / (by - ay));
    const t1 = Math.min(1, (0.87 * A - ay) / (by - ay));
    for (let i = 0; i < 46; i += 1) {
      const [x, y] = ponto(t0 + rnd() * (t1 - t0));
      const lado = meia + 4 + rnd() * 18; // nas copas, do meio-fio até uns 18 px para dentro
      const px = x + leste[0] * lado;
      const py = y + leste[1] * lado;
      const rosa = rnd() < 0.62;
      const p = el('ellipse', { class: `vida-petala ${rosa ? 'vida-petala--rosa' : 'vida-petala--branca'}`, cx: fixo(px), cy: fixo(py), rx: fixo(1.7 + rnd() * 1.1), ry: fixo(1.1 + rnd() * 0.5) });
      // Deriva: o vento leva para leste e um pouco para baixo; algumas caem no asfalto.
      const vaiAoAsfalto = rnd() < 0.4;
      const dx = vaiAoAsfalto ? -leste[0] * (10 + rnd() * 16) : 8 + rnd() * 26;
      const dy = vaiAoAsfalto ? -leste[1] * (10 + rnd() * 16) : 2 + rnd() * 9;
      p.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      p.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      p.style.setProperty('--giro', `${Math.round((rnd() - 0.5) * 540)}deg`);
      p.style.animationDuration = `${(4.2 + rnd() * 3.4).toFixed(2)}s`;
      p.style.animationDelay = `${(-rnd() * 7).toFixed(2)}s`;
      g.append(p);
    }
  }

  // ---------- mata: garças saindo das copas ----------
  // Um bando pequeno levanta voo de dentro da mata, sobe (cresce e a sombra se afasta) e sai pela tela.
  // O caminho é pensado na tela (para cima, com uma curva leve) e levado ao chão pela câmera.
  const mata = AREAS.mata;
  const gMata = mata?.contornos?.length ? grupo('mata') : null;
  const passaros = [];
  if (gMata) {
    for (let i = 0; i < 6; i += 1) {
      const sombra = el('g', { class: 'vida-sombra' });
      sombra.append(el('path', { d: 'M0 -1.2C-4 -3.4 -8.4 -2.4 -10.6 0.8C-7.2 -0.2 -3.8 0.6 0 2.4C3.8 0.6 7.2 -0.2 10.6 0.8C8.4 -2.4 4 -3.4 0 -1.2Z' }));
      const ave = el('g', { class: 'vida-passaro' });
      const asas = el('path', { class: 'asa', d: 'M0 -1.2C-4 -3.4 -8.4 -2.4 -10.6 0.8C-7.2 -0.2 -3.8 0.6 0 2.4C3.8 0.6 7.2 -0.2 10.6 0.8C8.4 -2.4 4 -3.4 0 -1.2Z' });
      const corpo = el('ellipse', { class: 'corpo', cx: 0, cy: 0.4, rx: 1.3, ry: 4.4 });
      asas.style.animationDelay = `${(-i * 0.07).toFixed(2)}s`;
      sombra.firstChild.style.animationDelay = asas.style.animationDelay;
      ave.append(asas, corpo);
      sombra.setAttribute('opacity', '0');
      ave.setAttribute('opacity', '0');
      gMata.append(sombra, ave);
      passaros.push({ ave, sombra });
    }
  }
  let bando = null;
  let proximoBando = null;
  function voarBando() {
    if (!gMata || reduzido) return;
    bando?.kill();
    const rnd = sorteio(Math.floor(performance.now()));
    const contorno = mata.contornos[0];
    const base = mata.ancora || mata.centro;
    // De onde sai: pontos da mata perto da âncora (a parte da faixa do meio que a parada mostra).
    const saidas = pontosDentro(contorno, 30, rnd)
      .filter(([x, y]) => Math.hypot(x - base[0] * L, y - base[1] * A) < 150);
    if (!saidas.length) saidas.push([base[0] * L, base[1] * A]);
    const [sx, sy] = saidas[Math.floor(rnd() * saidas.length)];
    const [tx, ty] = camera.paraTela(sx, sy);
    const { l, a } = camera.tela;
    // Para onde vai: para cima na tela, um pouco para um dos lados, até sair dela.
    const ang = (-90 + (rnd() - 0.5) * 70) * (Math.PI / 180);
    const dist = Math.hypot(l, a) * 0.85;
    const fim = camera.paraMundo(tx + Math.cos(ang) * dist, ty + Math.sin(ang) * dist);
    const curva = (rnd() - 0.5) * 0.5;
    const meio = camera.paraMundo(
      tx + Math.cos(ang) * dist * 0.5 - Math.sin(ang) * dist * curva,
      ty + Math.sin(ang) * dist * 0.5 + Math.cos(ang) * dist * curva,
    );
    // A sombra cai para baixo e à esquerda, como a das árvores da vista de cima.
    const sombraDir = [-0.55, 0.83];
    bando = gsap.timeline();
    passaros.forEach((p, i) => {
      const lado = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      const desvio = [lado * 9 + (rnd() - 0.5) * 6, Math.abs(lado) * 11 + (rnd() - 0.5) * 6];
      const pos = { t: 0 };
      const ponto = (t) => {
        const u = 1 - t;
        return [
          u * u * sx + 2 * u * t * meio[0] + t * t * fim[0] + desvio[0] * Math.min(1, t * 3),
          u * u * sy + 2 * u * t * meio[1] + t * t * fim[1] + desvio[1] * Math.min(1, t * 3),
        ];
      };
      const pintar = () => {
        const t = pos.t;
        const [x, y] = ponto(t);
        const [x2, y2] = ponto(Math.min(1, t + 0.01));
        const giro = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90;
        const sobe = Math.min(1, t * 2.2); // a altura: sobe rápido e segue
        const escala = 0.55 + sobe * 0.65;
        const afastar = 4 + sobe * 26;
        const opac = Math.min(1, t * 9) * (1 - Math.max(0, (t - 0.86) / 0.14));
        p.ave.setAttribute('transform', `translate(${fixo(x)} ${fixo(y)}) rotate(${giro.toFixed(1)}) scale(${escala.toFixed(3)})`);
        p.ave.setAttribute('opacity', opac.toFixed(3));
        p.sombra.setAttribute('transform', `translate(${fixo(x + sombraDir[0] * afastar)} ${fixo(y + sombraDir[1] * afastar)}) rotate(${giro.toFixed(1)}) scale(${(escala * 0.9).toFixed(3)})`);
        p.sombra.setAttribute('opacity', (opac * (1 - sobe * 0.5)).toFixed(3));
      };
      bando.to(pos, { t: 1, duration: 5.6 + rnd() * 1.4, ease: 'power1.in', onUpdate: pintar, onStart: pintar }, 0.15 + i * (0.12 + rnd() * 0.18));
    });
    bando.eventCallback('onComplete', () => {
      clearTimeout(proximoBando);
      proximoBando = setTimeout(voarBando, 9000 + Math.random() * 7000);
    });
  }

  let viva = null;
  let pausado = false;
  function aplicar() {
    Object.entries(grupos).forEach(([id, g]) => g.classList.toggle('is-viva', !pausado && id === viva));
  }
  return {
    // Chegou a uma parada do mapa: a vida dela começa (e a das outras para).
    entrar(id) {
      if (reduzido) return;
      viva = grupos[id] ? id : null;
      aplicar();
      clearTimeout(proximoBando);
      if (viva === 'mata' && !pausado) proximoBando = setTimeout(voarBando, 1400);
    },
    // Saiu da parada (ou abriu uma ficha): tudo para e esmaece.
    sair() {
      viva = null;
      aplicar();
      clearTimeout(proximoBando);
      bando?.kill();
      bando = null;
      passaros.forEach((p) => { p.ave.setAttribute('opacity', '0'); p.sombra.setAttribute('opacity', '0'); });
    },
    // A seção saiu da tela: as animações param sem perder a parada.
    pausar(sim) {
      if (sim === pausado) return;
      pausado = sim;
      aplicar();
      if (sim) {
        clearTimeout(proximoBando);
        bando?.pause();
      } else if (viva === 'mata') {
        if (bando?.paused()) bando.resume();
        else proximoBando = setTimeout(voarBando, 1400);
      }
    },
  };
}
