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
  const veu = dialogo.querySelector('.ficha-veu');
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
  let vezAbrir = 0; // cada abertura tem um número: a que espera a imagem e a ficha fechou antes não anima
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
    if (fundoSrc !== src) { fundoSrc = src; pintarFundo(src); }
  }

  // O desfoque do fundo é a própria imagem reduzida a 32 x 40 px num canvas que o CSS amplia: a ampliação suave faz o
  // papel do desfoque, sem filtro. O blur(42px) no tamanho cheio travava o primeiro quadro da abertura da ficha.
  let fundoSrc = '';
  const fundoTela = document.createElement('canvas');
  fundoTela.width = 32;
  fundoTela.height = 40;
  fundoTela.setAttribute('aria-hidden', 'true');
  fundo.append(fundoTela);
  const fundoMeio = document.createElement('canvas');
  fundoMeio.width = 128;
  fundoMeio.height = 160;
  function pintarFundo(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    const pronto = img.decode ? img.decode() : new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; });
    pronto.then(() => {
      if (fundoSrc !== src) return;
      // Em duas etapas, para a redução tirar a média dos pixels em vez de pular.
      fundoMeio.getContext('2d').drawImage(img, 0, 0, fundoMeio.width, fundoMeio.height);
      const ctx = fundoTela.getContext('2d');
      ctx.filter = 'saturate(1.35)';
      ctx.clearRect(0, 0, fundoTela.width, fundoTela.height);
      ctx.drawImage(fundoMeio, 0, 0, fundoTela.width, fundoTela.height);
    }).catch(() => {});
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
  // O cartão de onde a janela nasce: um retrato pequeno (4:5, como as imagens) no centro da área tocada. Antes ele
  // tinha o tamanho da área na tela, e numa área grande (os lotes enchem a tela depois da descida) a janela já
  // nascia quase cheia: a imagem só aparecia de uma vez, sem a janela crescer.
  function cartaoDaOrigem() {
    const caixa = imagem.getBoundingClientRect();
    const o = origem || { x: innerWidth / 2 - 80, y: innerHeight / 2 - 80, l: 160, a: 160 };
    const l = Math.min(caixa.width - 24, Math.max(140, Math.min(240, Math.min(o.l, o.a) * 0.45)));
    const a = Math.min(caixa.height - 24, l * 1.25);
    const cx = (o.cx ?? o.x + o.l / 2) - caixa.left;
    const cy = (o.cy ?? o.y + o.a / 2) - caixa.top;
    const x = Math.min(Math.max(12, cx - l / 2), caixa.width - l - 12);
    const y = Math.min(Math.max(12, cy - a / 2), caixa.height - a - 12);
    return { t: y, r: caixa.width - x - l, b: caixa.height - y - a, e: x, raio: 22 };
  }
  // A janela que cresce é feita só de transformações (pedido do Samuel em 21/12: o recorte animado travava e
  // piscava). A caixa da imagem encolhe até o cartão (translate + scale) e o que está dentro dela recebe a
  // transformação inversa, então a foto fica parada no lugar e só a janela cresce, como um recorte. Transformar
  // não redesenha a página: o navegador só recompõe as camadas, e a animação fica lisa até no celular.
  const dentro = [...imagem.children];
  const jan = { p: 1, de: null };
  function desenharJanela() {
    const c = jan.de;
    if (!c || jan.p >= 1) {
      imagem.style.transform = '';
      imagem.style.transformOrigin = '';
      imagem.style.borderRadius = '';
      imagem.style.willChange = '';
      dentro.forEach((el) => { el.style.transform = ''; el.style.transformOrigin = ''; });
      return;
    }
    if (!c.posto) {
      // A origem de cada filho fica no canto da caixa da imagem, para a inversa desfazer a transformação dela.
      c.posto = true;
      imagem.style.transformOrigin = '0 0';
      imagem.style.willChange = 'transform';
      dentro.forEach((el) => { el.style.transformOrigin = `${-el.offsetLeft}px ${-el.offsetTop}px`; });
    }
    const W = c.W, H = c.H, p = jan.p;
    const x = c.e * (1 - p), y = c.t * (1 - p);
    const sx = (c.l + (W - c.l) * p) / W;
    const sy = (c.a + (H - c.a) * p) / H;
    imagem.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
    const raio = 22 * (1 - p);
    imagem.style.borderRadius = `${(raio / sx).toFixed(2)}px / ${(raio / sy).toFixed(2)}px`;
    const inversa = `scale(${(1 / sx).toFixed(5)}, ${(1 / sy).toFixed(5)}) translate3d(${(-x).toFixed(2)}px, ${(-y).toFixed(2)}px, 0)`;
    dentro.forEach((el) => { el.style.transform = inversa; });
  }
  function janelaDoCartao() {
    const caixa = imagem.getBoundingClientRect();
    const c = cartaoDaOrigem();
    return { W: caixa.width, H: caixa.height, e: c.e, t: c.t, l: caixa.width - c.e - c.r, a: caixa.height - c.t - c.b };
  }
  function soltarJanela() {
    jan.p = 1;
    jan.de = null;
    desenharJanela();
  }
  // Espera a primeira imagem estar decodificada (no máximo 0,45 s), para o cartão não nascer vazio e piscar.
  // A primeira imagem da área começa a baixar e a decodificar no toque, enquanto o traço e a câmera descem (1,5 s):
  // quando a ficha abre ela já está pronta. Mesmos srcset e sizes do quadro, então o navegador usa o mesmo arquivo.
  const preparadas = new Map();
  function preparar(id, parte = null) {
    const base = AREAS_INFO[id];
    if (!base) return;
    const daParte = parte && base.porParte?.[parte];
    const r = (daParte && base.renders.find((x) => x.nome === daParte)) || base.renders[0];
    if (!r) return;
    // O fundo desfocado também já fica pintado.
    const doFundo = r.vivo ? fonteVivo(r.vivo, 'poster') : fonte(r.nome, 800, r.formato);
    if (!aberta && fundoSrc !== doFundo) { fundoSrc = doFundo; pintarFundo(doFundo); }
    if (r.vivo || preparadas.has(r.nome)) return;
    const img = new Image();
    img.decoding = 'async';
    img.sizes = '(min-width: 1024px) 62vw, 100vw';
    img.srcset = `${fonte(r.nome, 800, r.formato)} 800w, ${fonte(r.nome, 1200, r.formato)} 1200w`;
    img.src = fonte(r.nome, 800, r.formato);
    preparadas.set(r.nome, img);
    img.decode?.().catch(() => {});
  }
  function primeiraPronta() {
    const q = quadros.querySelector('.ficha-quadro.is-atual') || quadros.firstElementChild;
    const img = q?.tagName === 'IMG' ? q : null;
    if (!img) return Promise.resolve();
    const pronto = img.complete && img.naturalWidth ? (img.decode ? img.decode().catch(() => {}) : Promise.resolve()) : new Promise((ok) => {
      img.addEventListener('load', () => ok(img.decode ? img.decode().catch(() => {}) : undefined), { once: true });
      img.addEventListener('error', ok, { once: true });
    });
    return Promise.race([pronto, new Promise((ok) => setTimeout(ok, 450))]);
  }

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
    // O estado inicial vai já, antes do primeiro quadro: o cartão sobre a área, transparente, e o resto apagado.
    const conteudo = painel.querySelectorAll('.ficha-entra');
    const primeiro = quadros.querySelector('.ficha-quadro.is-atual') || quadros.firstElementChild;
    const extras = [fechar, legenda, dialogo.querySelector('.ficha-onde')];
    jan.de = janelaDoCartao();
    jan.p = 0;
    desenharJanela();
    gsap.set([veu, fundo], { opacity: 0 });
    gsap.set(imagem, { opacity: 0 });
    gsap.set(conteudo, { opacity: 0, y: 22 });
    gsap.set(extras, { opacity: 0 });
    const vez = ++vezAbrir;
    primeiraPronta().then(() => {
      if (vez !== vezAbrir || !aberta || fechando) return;
      const tl = gsap.timeline({ onComplete: () => { dialogo.classList.remove('is-abrindo'); soltarJanela(); } });
      entrada = tl;
      tl.to(imagem, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 0)
        .to(jan, { p: 1, duration: 0.85, ease: 'power3.inOut', onUpdate: desenharJanela }, 0)
        // A foto entra mais perto (1,2) e assenta: continua o mergulho da câmera, no mesmo sentido.
        .fromTo(primeiro, { scale: 1.2 }, { scale: 1, duration: 1.15, ease: 'power2.out', clearProps: 'transform' }, 0)
        .to([veu, fundo], { opacity: 1, duration: 0.55, ease: 'power1.out' }, 0.25)
        .to(conteudo, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }, 0.45)
        .to(extras, { opacity: 1, duration: 0.45, ease: 'power1.out', clearProps: 'opacity' }, 0.7);
    });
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
      soltarJanela();
      gsap.set([imagem, dialogo, veu, fundo, fechar, legenda, dialogo.querySelector('.ficha-onde')], { clearProps: 'opacity' });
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
    const extras = [fechar, legenda, dialogo.querySelector('.ficha-onde')];
    tl.to(conteudo, { opacity: 0, y: -10, duration: 0.25, ease: 'power1.in', stagger: 0.02 }, 0)
      .to(extras, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0)
      .to([veu, fundo], { opacity: 0, duration: 0.45, ease: 'power1.in' }, 0.1);
    if (voltaPraArea) {
      jan.de = janelaDoCartao();
      jan.p = 1;
      tl.to(jan, { p: 0, duration: 0.65, ease: 'power3.inOut', onUpdate: desenharJanela }, 0.05)
        .to(imagem, { opacity: 0, duration: 0.2 }, 0.55);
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
    soltarJanela();
    gsap.set([imagem, dialogo, veu, fundo, fechar, legenda, dialogo.querySelector('.ficha-onde')], { clearProps: 'opacity' });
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
  largo.addEventListener?.('change', () => { if (aberta && !fechando) soltarJanela(); });

  return { abrir, preparar, fechar: (opcoes) => (opcoes?.semAnimacao ? fecharJa() : fecharFicha()), get aberta() { return aberta; } };
}
