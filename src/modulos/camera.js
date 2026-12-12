// A câmera do passeio. Cada bloco de texto com data-cena-bloco traz o seu render. Quando o bloco entra,
// o render de antes avança (zoom em direção ao ponto de foco dele) e o novo entra por cima, pousando do
// zoom para o quadro. Tudo preso à rolagem. Com movimento reduzido, fica só a fusão.
// As cenas além da primeira chegam sem src (data-src) e carregam quando o bloco delas se aproxima.
const RENDER = { w: 1536, h: 2752 }; // renders da K2 Ads; data-foco é dado em frações desse quadro
const DIVIDIDO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';

// Onde o ponto de foco do render cai na tela, com object-fit: cover e o recorte da imagem servida
// (9:16 no celular, 4:5 com data-recorte no computador).
function origemDoFoco(cena, quatroCinco) {
  const quadro = cena.querySelector('.cena-quadro');
  if (!quadro) return;
  const [u, v] = (cena.dataset.foco || '0.5 0.5').split(' ').map(Number);
  const altRecorte = quatroCinco ? RENDER.w * 1.25 : Math.min(RENDER.h, (RENDER.w * 16) / 9);
  const desloc = quatroCinco ? (RENDER.h - altRecorte) * Number(cena.dataset.recorte ?? 0.5) : (RENDER.h - altRecorte) / 2;
  const vr = (v * RENDER.h - desloc) / altRecorte;
  const proporcao = quatroCinco ? 0.8 : 9 / 16;
  const ew = quadro.clientWidth;
  const eh = quadro.clientHeight;
  const dw = ew / eh > proporcao ? ew : eh * proporcao;
  const dh = dw / proporcao;
  const ox = (ew - dw) / 2 + u * dw;
  const oy = (eh - dh) / 2 + vr * dh;
  quadro.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
}

function carregar(cena) {
  if (!cena || cena.dataset.carregada) return;
  cena.dataset.carregada = '1';
  cena.querySelectorAll('source[data-srcset]').forEach((s) => {
    s.srcset = s.dataset.srcset;
    s.removeAttribute('data-srcset');
  });
  cena.querySelectorAll('img[data-src]').forEach((img) => {
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    img.removeAttribute('data-srcset');
    img.removeAttribute('data-src');
  });
}

export function iniciarCamera({ gsap, ScrollTrigger, reduzido }) {
  const cenas = new Map([...document.querySelectorAll('.cena[data-cena]')].map((c) => [c.dataset.cena, c]));
  const blocos = [...document.querySelectorAll('[data-cena-bloco]')];
  if (!cenas.size) return;
  const dividido = matchMedia(DIVIDIDO);

  const ajustar = () => cenas.forEach((c) => origemDoFoco(c, dividido.matches));
  ajustar();
  ScrollTrigger.addEventListener('refreshInit', ajustar);

  // Carrega cada cena quando o bloco dela está a uma tela e meia (no mínimo 1400 px) de distância.
  blocos.forEach((bloco) => {
    const cena = cenas.get(bloco.dataset.cenaBloco);
    if (!cena || cena.querySelector('img[src]')) return;
    ScrollTrigger.create({
      trigger: bloco,
      start: () => `top bottom+=${Math.round(Math.max(innerHeight * 1.5, 1400))}`,
      end: 'max',
      once: true,
      onEnter: () => carregar(cena),
    });
  });

  for (let i = 1; i < blocos.length; i += 1) {
    const de = cenas.get(blocos[i - 1].dataset.cenaBloco);
    const para = cenas.get(blocos[i].dataset.cenaBloco);
    if (!de || !para || de === para) continue;
    const quadroDe = de.querySelector('.cena-quadro');
    const quadroPara = para.querySelector('.cena-quadro');

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      // Quando a nova cena cobre a anterior por inteiro, a anterior sai da composição (economiza GPU).
      onUpdate() { de.style.visibility = this.progress() >= 1 ? 'hidden' : ''; },
      scrollTrigger: {
        trigger: blocos[i],
        // No celular o render aparece numa janela entre as folhas: a troca acontece enquanto ela sobe.
        start: () => (dividido.matches ? 'top 92%' : 'top bottom'),
        end: () => (dividido.matches ? 'top 28%' : 'top 15%'),
        scrub: reduzido ? true : 0.6,
        invalidateOnRefresh: true,
      },
    });
    if (!reduzido) tl.fromTo(quadroDe, { scale: 1 }, { scale: 1.6, duration: 1, immediateRender: false }, 0);
    tl.fromTo(para, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.36);
    if (!reduzido) tl.fromTo(quadroPara, { scale: 1.24 }, { scale: 1, duration: 0.68, ease: 'power1.out' }, 0.32);
  }

  // A legenda do render só aparece quando ele está na tela, sozinho.
  blocos.forEach((bloco) => {
    const cena = cenas.get(bloco.dataset.cenaBloco);
    if (!cena) return;
    ScrollTrigger.create({
      trigger: bloco,
      start: 'top 45%',
      end: 'bottom 45%',
      toggleClass: { targets: cena, className: 'is-vista' },
    });
  });
}
