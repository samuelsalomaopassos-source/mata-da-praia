// O mapa. Desde o passeio de drone (dez/2026) ele abre direto, sem o sobrevoo preso à rolagem (o voo agora é
// o passeio; DIRETO = false traz o sobrevoo de volta). Aberto: arrastar, aproximar (botões, pinça, Ctrl + roda, duplo clique,
// teclado) e tocar nos nomes das ruas para ler a origem de cada um. Tudo em transform; nada de WebGL.
import { RUAS } from '../dados/ruas.js';

const DIRETO = true; // abre direto, sem o sobrevoo de 320svh
const PROPORCAO = 2700 / 4800; // largura ÷ altura do mapa
// Caminho da câmera em frações do mapa; r é o zoom em relação ao "cobrir a tela" (r ≥ 1 nunca mostra borda).
const VOO = [
  { cx: 0.86, cy: 0.25, r: 1.8 }, // o mar, à direita dos lotes (o céu branco do desenho fica no alto)
  { cx: 0.42, cy: 0.17, r: 1.5 }, // o lago do meio
  { cx: 0.6, cy: 0.3, r: 1.4 }, // o canal
  { cx: 0.37, cy: 0.5, r: 1.3 }, // a faixa central de mata
  { cx: 0.62, cy: 0.78, r: 1.3 }, // a avenida até a ponta de baixo
];
const FOCOS = { lagos: { cx: 0.3, cy: 0.17, k: 2.6 } };

const limitarNum = (v, a, b) => Math.min(b, Math.max(a, v));

export function iniciarMapa({ gsap, ScrollTrigger, lenis, reduzido }) {
  const voo = document.querySelector('[data-mapa]');
  if (!voo) return;
  const cena = voo.querySelector('.mapa-cena');
  const janela = voo.querySelector('.mapa-janela');
  const plano = voo.querySelector('.mapa-plano');
  const camada = voo.querySelector('[data-mapa-rotulos]');
  const cartao = voo.querySelector('[data-mapa-cartao]');
  const cartaoNome = cartao.querySelector('h3');
  const cartaoTexto = cartao.querySelector('[data-mapa-cartao-texto]');
  const painel = voo.querySelector('.mapa-painel');
  const botaoRuas = voo.querySelector('[data-mapa-ruas]');
  const textoRuas = voo.querySelector('[data-mapa-ruas-texto]');
  if (botaoRuas) botaoRuas.ativo = false;
  const barra = document.querySelector('[data-barra]');
  // Computador e celular deitado: painel ao lado do mapa. Celular em pé e tablet: painel embaixo.
  const grande = matchMedia('(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)');

  // W, H: a janela; mw0, mh0: o mapa inteiro (k = 1), que cabe entre a barra e o painel; X0, Y0: o centro
  // dessa área livre, onde fica o ponto (cx, cy) do mapa.
  let W = 0, H = 0, mw0 = 0, mh0 = 0, X0 = 0, Y0 = 0;
  const vista = { cx: 0.5, cy: 0.5, k: 1 };
  let modo = reduzido || DIRETO ? 'aberto' : 'voo';
  let focoPendente = null;
  let ultimoRotulo = null;
  let ultimoFim = null; // destino da animação em curso (dois cliques seguidos no + somam)
  const kAtual = () => (gsap.isTweening(vista) && ultimoFim ? ultimoFim.k : vista.k);

  const kMax = () => (grande.matches ? 5 : 4);
  const kRotulos = () => (grande.matches ? 2.1 : 2.3);
  const kCobrir = () => Math.max(W / mw0, H / mh0);

  // ---- Rótulos das ruas (botões numa camada por cima, posicionados a cada mudança da vista) ----
  const rotulos = [];
  RUAS.forEach((rua, i) => {
    rua.rotulos.forEach(([x, y, a]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mapa-rotulo';
      b.textContent = rua.nome.replace(/^Rua |^Avenida /, (m) => (m === 'Avenida ' ? 'Av. ' : ''));
      b.setAttribute('aria-label', rua.nome);
      b.dataset.rua = String(i);
      b.tabIndex = -1;
      camada.append(b);
      rotulos.push({ b, x, y, a });
    });
  });
  // Lista acessível (e para quem prefere ler): todas as ruas com cartão.
  const lista = document.querySelector('[data-mapa-lista]');
  if (lista) {
    // Montada com textContent, sem innerHTML: o texto nunca vira código.
    lista.replaceChildren(...RUAS.map((r) => {
      const item = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = r.nome;
      dd.textContent = r.texto;
      item.append(dt, dd);
      return item;
    }));
  }

  const deslocamento = (v) => [X0 - v.cx * mw0 * v.k, Y0 - v.cy * mh0 * v.k];

  function posicionarRotulos(tx, ty, k) {
    for (const r of rotulos) {
      const px = tx + r.x * mw0 * k;
      const py = ty + r.y * mh0 * k;
      const fora = px < -80 || px > W + 80 || py < -40 || py > H + 40;
      r.b.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${r.a}deg)`;
      r.b.hidden = fora;
    }
  }

  function medir() {
    W = janela.clientWidth;
    H = janela.clientHeight;
    const topo = (barra?.offsetHeight || 72) + 16;
    const base = (grande.matches ? 0 : painel.offsetHeight) + 24;
    const lado = 16;
    mw0 = Math.min(W - lado * 2, (H - topo - base) * PROPORCAO);
    mh0 = mw0 / PROPORCAO;
    X0 = W / 2;
    Y0 = topo + (H - topo - base) / 2;
    plano.style.width = `${mw0}px`;
    plano.style.height = `${mh0}px`;
  }

  function limitar(v) {
    v.k = limitarNum(v.k, 1, kMax());
    const mw = mw0 * v.k;
    const mh = mh0 * v.k;
    // Menor que a janela: centrado na área livre. Maior: sem deixar borda aparecendo.
    v.cx = mw <= W ? 0.5 : limitarNum(v.cx, X0 / mw, 1 - (W - X0) / mw);
    v.cy = mh <= H ? 0.5 : limitarNum(v.cy, Y0 / mh, 1 - (H - Y0) / mh);
    return v;
  }

  function aplicar() {
    const { k } = vista;
    const [tx, ty] = deslocamento(vista);
    plano.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${k.toFixed(4)})`;
    cena.classList.toggle('is-perto', modo === 'aberto' && k > 1.15);
    const mostra = modo === 'aberto' && k >= kRotulos();
    janela.classList.toggle('com-rotulos', mostra);
    if (botaoRuas && botaoRuas.ativo !== mostra) {
      botaoRuas.ativo = mostra;
      botaoRuas.setAttribute('aria-pressed', String(mostra));
      // Interruptor de texto desde a noite de 21/12 ("Nomes das ruas: ligado"); ligar aproxima o mapa até os nomes.
      textoRuas.textContent = mostra ? 'ligado' : 'desligado';
    }
    rotulos.forEach((r) => { r.b.tabIndex = mostra ? 0 : -1; });
    if (mostra) posicionarRotulos(tx, ty, k);
  }

  // Leva a vista até um alvo; anima se não for movimento reduzido.
  function irPara(alvo, duracao = 0.8) {
    const fim = limitar({ ...vista, ...alvo });
    ultimoFim = fim;
    gsap.killTweensOf(vista);
    if (reduzido || duracao === 0) {
      Object.assign(vista, fim);
      aplicar();
      return;
    }
    gsap.to(vista, { ...fim, duration: duracao, ease: 'power3.inOut', onUpdate: aplicar });
  }

  // Aproxima mantendo parado o ponto da tela (px, py).
  function zoomEm(px, py, k2, duracao = 0) {
    const { k } = vista;
    const [tx, ty] = deslocamento(vista);
    const u = (px - tx) / (mw0 * k);
    const v = (py - ty) / (mh0 * k);
    const kk = limitarNum(k2, 1, kMax());
    const tx2 = px - u * mw0 * kk;
    const ty2 = py - v * mh0 * kk;
    irPara({ k: kk, cx: (X0 - tx2) / (mw0 * kk), cy: (Y0 - ty2) / (mh0 * kk) }, duracao);
  }

  // ---- Modos: voo (preso à rolagem) e aberto (a pessoa manda) ----
  function abrir() {
    if (modo === 'aberto') return;
    modo = 'aberto';
    cena.classList.add('is-aberto');
    Object.assign(vista, limitar({ cx: 0.5, cy: 0.5, k: 1 }));
    if (focoPendente) {
      irPara(focoPendente, 1.1);
      focoPendente = null;
    } else aplicar();
  }
  function voltarAoVoo() {
    if (modo === 'voo') return;
    modo = 'voo';
    cena.classList.remove('is-aberto');
    fecharCartao(false);
    gsap.killTweensOf(vista);
  }

  medir();
  limitar(vista);
  aplicar();

  if (reduzido || DIRETO) {
    cena.classList.add('is-aberto');
    voo.classList.toggle('is-direto', DIRETO);
  } else {
    // O voo: um objeto que o GSAP leva pelo caminho, preso à rolagem.
    const p = { cx: VOO[0].cx, cy: VOO[0].cy, r: VOO[0].r, f: 0 };
    const tl = gsap.timeline({
      defaults: { ease: 'power1.inOut', duration: 1 },
      scrollTrigger: {
        trigger: voo,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (st) => {
          if (st.progress >= 0.995) abrir();
          else voltarAoVoo();
        },
      },
      onUpdate: () => {
        if (modo !== 'voo') return;
        // f vai de 0 a 1 no último trecho: mistura o zoom de cobrir com a vista inteira (k = 1).
        const kc = kCobrir();
        vista.cx = p.cx;
        vista.cy = p.cy;
        vista.k = kc * p.r * (1 - p.f) + 1 * p.f;
        limitar(vista);
        aplicar();
      },
    });
    VOO.slice(1).forEach((q) => tl.to(p, { cx: q.cx, cy: q.cy, r: q.r }));
    tl.to(p, { cx: 0.5, cy: 0.5, r: 1, f: 1, duration: 1.4, ease: 'power2.inOut' });
    tl.to({}, { duration: 0.25 }); // um respiro com o mapa inteiro antes de soltar
    tl.fromTo('.mapa-intro', { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.6, ease: 'none' }, 0.35);
  }

  addEventListener('resize', () => {
    medir();
    limitar(vista);
    aplicar();
  });

  // ---- Interação (só no modo aberto) ----
  const toques = new Map();
  let arrasto = null;
  let pinca = null;

  janela.addEventListener('pointerdown', (e) => {
    if (modo !== 'aberto' || e.target.closest('.mapa-rotulo')) return;
    toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
    janela.setPointerCapture(e.pointerId);
    gsap.killTweensOf(vista);
    if (toques.size === 1) {
      arrasto = { x: e.clientX, y: e.clientY, cx: vista.cx, cy: vista.cy, moveu: false };
    } else if (toques.size === 2) {
      const [a, b] = [...toques.values()];
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), k: vista.k };
      arrasto = null;
    }
  });
  janela.addEventListener('pointermove', (e) => {
    if (!toques.has(e.pointerId)) return;
    toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = janela.getBoundingClientRect();
    if (pinca && toques.size === 2) {
      const [a, b] = [...toques.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomEm((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, pinca.k * (d / pinca.d));
    } else if (arrasto) {
      const dx = e.clientX - arrasto.x;
      const dy = e.clientY - arrasto.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) arrasto.moveu = true;
      vista.cx = arrasto.cx - dx / (mw0 * vista.k);
      vista.cy = arrasto.cy - dy / (mh0 * vista.k);
      limitar(vista);
      aplicar();
      janela.classList.add('is-arrastando');
    }
  });
  const soltar = (e) => {
    toques.delete(e.pointerId);
    if (toques.size < 2) pinca = null;
    if (!toques.size) {
      arrasto = null;
      janela.classList.remove('is-arrastando');
    }
  };
  janela.addEventListener('pointerup', soltar);
  janela.addEventListener('pointercancel', soltar);

  // Ctrl + roda (e a pinça do trackpad, que chega assim) aproxima; a roda sozinha continua rolando a página.
  janela.addEventListener('wheel', (e) => {
    if (modo !== 'aberto' || !e.ctrlKey) return;
    e.preventDefault();
    const r = janela.getBoundingClientRect();
    zoomEm(e.clientX - r.left, e.clientY - r.top, vista.k * Math.exp(-e.deltaY * 0.01));
  }, { passive: false });

  janela.addEventListener('dblclick', (e) => {
    if (modo !== 'aberto' || e.target.closest('.mapa-rotulo')) return;
    const r = janela.getBoundingClientRect();
    zoomEm(e.clientX - r.left, e.clientY - r.top, vista.k * 1.8, 0.6);
  });

  janela.addEventListener('keydown', (e) => {
    if (modo !== 'aberto') return;
    const passo = 0.12 / vista.k;
    const mapa = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
    if (mapa[e.key]) {
      e.preventDefault();
      irPara({ cx: vista.cx + mapa[e.key][0], cy: vista.cy + mapa[e.key][1] }, 0.3);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomEm(X0, Y0, kAtual() * 1.5, 0.4);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomEm(X0, Y0, kAtual() / 1.5, 0.4);
    }
  });

  voo.querySelectorAll('[data-mapa-zoom]').forEach((b) => {
    b.addEventListener('click', () => {
      const fator = Number(b.dataset.mapaZoom) > 0 ? 1.6 : 1 / 1.6;
      zoomEm(X0, Y0, kAtual() * fator, 0.5);
    });
  });
  voo.querySelector('[data-mapa-tudo]')?.addEventListener('click', () => irPara({ cx: 0.5, cy: 0.5, k: 1 }, 0.7));
  // "Ver o nome das ruas" (pedido do Samuel em 21/12: os nomes só apareciam para quem aproximava o mapa): leva a
  // vista ao meio do loteamento, já perto o bastante para os nomes aparecerem; com eles à vista, volta ao inteiro.
  botaoRuas?.addEventListener('click', () => {
    if (botaoRuas.ativo) irPara({ cx: 0.5, cy: 0.5, k: 1 }, 0.7);
    else irPara({ cx: 0.52, cy: 0.55, k: kRotulos() * 1.08 }, 0.9);
  });

  // ---- Cartão da rua ----
  function abrirCartao(i, origem) {
    const rua = RUAS[i];
    cartaoNome.textContent = rua.nome;
    cartaoTexto.textContent = rua.texto;
    if (rua.conferir) cartao.dataset.aConfirmar = 'origem do nome a conferir';
    else delete cartao.dataset.aConfirmar;
    cartao.hidden = false;
    cena.classList.add('com-cartao');
    ultimoRotulo = origem;
    rotulos.forEach((r) => r.b.classList.toggle('is-ativo', r.b.dataset.rua === String(i)));
    cartao.querySelector('[data-mapa-fechar]').focus({ preventScroll: true });
  }
  function fecharCartao(devolverFoco = true) {
    if (cartao.hidden) return;
    cartao.hidden = true;
    cena.classList.remove('com-cartao');
    rotulos.forEach((r) => r.b.classList.remove('is-ativo'));
    if (devolverFoco && ultimoRotulo && !ultimoRotulo.hidden) ultimoRotulo.focus({ preventScroll: true });
  }
  camada.addEventListener('click', (e) => {
    const b = e.target.closest('.mapa-rotulo');
    if (b) abrirCartao(Number(b.dataset.rua), b);
  });
  cartao.querySelector('[data-mapa-fechar]').addEventListener('click', () => fecharCartao());
  cena.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fecharCartao();
  });

  // ---- "Ver os lagos no mapa": rola até o mapa aberto e aproxima nos lagos ----
  document.querySelectorAll('[data-mapa-foco]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const foco = FOCOS[a.dataset.mapaFoco];
      if (!foco) return;
      e.preventDefault();
      e.stopPropagation(); // senão a âncora do Lenis leva ao começo do mapa, não ao mapa aberto
      const destino = DIRETO ? janela.getBoundingClientRect().top + scrollY : voo.getBoundingClientRect().bottom + scrollY - innerHeight + 2;
      if (modo === 'aberto' && Math.abs(scrollY - destino) < 40) {
        irPara(foco, 1);
        return;
      }
      focoPendente = foco;
      if (lenis) lenis.scrollTo(destino, { duration: 1.6 });
      else scrollTo({ top: destino, behavior: reduzido ? 'auto' : 'smooth' });
      if (reduzido) {
        irPara(foco, 0);
        focoPendente = null;
      }
    });
  });

  ScrollTrigger.addEventListener('refresh', () => {
    medir();
    limitar(vista);
    aplicar();
  });
}
