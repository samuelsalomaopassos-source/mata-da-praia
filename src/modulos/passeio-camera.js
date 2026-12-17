// A câmera do drone sobre a vista de cima (a Prévia 1). O mundo é a imagem, em px dela (largura × altura).
// O estado diz que ponto do mundo fica no foco da tela (cx, cy), com que escala (s, px de tela por px do
// mundo), com que rumo (r, em graus; gira a imagem para a direção do voo apontar para cima) e com que
// inclinação (t, em graus; o drone olha um pouco para a frente, e o alto da tela fica mais longe).
// A tela desenha: translate(foco) rotateX(t) rotate(r) scale(s) translate(-centro), com perspectiva no foco.

const RAD = Math.PI / 180;
const PERSPECTIVA = 1600; // px; quanto menor, mais forte a inclinação

export function criarCamera({ chao, mundo, largura, altura, aoMudar }) {
  const W = largura;
  const H = altura;
  const estado = { cx: W / 2, cy: H / 2, s: 0.3, r: 0, t: 0, fx: 0, fy: 0 };
  let tela = { l: 1, a: 1, dpr: 1 };

  function medir() {
    tela = { l: chao.clientWidth || innerWidth, a: chao.clientHeight || innerHeight, dpr: Math.min(devicePixelRatio || 1, 3) };
    return tela;
  }
  medir();

  // Mantém a tela dentro da imagem: aproxima o bastante e empurra o centro para dentro. Os quatro cantos da tela
  // são levados ao mundo (com o rumo, a inclinação e a perspectiva); a distância entre eles no mundo é
  // proporcional a 1 / escala, então uma conta só acha a menor escala em que eles cabem na imagem.
  function cobrir(e) {
    const { l, a } = tela;
    const extensao = () => {
      const cantos = [[0, 0], [l, 0], [0, a], [l, a]].map(([x, y]) => paraMundo(x, y, e));
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      cantos.forEach(([x, y]) => {
        b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      });
      return b;
    };
    let b = extensao();
    const excesso = Math.max((b.x1 - b.x0) / W, (b.y1 - b.y0) / H);
    if (excesso > 1) {
      e.s *= excesso * 1.001;
      b = extensao();
    }
    // Se algum canto sair da imagem, o centro anda.
    if (b.x0 < 0) e.cx -= b.x0; else if (b.x1 > W) e.cx -= b.x1 - W;
    if (b.y0 < 0) e.cy -= b.y0; else if (b.y1 > H) e.cy -= b.y1 - H;
    return e;
  }

  // Do mundo (px da imagem) para a tela (px), com a mesma conta que o CSS faz.
  function paraTela(px, py, e = estado) {
    const dx = (px - e.cx) * e.s;
    const dy = (py - e.cy) * e.s;
    const c = Math.cos(e.r * RAD);
    const s = Math.sin(e.r * RAD);
    const x = dx * c - dy * s;
    const y = dx * s + dy * c;
    const ct = Math.cos(e.t * RAD);
    const st = Math.sin(e.t * RAD);
    const z = y * st;
    const k = PERSPECTIVA / (PERSPECTIVA - z);
    return [e.fx + x * k, e.fy + y * ct * k];
  }

  // Da tela para o mundo: desfaz a perspectiva, a inclinação, o rumo e a escala.
  function paraMundo(qx, qy, e = estado) {
    const ox = qx - e.fx;
    const oy = qy - e.fy;
    const ct = Math.cos(e.t * RAD);
    const st = Math.sin(e.t * RAD);
    const y = (oy * PERSPECTIVA) / (PERSPECTIVA * ct + oy * st);
    const k = PERSPECTIVA / (PERSPECTIVA - y * st);
    const x = ox / k;
    const c = Math.cos(-e.r * RAD);
    const s = Math.sin(-e.r * RAD);
    return [e.cx + (x * c - y * s) / e.s, e.cy + (x * s + y * c) / e.s];
  }

  function aplicar(e) {
    Object.assign(estado, cobrir({ ...e }));
    const { fx, fy, t, r, s, cx, cy } = estado;
    chao.style.perspectiveOrigin = `${fx.toFixed(1)}px ${fy.toFixed(1)}px`;
    mundo.style.transform = `translate3d(${fx.toFixed(2)}px,${fy.toFixed(2)}px,0) rotateX(${t.toFixed(3)}deg) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(5)}) translate3d(${(-cx).toFixed(2)}px,${(-cy).toFixed(2)}px,0)`;
    aoMudar?.(estado);
  }

  // O enquadramento de uma caixa (frações da imagem) com um rumo, dentro de uma área livre da tela
  // (a parte que o texto não cobre). maxDensidade limita o zoom: px do aparelho por px da imagem.
  function enquadrar({ caixa, rumo = 0, inclinacao = 0 }, area, { preencher = 0.9, maxDensidade = 2.4 } = {}) {
    const [x0, y0, x1, y1] = caixa;
    const w = (x1 - x0) * W;
    const h = (y1 - y0) * H;
    const c = Math.abs(Math.cos(rumo * RAD));
    const s = Math.abs(Math.sin(rumo * RAD));
    const bw = w * c + h * s;
    const bh = w * s + h * c;
    let escala = Math.min(area.l / bw, area.a / bh) * preencher;
    escala = Math.min(escala, maxDensidade / tela.dpr);
    return {
      cx: ((x0 + x1) / 2) * W,
      cy: ((y0 + y1) / 2) * H,
      s: escala,
      r: rumo,
      t: inclinacao,
      fx: area.x + area.l / 2,
      fy: area.y + area.a / 2,
    };
  }

  // O estado que aplicar() usaria, já dentro da imagem, sem mexer na tela.
  const ajustar = (e) => cobrir({ ...e });

  return { estado, medir, aplicar, ajustar, enquadrar, paraTela, paraMundo, get tela() { return tela; }, W, H };
}

// O voo de um enquadramento a outro: sobe, anda e desce (Van Wijk e Nuij, como o zoom suave dos mapas).
// rho controla quanto o drone sobe no meio do caminho: 0 não sobe; √2 é o padrão dos mapas.
export function voo(de, para, { rho = 1.1, referencia = 1000 } = {}) {
  const rho2 = rho * rho;
  const rho4 = rho2 * rho2;
  const w0 = referencia / de.s;
  const w1 = referencia / para.s;
  const dx = para.cx - de.cx;
  const dy = para.cy - de.cy;
  const d2 = dx * dx + dy * dy;
  let caminho;
  let S;
  if (d2 < 1e-6 || rho === 0) {
    S = Math.abs(Math.log(w1 / w0)) / (rho || 1);
    caminho = (t) => [de.cx + t * dx, de.cy + t * dy, w0 * Math.exp(Math.log(w1 / w0) * t)];
  } else {
    const d1 = Math.sqrt(d2);
    const b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1);
    const b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
    const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
    S = (r1 - r0) / rho;
    const coshr0 = Math.cosh(r0);
    const sinhr0 = Math.sinh(r0);
    caminho = (t) => {
      const sx = t * S;
      const u = (w0 / (rho2 * d1)) * (coshr0 * Math.tanh(rho * sx + r0) - sinhr0);
      return [de.cx + u * dx, de.cy + u * dy, (w0 * coshr0) / Math.cosh(rho * sx + r0)];
    };
  }
  // O rumo gira pelo lado mais curto.
  let dr = ((para.r - de.r) % 360 + 540) % 360 - 180;
  if (Math.abs(dr) < 1e-6) dr = 0;
  const interpolar = (t) => {
    const [cx, cy, w] = caminho(t);
    return {
      cx,
      cy,
      s: referencia / w,
      r: de.r + dr * t,
      t: de.t + (para.t - de.t) * t,
      fx: de.fx + (para.fx - de.fx) * t,
      fy: de.fy + (para.fy - de.fy) * t,
    };
  };
  interpolar.esforco = Math.abs(S) || 0; // serve para dar a duração do voo
  return interpolar;
}
