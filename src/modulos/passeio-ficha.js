// A ficha de uma área do condomínio (portaria, avenida, lotes, lagos, mata e a praia), como a dos lugares do lazer no
// Boca do Mar. Ela se abre de dentro da área tocada: a imagem nasce como um cartão sobre a área e cresce até
// ocupar a coluna dela; depois entram o texto, os fatos, as outras imagens e o "Onde fica". Fechar faz o
// caminho de volta e devolve a câmera ao ponto do passeio (quem chamou cuida disso em aoFechar).
import { AREAS } from '../dados/geometria.js';
import { AREAS_INFO, AVISOS, fonteRender as fonte, fonteVivo } from '../dados/passeio.js';

const LARGO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';

export function criarFicha({ gsap, lenis, reduzido, aoFechar, aoTrocar }) {
  const dialogo = document.querySelector('[data-ficha]');
  const html = document.documentElement;
  const largo = matchMedia(LARGO);
  const imagem = dialogo.querySelector('.ficha-imagem');
  const quadros = dialogo.querySelector('[data-ficha-quadros]');
  const legenda = dialogo.querySelector('[data-ficha-legenda]');
  const ondeCaminho = dialogo.querySelector('[data-ficha-onde]');
  const painel = dialogo.querySelector('.ficha-painel');
  const kicker = dialogo.querySelector('[data-ficha-kicker]');
  const titulo = dialogo.querySelector('[data-ficha-titulo]');
  const textoEl = dialogo.querySelector('[data-ficha-texto]');
  const fatos = dialogo.querySelector('[data-ficha-fatos]');
  const galeria = dialogo.querySelector('[data-ficha-galeria]');
  const galeriaBloco = dialogo.querySelector('[data-ficha-galeria-bloco]');
  const contador = dialogo.querySelector('[data-ficha-contador]');
  const fundo = dialogo.querySelector('.ficha-fundo');
  const anterior = dialogo.querySelector('[data-ficha-anterior]');
  const proxima = dialogo.querySelector('[data-ficha-proxima]');
  const fechar = dialogo.querySelector('[data-ficha-fechar]');
  const visita = dialogo.querySelector('[data-ficha-visita]');
  const anuncio = dialogo.querySelector('[data-ficha-anuncio]');

  let aberta = false;
  let fechando = false;
  let areaAtual = null;
  let ordem = Object.keys(AREAS_INFO);
  let origem = null;
  let imagemAtual = 0;
  let rendersAtuais = []; // as imagens da área aberta, na ordem em que aparecem (a da parte tocada primeiro)
  let idAberto = null;
  let entrada = null; // as animações de abrir e de fechar: o fechar na hora interrompe as duas
  let saida = null;
  // A troca de área anda (o esmaecer): um segundo toque seguido não repete a troca. Cada troca tem um número, e a
  // ficha que fecha ou abre de novo no meio dela a descarta.
  let trocando = false;
  let vezTroca = 0;
  let troca = null; // o esmaecer ou a volta da troca em curso

  // Render vivo (r.vivo): vídeo em loop, sem som, que só toca enquanto é a imagem da vez. Com movimento reduzido ou
  // economia de dados fica o pôster. O <source media> escolhe o arquivo de 720 ou de 1080 px.
  const semVideo = reduzido || navigator.connection?.saveData;
  function quadroDe(r, i) {
    if (r.vivo) {
      const v = document.createElement('video');
      v.className = 'ficha-quadro';
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'none';
      v.poster = fonteVivo(r.vivo, 'poster');
      v.setAttribute('aria-label', r.alt);
      v.disablePictureInPicture = true;
      if (!semVideo) {
        for (const [w, media] of [[1080, '(min-width: 1024px)'], [720, null]]) {
          const s = document.createElement('source');
          s.src = fonteVivo(r.vivo, w);
          s.type = 'video/mp4';
          if (media) s.media = media;
          v.append(s);
        }
      }
      return v;
    }
    const img = document.createElement('img');
    img.className = 'ficha-quadro';
    img.alt = r.alt;
    img.decoding = 'async';
    img.sizes = '(min-width: 1024px) 62vw, 100vw';
    img.srcset = `${fonte(r.nome, 800, r.formato)} 800w, ${fonte(r.nome, 1200, r.formato)} 1200w`;
    img.src = fonte(r.nome, 800, r.formato);
    img.width = 1200;
    img.height = 1500;
    if (i === 0) img.fetchPriority = 'high';
    return img;
  }

  // Monta o conteúdo da área (sem animar).
  function preencher(id, parte = null) {
    const base = AREAS_INFO[id];
    // A imagem da parte tocada (um dos lagos) vem primeiro; as outras seguem na ordem de sempre.
    const daParte = parte && base.porParte?.[parte];
    const info = daParte ? { ...base, renders: [...base.renders].sort((a, b) => (b.nome === daParte) - (a.nome === daParte)) } : base;
    areaAtual = id;
    imagemAtual = 0;
    rendersAtuais = info.renders;
    dialogo.dataset.area = id;
    // "04 · Lagos": o número em destaque e o nome da área.
    const [num, nome] = info.kicker.split(/\s*·\s*/);
    const kNum = document.createElement('span');
    kNum.className = 'ficha-kicker-num';
    kNum.textContent = num;
    const kNome = document.createElement('span');
    kNome.textContent = nome ?? '';
    kicker.replaceChildren(kNum, kNome);
    titulo.textContent = info.titulo;
    textoEl.textContent = info.texto;
    if (info.confirmar) textoEl.dataset.aConfirmar = info.confirmar; else delete textoEl.dataset.aConfirmar;
    fatos.replaceChildren(...info.fatos.map((f) => { const li = document.createElement('li'); li.textContent = f; return li; }));
    quadros.replaceChildren(...info.renders.map(quadroDe));
    quadros.firstElementChild?.classList.add('is-atual');
    galeria.replaceChildren(...info.renders.map((r, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ficha-miniatura';
      b.setAttribute('aria-label', `Imagem ${i + 1} de ${info.renders.length}: ${r.legenda}`);
      b.setAttribute('aria-pressed', String(i === 0));
      const m = document.createElement('img');
      m.src = r.vivo ? fonteVivo(r.vivo, 'poster') : fonte(r.nome, 800, r.formato);
      m.alt = '';
      m.loading = 'lazy';
      m.decoding = 'async';
      b.append(m);
      if (r.vivo) b.classList.add('ficha-miniatura--vivo');
      b.addEventListener('click', () => mostrarImagem(i));
      return b;
    }));
    galeriaBloco.hidden = info.renders.length < 2;
    galeria.style.setProperty('--n', String(Math.max(4, info.renders.length)));
    escreverLegenda();
    tocarAtual();
    // Onde fica: o contorno da área na vista de cima pequena.
    const contornos = AREAS[id]?.contornos || [];
    ondeCaminho.setAttribute('d', contornos.map((c) => c.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 1536).toFixed(0)} ${(y * 2752).toFixed(0)}`).join('') + 'Z').join(''));
    dialogo.querySelector('.ficha-onde').hidden = !contornos.length;
    // Anterior e próxima: as outras áreas, na ordem do passeio.
    const i = ordem.indexOf(id);
    const ant = ordem[(i - 1 + ordem.length) % ordem.length];
    const prox = ordem[(i + 1) % ordem.length];
    anterior.dataset.area = ant;
    proxima.dataset.area = prox;
    anterior.querySelector('[data-nome]').textContent = nomeCurto(ant);
    proxima.querySelector('[data-nome]').textContent = nomeCurto(prox);
  }
  const nomeCurto = (id) => AREAS_INFO[id].kicker.replace(/^\d+\s*·\s*/, '');

  function escreverLegenda() {
    const r = rendersAtuais[imagemAtual];
    const n = rendersAtuais.length;
    const t = document.createElement('span');
    t.className = 'ficha-legenda-titulo';
    t.textContent = r.legenda;
    const a = document.createElement('span');
    a.className = 'ficha-legenda-aviso';
    a.textContent = AVISOS.render;
    legenda.replaceChildren(t, a);
    contador.textContent = `${String(imagemAtual + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    // O fundo do painel: a mesma imagem, desfocada, dá a cor do lugar.
    const src = r.vivo ? fonteVivo(r.vivo, 'poster') : fonte(r.nome, 800, r.formato);
    let f = fundo.querySelector('img');
    if (!f) { f = document.createElement('img'); f.alt = ''; f.decoding = 'async'; fundo.append(f); }
    if (f.getAttribute('src') !== src) f.src = src;
  }

  // Só o vídeo da imagem da vez toca, e só com a ficha aberta; os outros param.
  function tocarAtual() {
    [...quadros.children].forEach((q, i) => {
      if (q.tagName !== 'VIDEO') return;
      if (aberta && !fechando && i === imagemAtual && !semVideo) q.play().catch(() => {});
      else q.pause();
    });
  }

  function mostrarImagem(i) {
    const lista = [...quadros.children];
    if (!lista[i] || i === imagemAtual) return;
    const de = lista[imagemAtual];
    const para = lista[i];
    imagemAtual = i;
    galeria.querySelectorAll('.ficha-miniatura').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    escreverLegenda();
    tocarAtual();
    para.classList.add('is-atual');
    if (reduzido) { de.classList.remove('is-atual'); return; }
    gsap.fromTo(para, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out', onComplete: () => { de.classList.remove('is-atual'); gsap.set(para, { clearProps: 'opacity,transform' }); } });
  }

  // A abertura (pedido do Samuel em 21/12: o círculo saiu): a imagem nasce como um cartão de cantos redondos sobre
  // a área tocada e cresce até ocupar a coluna inteira; ao fechar, volta para o mesmo cartão.
  function cartaoDaOrigem() {
    const caixa = imagem.getBoundingClientRect();
    const o = origem || { x: innerWidth / 2 - 80, y: innerHeight / 2 - 80, l: 160, a: 160 };
    const l = Math.min(caixa.width - 24, Math.max(150, o.l));
    const a = Math.min(caixa.height - 24, Math.max(150, o.a));
    const cx = (o.cx ?? o.x + o.l / 2) - caixa.left;
    const cy = (o.cy ?? o.y + o.a / 2) - caixa.top;
    const x = Math.min(Math.max(12, cx - l / 2), caixa.width - l - 12);
    const y = Math.min(Math.max(12, cy - a / 2), caixa.height - a - 12);
    return { t: y, r: caixa.width - x - l, b: caixa.height - y - a, e: x, raio: 22 };
  }
  const CHEIO = { t: 0, r: 0, b: 0, e: 0, raio: 0 };
  const cartao = ({ t, r, b, e, raio }) => `inset(${t.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${e.toFixed(1)}px round ${raio.toFixed(1)}px)`;

  function travarPagina(sim) {
    html.style.overflow = sim ? 'hidden' : '';
    if (sim) lenis?.stop();
  }

  function abrir(id, { origem: o, botao, ordem: novaOrdem, parte = null } = {}) {
    if (aberta || !AREAS_INFO[id]) return;
    aberta = true;
    fechando = false;
    pararTroca();
    gsap.set([quadros, legenda], { clearProps: 'opacity,transform' });
    idAberto = id;
    origem = o || null;
    if (novaOrdem) ordem = novaOrdem.filter((x) => AREAS_INFO[x]);
    preencher(id, parte);
    if (anuncio) anuncio.textContent = '';
    travarPagina(true);
    dialogo.showModal();
    dialogo.classList.add('is-abrindo');
    painel.scrollTop = 0;
    fechar.focus({ preventScroll: true });
    if (reduzido) {
      entrada = gsap.fromTo(dialogo, { opacity: 0 }, { opacity: 1, duration: 0.25, onComplete: () => dialogo.classList.remove('is-abrindo') });
      return;
    }
    const c = cartaoDaOrigem();
    const conteudo = painel.querySelectorAll('.ficha-entra');
    const primeiro = quadros.firstElementChild;
    const tl = gsap.timeline({ onComplete: () => { dialogo.classList.remove('is-abrindo'); gsap.set(imagem, { clearProps: 'clipPath' }); } });
    entrada = tl;
    tl.set(dialogo, { '--ficha-fundo': 0 })
      .fromTo(imagem, { clipPath: cartao(c) }, { clipPath: cartao(CHEIO), duration: 0.9, ease: 'expo.inOut' }, 0)
      .fromTo(primeiro, { scale: 1.16 }, { scale: 1, duration: 1.2, ease: 'power3.out', clearProps: 'transform' }, 0)
      .to(dialogo, { '--ficha-fundo': 1, duration: 0.5, ease: 'power1.out' }, 0.35)
      .fromTo(conteudo, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }, 0.5)
      .fromTo(dialogo.querySelector('.ficha-onde'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.8);
  }

  function fecharFicha() {
    if (!aberta || fechando) return;
    fechando = true;
    tocarAtual(); // para o vídeo da ficha
    // Fechou no meio da abertura: a entrada para aqui, senão ela segue escrevendo no conteúdo, que volta a aparecer.
    entrada?.kill();
    entrada = null;
    dialogo.classList.remove('is-abrindo');
    // E a troca de área em curso para onde está: o texto sai com o fechar, e a imagem e a legenda, que a troca
    // deixa transparentes, voltam ao normal no fim.
    pararTroca();
    const voltaPraArea = areaAtual === idAberto && origem;
    const terminar = () => {
      dialogo.close();
      dialogo.classList.remove('is-fechando');
      gsap.set([imagem, dialogo], { clearProps: 'clipPath,opacity' });
      gsap.set([quadros, legenda], { clearProps: 'opacity,transform' });
      aberta = false;
      fechando = false;
      travarPagina(false);
      aoFechar?.(areaAtual);
    };
    if (reduzido) { saida = gsap.to(dialogo, { opacity: 0, duration: 0.2, onComplete: terminar }); return; }
    dialogo.classList.add('is-fechando');
    const conteudo = painel.querySelectorAll('.ficha-entra');
    const tl = gsap.timeline({ onComplete: terminar });
    saida = tl;
    tl.to(conteudo, { opacity: 0, y: -10, duration: 0.25, ease: 'power1.in', stagger: 0.02 }, 0)
      .to(dialogo, { '--ficha-fundo': 0, duration: 0.45, ease: 'power1.in' }, 0.1);
    if (voltaPraArea) {
      tl.fromTo(imagem, { clipPath: cartao(CHEIO) }, { clipPath: cartao(cartaoDaOrigem()), duration: 0.7, ease: 'expo.inOut' }, 0.05)
        .to(imagem, { opacity: 0, duration: 0.2 }, 0.62);
    } else {
      tl.to(imagem, { opacity: 0, duration: 0.45, ease: 'power1.in' }, 0.1);
    }
  }

  // Fechar na hora, sem a animação (o "Agende sua visita" e o voltar do navegador, que levam a página para outro
  // lugar). Quem chamou recebe semAnimacao e também não anima a câmera.
  function fecharJa() {
    if (!aberta) return;
    entrada?.kill();
    saida?.kill();
    entrada = null;
    saida = null;
    pararTroca();
    dialogo.close();
    dialogo.classList.remove('is-abrindo', 'is-fechando');
    gsap.set([imagem, dialogo], { clearProps: 'clipPath,opacity' });
    gsap.set([quadros, legenda], { clearProps: 'opacity,transform' });
    aberta = false;
    tocarAtual();
    fechando = false;
    travarPagina(false);
    aoFechar?.(areaAtual, { semAnimacao: true });
  }

  // Trocar de área sem sair da ficha: o conteúdo esmaece e volta. O foco fica no botão (dá para seguir trocando) e
  // o leitor de tela ouve o nome e o título da área nova.
  function anunciar(id) {
    if (anuncio) anuncio.textContent = `${nomeCurto(id)}. ${AREAS_INFO[id].titulo}`;
  }
  // Para a troca em curso (a ficha abre de novo ou fecha): o esmaecer e a volta param onde estão e a troca não
  // segue. Quem chama devolve a imagem e a legenda ao normal.
  function pararTroca() {
    troca?.kill();
    troca = null;
    trocando = false;
    vezTroca += 1;
  }
  function trocar(id) {
    if (!aberta || fechando || trocando || id === areaAtual) return;
    if (reduzido) { preencher(id); anunciar(id); aoTrocar?.(id); return; }
    troca?.kill(); // a volta da troca anterior, se ainda anda: o esmaecer novo parte de onde ela parou
    trocando = true;
    const vez = ++vezTroca;
    const conteudo = [...painel.querySelectorAll('.ficha-entra'), quadros, legenda];
    troca = gsap.to(conteudo, {
      opacity: 0, duration: 0.25, ease: 'power1.in',
      onComplete: () => {
        if (vez !== vezTroca || !aberta || fechando) return;
        trocando = false;
        preencher(id);
        anunciar(id);
        painel.scrollTop = 0;
        troca = gsap.fromTo([...painel.querySelectorAll('.ficha-entra'), quadros, legenda], { opacity: 0, y: 12 }, {
          opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.04, clearProps: 'opacity,transform',
          onComplete: () => { if (vez === vezTroca) troca = null; },
        });
        aoTrocar?.(id);
      },
    });
  }

  fechar.addEventListener('click', fecharFicha);
  anterior.addEventListener('click', () => trocar(anterior.dataset.area));
  proxima.addEventListener('click', () => trocar(proxima.dataset.area));
  // Esc: o diálogo nativo fecharia na hora; aqui ele faz a animação de volta.
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); fecharFicha(); });
  // Setas do teclado trocam a imagem.
  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (e.target.closest('input, textarea')) return;
      const n = rendersAtuais.length;
      mostrarImagem((imagemAtual + (e.key === 'ArrowRight' ? 1 : n - 1)) % n);
      e.preventDefault();
    }
  });
  // Arrastar a imagem para o lado troca a imagem (no celular). Só com um dedo, e não com a tela ampliada pela
  // pinça: aí o dedo desloca a parte ampliada.
  let x0 = null;
  let dedo = null;
  const ampliada = () => (window.visualViewport?.scale || 1) > 1.01;
  imagem.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || ampliada()) { x0 = null; return; }
    x0 = e.clientX;
    dedo = e.pointerId;
  });
  imagem.addEventListener('pointercancel', () => { x0 = null; });
  imagem.addEventListener('pointerup', (e) => {
    if (x0 === null || e.pointerId !== dedo) return;
    const dx = e.clientX - x0;
    x0 = null;
    const n = rendersAtuais.length;
    if (Math.abs(dx) > 48 && n > 1) mostrarImagem((imagemAtual + (dx < 0 ? 1 : n - 1)) % n);
  });
  // O "Agende sua visita" fecha a ficha antes de descer.
  visita.addEventListener('click', fecharJa);
  largo.addEventListener?.('change', () => { if (aberta) gsap.set(imagem, { clearProps: 'clipPath' }); });

  return { abrir, fechar: (opcoes) => (opcoes?.semAnimacao ? fecharJa() : fecharFicha()), get aberta() { return aberta; } };
}
