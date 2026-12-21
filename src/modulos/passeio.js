// O passeio de drone do Mata da Praia. A tela fica presa no alto da página enquanto o passeio está ativo,
// como no Boca do Mar: cada rolada, toque ou tecla leva à próxima parada, e depois da última a página segue
// para o mapa. Subir a página até o topo prende de novo, na parada em que ficou.
//
// O roteiro: a costa vista do satélite mergulha no alfinete e vira o condomínio visto de cima, com nuvens
// passando (sozinho, na abertura). A primeira rolada desce pelas nuvens, que se abrem na portaria filmada pelo
// drone. Dali a câmera sobe e voa pela vista de cima (a Prévia 1): avenida, lotes, lagos e mata, cada parada
// com a fala do corretor, as setinhas e as áreas que acendem e abrem a ficha. No fim, o drone sai pela
// portaria e segue a filmagem de verdade até o mar, onde entram o slogan e o "Agende sua visita".
//
// Camadas e estilos em src/estilos/passeio.css; a câmera em passeio-camera.js; as nuvens em
// passeio-nuvens.js; a ficha em passeio-ficha.js; textos em src/dados/passeio.js; medidas da Prévia 1 em
// src/dados/geometria.js; trechos de vídeo em src/dados/videos.js.
import { criarCamera, voo } from './passeio-camera.js';
import { criarNuvens } from './passeio-nuvens.js';
import { criarFicha } from './passeio-ficha.js';
import { criarVida } from './passeio-vida.js';
import { P1, AREAS, CAMERA, ROTA } from '../dados/geometria.js';
import { TRECHOS } from '../dados/videos.js';
import { PARADAS, AREAS_INFO, FIM, AVISOS, fonteRender, fonteVivo } from '../dados/passeio.js';

const DIVIDIDO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';
const PINO_COSTA = [0.498, 0.4996]; // a ponta do alfinete na Prévia 2 (a costa vista do satélite)
const RUMO_DEITADO = -90; // tela deitada: a vista de cima (em pé) gira, e a portaria fica no alto, à direita
const RUMO_NORTE_A_DIREITA = 90; // tela deitada, nas paradas que não cabem no rumo do voo
const TAXA_MAXIMA = 2; // rolar de novo durante um trecho acelera até 2x
const ORDEM_AREAS = ['portaria', 'avenida', 'lotes', 'lagos', 'mata', 'praia'];

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = (v) => v * v * (3 - 2 * v);

// Ponto dentro de um polígono (frações da imagem).
function dentro([x, y], pontos) {
  let sim = false;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    const [xi, yi] = pontos[i];
    const [xj, yj] = pontos[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) sim = !sim;
  }
  return sim;
}
function caixaDe(contornos) {
  let x0 = 1; let y0 = 1; let x1 = 0; let y1 = 0;
  contornos.flat().forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  return [x0, y0, x1, y1];
}

export function iniciarPasseio({ gsap, ScrollTrigger, lenis, reduzido }) {
  const secao = document.querySelector('[data-passeio]');
  if (!secao) return null;
  const html = document.documentElement;
  const $ = (s) => secao.querySelector(s);
  const palco = $('.passeio-palco');
  // Quem usa o mouse ou o dedo não vê o contorno de foco que o passeio devolve às setinhas; quem usa o teclado vê.
  addEventListener('pointerdown', () => palco.classList.add('por-ponteiro'), true);
  addEventListener('keydown', () => palco.classList.remove('por-ponteiro'), true);
  const chao = $('.passeio-chao');
  const mundo = $('.passeio-mundo');
  const p1 = $('.passeio-p1');
  const satelite = $('[data-satelite]');
  const sateliteImg = satelite?.querySelector('img');
  const filme = $('[data-filme]');
  const filmeCamada = filme.querySelector('.passeio-filme-camada');
  const quadro = filme.querySelector('.passeio-filme-quadro');
  const placa = filme.querySelector('.passeio-filme-placa');
  const onda = $('.passeio-onda'); // as linhas de onda da saída // a cópia de borda esfumada do último quadro (a subida)
  const video = filme.querySelector('video');
  const nuvensCanvas = $('.passeio-nuvens');
  const veu = $('.passeio-veu');
  const tracos = $('.passeio-tracos');
  const tracoEscolha = tracos.querySelector('.traco-escolha');
  const tracosAreas = tracos.querySelector('[data-tracos-areas]');
  const tracosSetas = tracos.querySelector('[data-tracos-setas]');
  const camadaSetas = $('[data-setas]');
  const texto = $('[data-texto]');
  const aviso = $('[data-aviso]');
  const navegacao = $('.passeio-paradas');
  const listaParadas = $('[data-paradas]');
  const dica = $('.passeio-dica');
  const dividido = matchMedia(DIVIDIDO);
  const celular = () => !dividido.matches;

  // ---------- o roteiro ----------
  const por = Object.fromEntries(PARADAS.map((p) => [p.id, p]));
  const trecho = (id) => TRECHOS.find((t) => t.id === id);
  const saidas = TRECHOS.filter((t) => /^saida/.test(t.id));
  const marcaPerto = Object.fromEntries((por.perto?.marcas || []).map((m) => [m.id, m]));
  // O vídeo já traz pinos com os nomes gravados: só ganham setinha as marcas em que ela acrescenta algo. A marca
  // com área (a praia) vira botão e abre a ficha dela.
  const setasDoTrecho = (t) => (t.marcas || []).filter((m) => marcaPerto[m.id] && !m.detalheNoVideo)
    .map((m) => ({ marca: m.id, rotulo: marcaPerto[m.id].rotulo, detalhe: marcaPerto[m.id].detalhe, area: marcaPerto[m.id].area, link: marcaPerto[m.id].link, textoLink: marcaPerto[m.id].textoLink }));
  const chegadaFilmada = trecho('chegada');
  const PASSOS = [
    { id: 'chegada', tipo: 'alto', texto: por.chegada },
    chegadaFilmada
      ? { id: 'portaria', tipo: 'filme', trecho: chegadaFilmada, texto: por.portaria, areas: por.portaria.areas,
        setas: por.portaria.setas.map((s) => ({ ...s, marca: 'portaria' })) }
      : { id: 'portaria', tipo: 'mapa', camera: 'portaria', texto: por.portaria, areas: por.portaria.areas, setas: por.portaria.setas },
    ...['avenida', 'lotes', 'lagos', 'mata'].map((id) => ({
      id, tipo: 'mapa', camera: id, texto: por[id], areas: por[id].areas, setas: por[id].setas,
    })),
    ...saidas.map((t, i) => {
      const ultimo = i === saidas.length - 1;
      return {
        id: ultimo ? 'fim' : `perto-${i + 1}`,
        grupo: ultimo ? null : 'perto',
        tipo: 'filme',
        trecho: t,
        setas: setasDoTrecho(t),
        areas: [...new Set(setasDoTrecho(t).map((s) => s.area).filter(Boolean))],
        texto: ultimo ? { numero: FIM.numero, menu: FIM.menu, titulo: FIM.slogan, fala: FIM.texto, fim: true } : por.perto,
      };
    }),
  ];
  const indiceDe = (id) => PASSOS.findIndex((p) => p.id === id);

  // ---------- câmera, nuvens e ficha ----------
  const camera = criarCamera({ chao, mundo, largura: P1.largura, altura: P1.altura, aoMudar: () => redesenhar() });
  const alvo = AREAS.portaria?.centro || [0.752, 0.879];
  const nuvens = criarNuvens(nuvensCanvas, { reduzido, alvo: { x: alvo[0], y: alvo[1] } });
  const ficha = criarFicha({ gsap, lenis, reduzido, aoFechar: fichaFechou });
  const vida = criarVida({ mundo, gsap, camera, reduzido }); // a água, as pétalas e as garças de cada parada

  let atual = 0; // a parada em que o passeio está (ou para onde está indo)
  let ocupado = false;
  let corrida = 0; // cada transição tem um número; uma nova faz a anterior parar onde estiver
  let animacoes = []; // tweens da transição em curso (para acelerar ou concluir)
  let terminarFilme = null;
  let ativo = false; // a tela está presa no passeio
  let pulando = false;
  let introducao = true;
  let acesa = null; // { id, parte }: o contorno aceso
  let escolhida = null; // a área aberta na ficha
  let nevoa = 0; // nuvens: 0 paradas no alto; nuvens.pico cobrem a tela; 1 abertas (descemos)
  let nevoaDesenhada = -1;
  let veuCoberto = 0;
  let base = null; // a câmera na parada, sem o balanço do drone
  let pairarDesde = 0;
  let filmeZoom = 1;
  let filmeOrigem = null;
  let rumoNuvens = 0;
  let geracaoFilme = 0;
  let palcoVisivel = true;
  let remontarDepois = false; // a tela mudou de tamanho quando não dava para refazer a parada (abertura, ficha, descida)

  // A área livre da tela, onde a caixa de cada parada precisa caber (o texto fica embaixo ou à esquerda).
  function areaLivre() {
    const { l, a } = camera.tela;
    const barra = dividido.matches ? 88 : 72;
    if (dividido.matches) {
      const x = Math.min(l * 0.36, 560);
      const direita = l >= 1024 ? 170 : 48;
      return { x, y: barra, l: Math.max(220, l - x - direita), a: Math.max(200, a - barra - 40) };
    }
    return { x: 12, y: barra + 4, l: l - 24, a: Math.max(180, a - barra - 310) };
  }

  // O enquadramento de cada parada no chão. No alto, a tela deitada gira a vista de cima (que é em pé).
  function enquadramento(chave) {
    const { l, a } = camera.tela;
    if (chave === 'alto') {
      const rumo = l > a * 1.05 ? RUMO_DEITADO : 0;
      return camera.enquadrar({ caixa: CAMERA.alto?.caixa || [0, 0, 1, 1], rumo, inclinacao: 0 }, { x: 0, y: 0, l, a }, { preencher: 1, maxDensidade: 9 });
    }
    const c = CAMERA[chave];
    const area = areaLivre();
    const [x0, y0, x1, y1] = c.caixa;
    const setas = PASSOS.find((p) => p.tipo === 'mapa' && p.camera === chave)?.setas || [];
    const naArea = ([x, y]) => x >= area.x && x <= area.x + area.l && y >= area.y && y <= area.y + area.a;
    // A nota de um rumo, depois que a câmera se ajusta para não mostrar fora da imagem: cada setinha da parada que
    // fica na área livre vale 1, e a parte da caixa que fica nela (uma grade de 9 x 9 pontos) vale até 1.
    const tentar = (rumo) => {
      const e = camera.ajustar(camera.enquadrar({ caixa: c.caixa, rumo, inclinacao: c.inclinacao ?? 10 }, area));
      let dentro = 0;
      for (let i = 0; i <= 8; i += 1) {
        for (let k = 0; k <= 8; k += 1) {
          if (naArea(camera.paraTela((x0 + ((x1 - x0) * i) / 8) * P1.largura, (y0 + ((y1 - y0) * k) / 8) * P1.altura, e))) dentro += 1;
        }
      }
      const comSeta = setas.filter((sx) => {
        const p = ancoraDe(sx);
        return p && naArea(camera.paraTela(p[0] * P1.largura, p[1] * P1.altura, e));
      }).length;
      return { e, nota: comSeta + dentro / 81 };
    };
    // O drone olha na direção do voo (o rumo da parada). A vista de cima é em pé e o texto cobre um lado da tela,
    // então nem toda área cabe nesse rumo: se outra vista mostrar bem mais (ou mais setinhas), o drone gira. Na tela em pé, para a
    // vista em pé mais perto (o norte ou o sul em cima); na deitada, um quarto de volta, com o norte à direita,
    // longe do texto (os lagos ficam no norte).
    const rumo = c.rumo || 0;
    const noRumo = tentar(rumo);
    const outra = tentar(l > a ? RUMO_NORTE_A_DIREITA : Math.round(rumo / 180) * 180);
    return (outra.nota >= noRumo.nota + 0.12 ? outra : noRumo).e;
  }

  // ---------- as nuvens ----------
  // O canvas gira junto com a vista do alto (tela deitada) e a câmera das nuvens começa onde a do alto está:
  // assim, na descida, o chão e as nuvens andam juntos.
  function sincronizarNuvens() {
    const { l, a } = camera.tela;
    const alto = camera.ajustar(enquadramento('alto'));
    rumoNuvens = alto.r;
    const deitado = Math.abs(Math.round(rumoNuvens / 90)) % 2 === 1;
    const w = deitado ? a : l;
    const h = deitado ? l : a;
    Object.assign(nuvensCanvas.style, {
      width: `${w}px`, height: `${h}px`, left: `${(l - w) / 2}px`, top: `${(a - h) / 2}px`,
      transform: rumoNuvens ? `rotate(${rumoNuvens}deg)` : '',
    });
    const cobre = Math.max(w / P1.largura, h / P1.altura);
    nuvens.apontar({ inicio: { x: alto.cx / P1.largura, y: alto.cy / P1.altura }, zoomInicio: Math.max(1, alto.s / cobre) });
  }
  // A câmera do chão que as nuvens usam no progresso p (só até o pico; depois o chão some atrás do branco).
  function estadoDasNuvens(p) {
    const c = nuvens.camera(Math.min(p, nuvens.pico));
    const { l, a } = camera.tela;
    return { cx: c.centro[0], cy: c.centro[1], s: c.escala, r: rumoNuvens, t: 0, fx: l / 2, fy: a / 2 };
  }
  function nevoaAte(para, duracao, ease, { guiar = false } = {}) {
    return new Promise((ok) => {
      const p = { v: nevoa };
      const tw = gsap.to(p, {
        v: para,
        duration: reduzido ? 0.01 : duracao,
        ease,
        onUpdate: () => {
          nevoa = p.v;
          if (guiar && nevoa <= nuvens.pico + 1e-6) camera.aplicar(estadoDasNuvens(nevoa));
        },
        onComplete: ok,
        onInterrupt: ok,
      });
      animacoes.push(tw);
    });
  }

  // ---------- contornos e setinhas ----------
  const svg = (nome, attrs = {}) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', nome);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  function contornoDaParte(a, parte) {
    const p = a?.partes?.[parte];
    if (!p) return null;
    if (p.contorno) return p.contorno;
    const nomes = Object.keys(a.partes);
    return a.contornos?.length === nomes.length ? a.contornos[nomes.indexOf(parte)] : null;
  }
  function contornosDe(id, parte = null) {
    const a = AREAS[id];
    if (!a) return [];
    const c = parte && contornoDaParte(a, parte);
    return c ? [c] : a.contornos || [];
  }
  const centroDe = (id, parte) => AREAS[id]?.partes?.[parte]?.centro || AREAS[id]?.centro;
  const ancoraDe = (s) => (s.parte && AREAS[s.area]?.partes?.[s.parte]?.ancora) || AREAS[s.area]?.ancora;

  const tracosDeArea = {};
  Object.keys(AREAS).forEach((id) => {
    const g = svg('g', { class: 'traco-area', 'data-area': id });
    g.append(svg('path', { class: 'traco-area-brilho' }), svg('path', { class: 'traco-area-linha' }));
    tracosAreas.append(g);
    tracosDeArea[id] = g;
  });
  function caminho(pontos) {
    return `${pontos.map(([u, v], i) => {
      const [x, y] = camera.paraTela(u * P1.largura, v * P1.altura);
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join('')}Z`;
  }
  function desenharArea(id, parte) {
    const d = contornosDe(id, parte).map(caminho).join('');
    tracosDeArea[id]?.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    return d;
  }
  function desenharEscolha() {
    const { l, a } = camera.tela;
    tracoEscolha.setAttribute('d', `M-40 -40H${l + 40}V${a + 40}H-40Z${desenharArea(escolhida.id, escolhida.parte)}`);
  }

  // Onde fica na tela um ponto do último quadro do filme (o vídeo cobre a tela: object-fit: cover).
  const formatoDe = (t) => (celular() ? t.celular : t.computador);
  // A marca do vídeo para onde a setinha de uma parada filmada aponta.
  const marcaDaSeta = (passo, s) => (passo.tipo === 'filme' ? passo.trecho?.marcas?.find((x) => x.id === s.marca) : null);
  // Paradas filmadas em que o nome gravado no vídeo fica embaixo: o texto vai para o alto.
  const textoNoAlto = (passo) => passo.tipo === 'filme' && Boolean(passo.trecho?.textoNoAlto?.[celular() ? 'celular' : 'computador']);
  function pontoDoFilme([u, v], formato) {
    const { l, a } = camera.tela;
    const k = Math.max(l / formato.w, a / formato.h);
    const x = (l - formato.w * k) / 2 + u * formato.w * k;
    const y = (a - formato.h * k) / 2 + v * formato.h * k;
    const [ox, oy] = filmeOrigem || [l / 2, a / 2];
    return [ox + (x - ox) * filmeZoom, oy + (y - oy) * filmeZoom];
  }
  function pontoDaSeta(passo, s) {
    if (passo.tipo === 'filme') {
      const m = marcaDaSeta(passo, s);
      if (!m) return null;
      return pontoDoFilme(celular() ? m.celular : m.computador, formatoDe(passo.trecho));
    }
    const a = ancoraDe(s);
    return a ? camera.paraTela(a[0] * P1.largura, a[1] * P1.altura) : null;
  }

  // As setinhas da parada: rótulo, linha e ponto. As que abrem uma ficha são botões.
  let setasAtuais = [];
  function montarSetas(passo) {
    camadaSetas.replaceChildren();
    tracosSetas.replaceChildren();
    setasAtuais = (passo.setas || []).map((s) => {
      const abre = Boolean(s.area && AREAS_INFO[s.area]);
      const marca = marcaDaSeta(passo, s);
      const lado = marca?.lado?.[celular() ? 'celular' : 'computador'] || 'acima';
      const deLado = lado === 'esquerda' || lado === 'direita';
      // A que leva a outro site (o do shopping) é um link, que abre numa aba nova.
      const leva = !abre && Boolean(s.link);
      const el = document.createElement(abre ? 'button' : leva ? 'a' : 'p');
      // No fim (o mar filmado), a setinha da praia vai sem placa: alfinete com texto (interface.css, .seta--livre).
      el.className = `seta${abre || leva ? ' seta--botao' : ''}${deLado ? '' : ' seta--centro'}${marca?.nomeNoVideo ? ' seta--legenda' : ''}${passo.id === 'fim' ? ' seta--livre' : ''}`;
      if (leva) {
        el.href = s.link;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      }
      if (deLado) el.dataset.lado = lado;
      if (abre) {
        el.type = 'button';
        el.dataset.area = s.area;
        if (s.parte) el.dataset.parte = s.parte;
        el.setAttribute('aria-haspopup', 'dialog');
      }
      const rotulo = document.createElement('span');
      // Com o nome já escrito no vídeo, ele fica só para o leitor de tela e a setinha mostra o detalhe.
      rotulo.className = marca?.nomeNoVideo ? 'seta-rotulo so-leitor' : 'seta-rotulo';
      rotulo.textContent = s.rotulo;
      el.append(rotulo);
      if (s.detalhe) {
        const d = document.createElement('span');
        d.className = 'seta-detalhe';
        d.textContent = s.detalhe;
        if (s.confirmar) d.dataset.aConfirmar = s.confirmar;
        el.append(d);
      }
      if (abre || leva) {
        // O "Ver de perto" é o mesmo link de texto com seta do resto do site (a seta vem do CSS; inclinada no link
        // que sai do site).
        const v = document.createElement('span');
        v.className = 'seta-ver link-seta';
        if (leva) v.dataset.fora = '';
        v.append(textoDoLink(leva ? s.textoLink || 'Ver o site' : 'Ver de perto'));
        el.append(v);
        if (leva) {
          const aviso = document.createElement('span');
          aviso.className = 'so-leitor';
          aviso.textContent = ' (abre em outra aba)';
          el.append(aviso);
        }
      }
      camadaSetas.append(el);
      // No pino do vídeo, a linha sai do alto da cabeça dele, sem a bolinha da setinha por cima.
      const g = svg('g', { class: marca?.pino ? 'traco-seta traco-seta--pino' : 'traco-seta' });
      const linha = svg('line');
      const anel = svg('circle', { class: 'anel', r: 7 });
      const ponto = svg('circle', { class: 'ponto', r: 4 });
      g.append(linha, anel, ponto);
      tracosSetas.append(g);
      return { dados: s, el, g, linha, anel, ponto, lado, folga: marca?.pino ? 0 : 6, w: el.offsetWidth, h: el.offsetHeight };
    });
    posicionarSetas(passo);
  }

  // O que as setinhas não podem cobrir: o texto da parada e os traços das paradas, na medida do palco. A medida é
  // guardada e refeita quando o texto muda ou a tela muda de tamanho (medir a cada quadro da câmera pesaria).
  let reservados = null;
  function medirReservados() {
    const pr = palco.getBoundingClientRect();
    reservados = [texto, navegacao].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height };
    }).filter((r) => r.w > 0 && r.h > 0);
  }
  const encobre = (r, x, y, folga = 8) => x > r.x - folga && x < r.x + r.w + folga && y > r.y - folga && y < r.y + r.h + folga;

  function posicionarSetas(passo = PASSOS[atual]) {
    const { l, a } = camera.tela;
    const topo = (dividido.matches ? 88 : 72) + 4;
    if (!reservados) medirReservados();
    const ocupados = [...reservados];
    const some = (s) => {
      s.fora = true;
      s.el.style.transform = 'translate3d(-9999px,0,0)';
      s.g.style.display = 'none';
    };
    setasAtuais.forEach((s) => {
      const p = pontoDaSeta(passo, s.dados);
      // Fora da tela ou atrás do texto, a setinha some. Para voltar, o ponto precisa entrar 12 px: assim a câmera
      // flutuando não faz a setinha piscar na borda.
      const m = s.fora ? 12 : 0;
      if (!p || p[0] < 8 + m || p[0] > l - 8 - m || p[1] < topo + m || p[1] > a - 8 - m || reservados.some((r) => encobre(r, p[0], p[1], 8 + m))) {
        some(s);
        return;
      }
      const { w, h, lado, folga } = s;
      const bate = (x, y) => ocupados.some((o) => x < o.x + o.w + 12 && x + w + 12 > o.x && y < o.y + o.h + 8 && y + h + 8 > o.y);
      const cabe = (x, y) => x >= 8 && x + w <= l - 8 && y >= topo && y + h <= a - 8;
      // Ao lado do ponto, na altura dele, numa linha de 40 px (dy desce ou sobe o rótulo).
      const deLado = (dir, dy = 0) => {
        const x = dir > 0 ? p[0] + 40 : p[0] - 40 - w;
        const y = limitar(p[1] - h / 2 + dy, topo, a - h - 8);
        return { x, y, inicio: [p[0] + dir * folga, p[1]], fim: [dir > 0 ? x : x + w, limitar(p[1], y + 6, y + h - 6)] };
      };
      // Acima ou abaixo do ponto, numa linha de 64 px ou mais.
      const naVertical = (sobe, comprimento = 64) => {
        const x = limitar(p[0] - w / 2, 8, l - w - 8);
        const y = sobe ? p[1] - comprimento - h : p[1] + comprimento;
        return { x, y, inicio: [p[0], p[1] + (sobe ? -folga : folga)], fim: [limitar(p[0], x + 4, x + w - 4), sobe ? y + h : y] };
      };
      // Os lugares, do preferido ao último recurso, sempre perto do ponto. O primeiro que couber sem bater em outro
      // rótulo, no texto ou na navegação fica. Se nenhum couber, a setinha some (melhor que um rótulo longe do ponto).
      const passo2 = h + 10;
      let lugares;
      if (lado === 'esquerda' || lado === 'direita') {
        const dir = lado === 'direita' ? 1 : -1;
        lugares = [deLado(dir), deLado(dir, passo2), deLado(dir, -passo2), deLado(-dir), naVertical(true), naVertical(false)];
      } else {
        const sobe = lado !== 'abaixo' && p[1] - topo > h + 80;
        lugares = [naVertical(sobe), naVertical(sobe, 64 + passo2), naVertical(!sobe), naVertical(!sobe, 64 + passo2), deLado(-1), deLado(1)];
      }
      const lugar = lugares.find((c) => cabe(c.x, c.y) && !bate(c.x, c.y));
      if (!lugar) {
        some(s);
        return;
      }
      s.fora = false;
      s.g.style.display = '';
      const { x, y, inicio, fim } = lugar;
      ocupados.push({ x, y, w, h });
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      s.linha.setAttribute('x1', inicio[0].toFixed(1));
      s.linha.setAttribute('y1', inicio[1].toFixed(1));
      s.linha.setAttribute('x2', fim[0].toFixed(1));
      s.linha.setAttribute('y2', fim[1].toFixed(1));
      [s.anel, s.ponto].forEach((c) => { c.setAttribute('cx', p[0].toFixed(1)); c.setAttribute('cy', p[1].toFixed(1)); });
    });
  }

  function mostrarSetas(sim) {
    setasAtuais.forEach((s, i) => {
      clearTimeout(s.espera);
      if (sim && !s.fora) {
        s.espera = setTimeout(() => { s.el.classList.add('is-visivel'); s.g.classList.add('is-visivel'); }, reduzido ? 0 : 160 + i * 140);
      } else {
        s.el.classList.remove('is-visivel');
        s.g.classList.remove('is-visivel');
      }
    });
  }

  // A cada mudança da câmera: o contorno aceso e as setinhas acompanham o chão, uma vez por quadro. O que muda no
  // ticker do GSAP (o voo, a descida, o balanço) é desenhado no fim do mesmo quadro, junto com o chão (veja o
  // gsap.ticker lá embaixo); o que muda fora dele, no quadro seguinte.
  let marcasSujas = false;
  let quadroPendente = false;
  function desenharMarcas() {
    marcasSujas = false;
    if (acesa) desenharArea(acesa.id, acesa.parte);
    if (escolhida && AREAS[escolhida.id]) desenharEscolha();
    if (PASSOS[atual].tipo === 'mapa' && setasAtuais.length) posicionarSetas();
  }
  function redesenhar() {
    marcasSujas = true;
    if (quadroPendente) return;
    quadroPendente = true;
    requestAnimationFrame(() => {
      quadroPendente = false;
      if (marcasSujas) desenharMarcas();
    });
  }

  // ---------- áreas: acender e escolher ----------
  function acender(id, parte = null) {
    if (acesa?.id === id && acesa?.parte === parte) return;
    if (acesa && !(escolhida && escolhida.id === acesa.id)) tracosDeArea[acesa.id]?.classList.remove('is-acesa');
    acesa = id && tracosDeArea[id] ? { id, parte } : null;
    if (acesa) {
      desenharArea(id, parte);
      tracosDeArea[id].classList.add('is-acesa');
    }
    setasAtuais.forEach((s) => s.el.classList.toggle('is-realce', Boolean(acesa) && s.dados.area === id && (!parte || s.dados.parte === parte)));
  }

  function areaNoPonto(x, y) {
    const passo = PASSOS[atual];
    if (passo.tipo === 'filme') {
      // No filme, a área é a marca: vale tocar perto dela.
      const s = setasAtuais.find((x2) => x2.dados.area && !x2.fora);
      const p = s && pontoDaSeta(passo, s.dados);
      return p && Math.hypot(p[0] - x, p[1] - y) < 70 ? { id: s.dados.area, parte: s.dados.parte || null } : null;
    }
    if (passo.tipo !== 'mapa') return null;
    const [mx, my] = camera.paraMundo(x, y);
    const ponto = [mx / P1.largura, my / P1.altura];
    for (const id of passo.areas || []) {
      const a = AREAS[id];
      if (!a || !AREAS_INFO[id]) continue;
      const nomes = Object.keys(a.partes || {});
      const lista = a.contornos || [];
      const i = lista.findIndex((c) => dentro(ponto, c));
      if (i >= 0) return { id, parte: nomes.length === lista.length ? nomes[i] : null };
    }
    return null;
  }

  palco.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || ocupado || introducao || ficha.aberta) return;
    const seta = e.target.closest?.('.seta[data-area]');
    const alvoArea = seta ? { id: seta.dataset.area, parte: seta.dataset.parte || null } : areaNoPonto(e.clientX, e.clientY);
    if (PASSOS[atual].tipo === 'mapa') acender(alvoArea?.id || null, alvoArea?.parte || null);
    palco.classList.toggle('sobre-area', Boolean(alvoArea));
  });
  palco.addEventListener('pointerleave', () => {
    if (!escolhida) acender(null);
    palco.classList.remove('sobre-area');
  });

  // Toque ou clique: numa setinha que abre ficha, ou numa área do mapa.
  let toqueInicio = null;
  palco.addEventListener('pointerdown', (e) => {
    toqueInicio = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' || ocupado || introducao || ficha.aberta || PASSOS[atual].tipo !== 'mapa') return;
    const seta = e.target.closest?.('.seta[data-area]');
    const area = seta ? { id: seta.dataset.area, parte: seta.dataset.parte || null } : areaNoPonto(e.clientX, e.clientY);
    if (area) acender(area.id, area.parte);
  });
  palco.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') setTimeout(() => { if (!escolhida) acender(null); }, 400);
  });
  palco.addEventListener('pointercancel', () => { if (!escolhida) acender(null); });
  camadaSetas.addEventListener('focusin', (e) => {
    const seta = e.target.closest?.('.seta[data-area]');
    if (seta && !ocupado && PASSOS[atual].tipo === 'mapa') acender(seta.dataset.area, seta.dataset.parte || null);
  });
  camadaSetas.addEventListener('focusout', () => { if (!escolhida) acender(null); });
  palco.addEventListener('click', (e) => {
    if (ocupado || introducao || ficha.aberta) return;
    const seta = e.target.closest('.seta[data-area]');
    if (seta) { abrirArea(seta.dataset.area, seta.dataset.parte || null, seta); return; }
    if (e.target.closest('a, button')) return;
    if (toqueInicio && Math.hypot(e.clientX - toqueInicio[0], e.clientY - toqueInicio[1]) > 12) return;
    const area = areaNoPonto(e.clientX, e.clientY);
    if (area) abrirArea(area.id, area.parte, null);
  });

  // A escolha: o contorno acende e se desenha, o resto escurece, a câmera desce e a ficha se abre da área.
  async function abrirArea(id, parte = null, botao = null) {
    if (!AREAS_INFO[id] || ocupado || introducao || ficha.aberta) return;
    const vez = vezSolto;
    paradaPedida = -1;
    ocupado = true;
    animacoes = [];
    const passo = PASSOS[atual];
    vida.sair();
    escolhida = { id, parte, botao };
    palco.classList.add('tem-escolha');
    setasAtuais.forEach((s) => s.el.classList.toggle('is-escolhida', s.dados.area === id && (!parte || s.dados.parte === parte)));
    ficha.preparar(id, parte); // a primeira imagem baixa enquanto a câmera desce
    let origem;
    if (passo.tipo === 'mapa' && AREAS[id]) {
      acender(id, parte);
      tracosDeArea[id].classList.add('is-escolhida');
      desenharEscolha();
      const linha = tracosDeArea[id].querySelector('.traco-area-linha');
      const comprimento = linha.getTotalLength?.() || 0;
      let tracado = Promise.resolve();
      if (!reduzido && comprimento) {
        const tracejado = { v: comprimento };
        linha.style.strokeDasharray = `${comprimento}`;
        tracado = new Promise((ok) => gsap.to(tracejado, {
          v: 0, duration: 0.55, ease: 'power2.inOut', onUpdate: () => { linha.style.strokeDashoffset = `${tracejado.v}`; }, onComplete: ok, onInterrupt: ok,
        })).then(() => { linha.style.strokeDasharray = ''; linha.style.strokeDashoffset = ''; });
      }
      // A descida (pedido do Samuel na noite de 21/12: "dar um zoom antes de abrir o quadradinho", "parece que você
      // está indo para perto"). Antes era tudo em fila, com pausas: o traço (0,6 s), um voo que só deslizava (a área
      // ficava com 62% da tela) e depois a ficha. Agora é um gesto só: o traço começa, a câmera mergulha na área
      // acelerando, e o cartão da ficha nasce no meio do mergulho, sobre a área, enquanto a câmera ainda desce. O
      // alvo é o centro da área (ou da parte) no meio da tela, pelo menos 2,2 vezes mais perto do que a parada: uma
      // área comprida, como a avenida, já enche a tela e quase não aproximava. O teto é o mesmo das paradas (2,4 px
      // do aparelho por px do mapa): mais perto que isso, a camada do mapa fica grande demais para a memória de vídeo
      // de um tablet (foi o que derrubou o Safari do iPad no site do shopping).
      const lista = contornosDe(id, parte);
      const { l, a, dpr } = camera.tela;
      const perto = camera.enquadrar(
        { caixa: caixaDe(lista), rumo: camera.estado.r, inclinacao: Math.min(camera.estado.t + 12, 26) },
        { x: 0, y: 0, l, a },
        { preencher: 1.3 },
      );
      const centro = centroDe(id, parte);
      if (centro) { perto.cx = centro[0] * P1.largura; perto.cy = centro[1] * P1.altura; }
      perto.s = Math.max(camera.estado.s, Math.min(Math.max(perto.s, camera.estado.s * 2.2), 2.4 / (dpr || 1)));
      if (!reduzido) {
        await Promise.race([tracado, new Promise((ok) => gsap.delayedCall(0.08, ok))]);
        let noMeio;
        const meio = new Promise((ok) => { noMeio = ok; });
        const mergulho = voar(perto, { duracao: 0.9, ease: 'power2.in', rho: 0.5, quando: [0.5, () => noMeio()] });
        await Promise.race([meio, mergulho]);
      }
      origem = retanguloNaTela(lista, centroDe(id, parte));
    } else {
      // Num quadro do filme, a área é um ponto: o quadro se aproxima dele. Sem contorno no filme, o escurecimento
      // fica vazio (antes sobrava o desenho da última área aberta no mapa, torto por cima da praia).
      tracoEscolha.setAttribute('d', '');
      const s = setasAtuais.find((x) => x.dados.area === id) || setasAtuais[0];
      const { l, a } = camera.tela;
      const p = (s && pontoDaSeta(passo, s.dados)) || [l / 2, a / 2];
      // O mesmo mergulho no filme: o quadro se aproxima do ponto acelerando (até 2,2x) e a ficha nasce no meio dele.
      if (!reduzido) {
        const mergulho = zoomFilmeAte(2.2, p, 0.9, 'power2.in');
        await Promise.race([mergulho, new Promise((ok) => gsap.delayedCall(0.45, ok))]);
      }
      origem = { x: p[0] - 90, y: p[1] - 90, l: 180, a: 180, cx: p[0], cy: p[1] };
    }
    // A página saiu do passeio durante a descida (um link da barra, do menu ou o Pular, ou a rolagem tirou o palco da
    // tela), ou o voltar do navegador pediu outra parada: a ficha não abre, e a escolha se desfaz sem animar.
    if (vez !== vezSolto || !palcoVisivel) {
      fichaFechou(null, { semAnimacao: true });
      if (paradaPedida >= 0) {
        const p = paradaPedida;
        paradaPedida = -1;
        if (p !== atual) irPara(p, { salto: true });
      }
      return;
    }
    ficha.abrir(id, { origem, botao, ordem: ORDEM_AREAS, parte });
  }

  function retanguloNaTela(lista, centro) {
    const pts = lista.flat().map(([u, v]) => camera.paraTela(u * P1.largura, v * P1.altura));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const r = { x: Math.min(...xs), y: Math.min(...ys) };
    r.l = Math.max(...xs) - r.x;
    r.a = Math.max(...ys) - r.y;
    if (centro) [r.cx, r.cy] = camera.paraTela(centro[0] * P1.largura, centro[1] * P1.altura);
    return r;
  }

  // A ficha fechou: a câmera sobe de volta para a parada e a escolha se desfaz.
  async function fichaFechou(_area, { semAnimacao = false } = {}) {
    const e = escolhida;
    escolhida = null;
    palco.classList.remove('tem-escolha');
    setasAtuais.forEach((s) => s.el.classList.remove('is-escolhida', 'is-realce'));
    if (e && tracosDeArea[e.id]) tracosDeArea[e.id].classList.remove('is-escolhida');
    acender(null);
    // A ficha deixou o Lenis parado: preso, o passeio segura a página; solto, a rolagem volta.
    if (ativo) reprender();
    else lenis?.start();
    const passo = PASSOS[atual];
    // Se a tela mudou de tamanho (ou girou) com a ficha aberta, a câmera volta para o enquadramento do tamanho novo
    // e a parada é refeita no fim.
    if (remontarDepois && passo.tipo === 'mapa') base = camera.ajustar(enquadramento(passo.camera));
    if (passo.tipo === 'mapa' && base) {
      if (semAnimacao || reduzido) camera.aplicar(base);
      else await voar(base, { duracao: 0.9, ease: 'power2.out', rho: 0.5 });
    } else if (passo.tipo === 'filme') {
      if (semAnimacao || reduzido) zoomFilme(1);
      else await zoomFilmeAte(1, filmeOrigem, 0.7, 'power2.out');
    }
    animacoes = [];
    ocupado = false;
    if (remontarDepois) remontar();
    else {
      pairarDesde = performance.now();
      vida.entrar(passo.tipo === 'mapa' ? passo.id : null);
      // Só a barra de rolagem mudou com a ficha aberta: a parada se reenquadra no tamanho de agora.
      if (reenquadrarDepois) remontar();
    }
    // O foco volta à setinha que abriu a ficha (o contorno dele só aparece para quem usa o teclado).
    const volta = voltaPara(e?.botao);
    if (!semAnimacao && volta) focarQuandoVisivel(volta);
  }
  // Se a parada foi refeita (a tela mudou de tamanho com a ficha aberta), a setinha é outra: a da mesma área, se ela
  // coube na tela nova; senão, o botão da área, no texto.
  function voltaPara(b) {
    if (!b || document.contains(b)) return b || null;
    const ver = acoesEl.querySelector('.passeio-ver');
    if (b.classList.contains('passeio-ver')) return ver;
    const nova = setasAtuais.find((s) => !s.fora && s.el.dataset.area === b.dataset.area && s.el.dataset.parte === b.dataset.parte);
    return nova?.el || ver;
  }
  // A setinha nova só fica visível (e focável) quando entra, um instante depois. Se nesse meio-tempo a pessoa já
  // levou o foco para outro lugar, ele fica onde ela pôs.
  function focarQuandoVisivel(el, tentativas = 15) {
    const agora = document.activeElement;
    if (!document.contains(el) || (agora && agora !== document.body && agora !== el && !agora.closest('[data-ficha]'))) return;
    if (getComputedStyle(el).visibility !== 'hidden') {
      el.focus({ preventScroll: true, focusVisible: !palco.classList.contains('por-ponteiro') });
    } else if (tentativas > 0) setTimeout(() => focarQuandoVisivel(el, tentativas - 1), 100);
  }

  // ---------- o voo ----------
  // quando: [fração do voo, função], para começar outra coisa antes de o voo terminar.
  // aCada(estado, progresso): chamada a cada quadro, logo depois da câmera (o que vai preso no chão não fica um quadro atrás).
  function voar(para, { duracao, ease = 'power2.inOut', rho = 1.1, arfagem = 0, quando = null, aCada = null } = {}) {
    const de = { ...camera.estado };
    const f = voo(de, para, { rho, referencia: Math.hypot(camera.tela.l, camera.tela.a) });
    const d = duracao ?? limitar(1.2 + f.esforco * 0.5, 1.4, 3);
    const p = { t: 0 };
    return new Promise((ok) => {
      const tw = gsap.to(p, {
        t: 1,
        duration: reduzido ? 0.01 : d,
        ease,
        onUpdate: () => {
          const e = f(p.t);
          if (arfagem) e.t += arfagem * Math.sin(Math.PI * p.t);
          camera.aplicar(e);
          aCada?.(camera.estado, p.t);
          if (quando && p.t >= quando[0]) { const fn = quando[1]; quando = null; fn(); }
        },
        onComplete: ok,
        onInterrupt: ok,
      });
      animacoes.push(tw);
    });
  }

  // ---------- o voo pela rota do drone (ROTA, geometria.js) ----------
  // Pedido do Samuel em 21/12: da avenida para os lotes o mapa só deslizava, e dos lagos para a mata girava quase meia
  // volta parado (173° em 1,4 s). Nesses dois trechos o drone voa baixo e inclinado pelo caminho de verdade: sobe a
  // avenida e abre para as quadras; contorna o lago do alto pelo norte e desce o córrego até a mata. O giro acontece
  // onde o caminho faz a curva (não no tempo), então ele vira junto com a água; numa tela em que as duas paradas têm o
  // mesmo rumo, não gira nada. Um pouco de altura e de inclinação no meio do voo (o arco), e assenta na parada.
  // indices: o trecho da ROTA entre as duas paradas; inclinacao: a do meio do voo; subida: quanto ele sobe no meio.
  const CAMINHOS = {
    'avenida>lotes': { indices: [3, 4], duracao: 2, inclinacao: 30, subida: 0.16 },
    'lagos>mata': { indices: [12, 34], duracao: 2.6, inclinacao: 40, subida: 0.24 },
  };
  function voarPelaRota(para, { indices, duracao, inclinacao, subida }) {
    const de = { ...camera.estado };
    // Os pontos da rota que ficam para trás da largada ou depois da chegada (cada tela enquadra a parada num lugar)
    // saem: o drone nunca volta para pegar o caminho.
    const [vx, vy] = [para.cx - de.cx, para.cy - de.cy];
    const vv = vx * vx + vy * vy || 1;
    const rota = ROTA.slice(indices[0], indices[1] + 1).map(([x, y]) => [x * P1.largura, y * P1.altura]);
    const pts = [[de.cx, de.cy], ...rota.filter(([x, y], i) => {
      if (rota.length > 6) return i > 0 || ((x - de.cx) * vx + (y - de.cy) * vy) / vv > 0; // a volta do lago: só a largada
      const k = ((x - de.cx) * vx + (y - de.cy) * vy) / vv;
      return k > 0.1 && k < 0.9;
    }), [para.cx, para.cy]];
    // A curva (Catmull-Rom) pelos pontos, em 240 amostras: o comprimento até cada uma e quanto a direção já virou.
    const cr = (a, b, c, d, u) => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
    const N = 240;
    const am = [];
    for (let i = 0; i <= N; i += 1) {
      const u = (i / N) * (pts.length - 1);
      const k = Math.min(Math.floor(u), pts.length - 2);
      am.push(cr(pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)], u - k));
    }
    const comp = [0];
    const giro = [0];
    let antes = null;
    for (let i = 1; i <= N; i += 1) {
      const [dx, dy] = [am[i][0] - am[i - 1][0], am[i][1] - am[i - 1][1]];
      comp.push(comp[i - 1] + Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      let d = antes === null ? 0 : ang - antes;
      d = ((d + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      giro.push(giro[i - 1] + Math.abs(d));
      antes = ang;
    }
    const total = comp[N] || 1;
    const curva = giro[N];
    const noCaminho = (q) => {
      const alvoL = q * total;
      let i = 1;
      while (i < N && comp[i] < alvoL) i += 1;
      const f = (alvoL - comp[i - 1]) / ((comp[i] - comp[i - 1]) || 1);
      return { x: am[i - 1][0] + (am[i][0] - am[i - 1][0]) * f, y: am[i - 1][1] + (am[i][1] - am[i - 1][1]) * f, g: curva ? (giro[i - 1] + (giro[i] - giro[i - 1]) * f) / curva : q };
    };
    const dr = ((((para.r - de.r) % 360) + 540) % 360) - 180;
    const meio = (de.t + para.t) / 2;
    const p = { t: 0 };
    return new Promise((ok) => {
      animacoes.push(gsap.to(p, {
        t: 1,
        duration: duracao,
        ease: 'sine.inOut',
        onUpdate: () => {
          const q = p.t;
          const c = noCaminho(q);
          const arco = Math.sin(Math.PI * q);
          // O giro segue a curva, com um quarto pelo tempo (num trecho reto não fica parado até a curva chegar).
          const g = curva > 0.35 ? 0.75 * c.g + 0.25 * q : q;
          camera.aplicar({
            cx: c.x,
            cy: c.y,
            s: Math.exp(Math.log(de.s) + (Math.log(para.s) - Math.log(de.s)) * q) * (1 - subida * arco),
            r: de.r + dr * g,
            t: de.t + (para.t - de.t) * q + Math.max(0, inclinacao - meio) * arco,
            fx: de.fx + (para.fx - de.fx) * q,
            fy: de.fy + (para.fy - de.fy) * q,
          });
        },
        onComplete: ok,
        onInterrupt: ok,
      }));
    });
  }

  // ---------- o filme ----------
  function zoomFilme(z, origem = null) {
    filmeZoom = z;
    filmeOrigem = origem;
    const { l, a } = camera.tela;
    const [ox, oy] = origem || [l / 2, a / 2];
    gsap.set(filmeCamada, { scale: z, transformOrigin: `${ox}px ${oy}px` });
  }
  function zoomFilmeAte(z, origem, duracao, ease) {
    const p = { z: filmeZoom };
    const o = origem || filmeOrigem;
    return new Promise((ok) => {
      const tw = gsap.to(p, {
        z,
        duration: reduzido ? 0.01 : duracao,
        ease,
        onUpdate: () => { zoomFilme(p.z, o); posicionarSetas(); },
        onComplete: ok,
        onInterrupt: ok,
      });
      animacoes.push(tw);
    });
  }
  function opacidade(el, valor, duracao, ease = 'power1.inOut') {
    return new Promise((ok) => animacoes.push(gsap.to(el, { opacity: valor, duration: reduzido ? 0.01 : duracao, ease, onComplete: ok, onInterrupt: ok })));
  }
  function mostrarFilme(sim) {
    filme.classList.toggle('is-visivel', sim);
    // O aviso troca junto com a imagem: a filmagem é real; a vista de cima, ilustrativa.
    aviso.textContent = sim ? AVISOS.filmagem : AVISOS.render;
    gsap.set(filme, { opacity: sim ? 1 : 0 });
    if (!sim) {
      filme.classList.remove('is-tocando');
      try { video.pause(); } catch (e) { /* segue */ }
    }
  }
  function prepararFilme(t) {
    if (!t) return;
    const f = formatoDe(t);
    if (video.dataset.src !== f.src) {
      video.dataset.src = f.src;
      video.poster = f.inicio;
      video.src = f.src;
      video.preload = 'auto';
      video.load();
    }
    [f.inicio, f.fim].forEach((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; });
  }
  // O quadro final fica embaixo do vídeo; quando ele termina, é o mesmo quadro, e o vídeo some.
  function mostrarQuadroFinal(t) {
    const f = formatoDe(t);
    const geracao = ++geracaoFilme;
    if (quadro.getAttribute('src') !== f.fim) quadro.src = f.fim;
    const pronto = quadro.decode ? quadro.decode().catch(() => {}) : Promise.resolve();
    return pronto.then(() => {
      if (geracao !== geracaoFilme) return;
      filme.classList.remove('is-tocando');
      try { video.pause(); } catch (e) { /* segue */ }
    });
  }
  // Toca um trecho do começo ao fim. Se não começar em 3 s ou travar, pula para o quadro final.
  // antesDoFim: [segundos, função] chama a função uma vez, quando faltar esse tanto para o vídeo acabar (a subida
  // começa a encolher no mapa com o drone ainda subindo, sem parar no último quadro).
  function tocarFilme(t, vivo, { antesDoFim = null } = {}) {
    prepararFilme(t);
    if (reduzido) return mostrarQuadroFinal(t);
    const f = formatoDe(t);
    const geracao = ++geracaoFilme;
    return new Promise((ok) => {
      let acabou = false;
      let ultimo = -1;
      let parado = 0;
      let empurrou = false;
      const inicio = performance.now();
      const aoTocar = () => { video.removeEventListener('playing', aoTocar); quadro.src = f.fim; };
      // Parte gerada por IA (a subida inteira; o começo do último trecho): o aviso é "Imagem ilustrativa" até ela acabar.
      const ilustrativoAte = t.ilustrativoAte || 0;
      const marcarAviso = (tempo = video.currentTime) => { aviso.textContent = tempo < ilustrativoAte ? AVISOS.render : AVISOS.filmagem; };
      marcarAviso(0);
      const fim = () => {
        if (acabou) return;
        acabou = true;
        clearInterval(vigia);
        marcarAviso(ilustrativoAte === Infinity ? 0 : Infinity); // o último quadro: a filmagem, ou ainda a IA na subida
        video.removeEventListener('ended', fim);
        video.removeEventListener('playing', aoTocar);
        if (terminarFilme === fim) terminarFilme = null;
        (vivo() && geracao === geracaoFilme ? mostrarQuadroFinal(t) : Promise.resolve()).then(ok);
      };
      terminarFilme = fim;
      video.addEventListener('ended', fim);
      video.addEventListener('playing', aoTocar);
      try { video.currentTime = 0; } catch (e) { /* segue */ }
      video.playbackRate = 1;
      filme.classList.add('is-tocando');
      const vigia = setInterval(() => {
        if (!vivo() || video.error) { fim(); return; }
        const tempo = video.currentTime;
        if (ilustrativoAte) marcarAviso(tempo);
        if (video.duration && tempo >= video.duration - 0.06) { fim(); return; }
        if (tempo === 0 && ultimo <= 0) {
          // Ainda não começou: 3 s de prazo.
          ultimo = tempo;
          if (performance.now() - inicio > 3000) fim();
          return;
        }
        if (document.hidden || tempo > ultimo) { ultimo = tempo; parado = 0; return; }
        parado += 250;
        if (parado < 1250) return;
        // Travou: volta a 1x, pula um fio e dá play; se travar de novo, acaba no quadro final.
        if (empurrou) { fim(); return; }
        empurrou = true;
        parado = 0;
        video.playbackRate = 1;
        try { video.currentTime = Math.min((video.duration || tempo + 1) - 0.1, tempo + 0.04); } catch (e) { /* segue */ }
        video.play()?.catch?.(() => fim());
      }, 250);
      if (antesDoFim) {
        const [falta, avisar] = antesDoFim;
        const olhar = () => {
          if (acabou || geracao !== geracaoFilme) return;
          if (video.duration && video.currentTime >= video.duration - falta) { avisar(); return; }
          requestAnimationFrame(olhar);
        };
        requestAnimationFrame(olhar);
      }
      const tentativa = video.play();
      if (tentativa?.catch) tentativa.catch(() => fim());
    });
  }
  // No iPhone em Modo Pouca Energia (e no Safari que não deixa vídeo tocar sozinho), um vídeo só toca depois de um
  // play() feito dentro de um toque, clique ou tecla. Os filmes começam bem depois do gesto (no fim das nuvens ou do
  // voo), então o primeiro gesto libera o elemento (é um só para todos os filmes): play() e pause() na hora, com o
  // vídeo parado e escondido.
  const GESTOS = ['touchend', 'pointerup', 'click', 'keydown'];
  function liberarVideo() {
    if (!video.paused || filme.classList.contains('is-tocando')) return;
    GESTOS.forEach((tipo) => removeEventListener(tipo, liberarVideo, true));
    try {
      const p = video.play();
      video.pause();
      p?.catch?.(() => {});
    } catch (erro) { /* segue */ }
  }
  GESTOS.forEach((tipo) => addEventListener(tipo, liberarVideo, { capture: true, passive: true }));

  // ---------- texto, aviso e navegação ----------
  const numeroEl = texto.querySelector('[data-numero]');
  const menuEl = texto.querySelector('[data-menu]');
  const tituloEl = texto.querySelector('[data-titulo]');
  const falaEl = texto.querySelector('[data-fala]');
  const acoesEl = texto.querySelector('[data-acoes]');
  const filhosTexto = () => [...texto.children];

  function escreverTexto(passo) {
    const t = passo.texto;
    texto.dataset.parada = passo.id;
    veuForte(passo);
    palco.dataset.textoEm = textoNoAlto(passo) ? 'alto' : 'baixo';
    reservados = null;
    numeroEl.textContent = t.numero;
    menuEl.textContent = passo.id === 'chegada' ? 'Mata da Praia' : t.menu;
    tituloEl.textContent = t.titulo;
    falaEl.textContent = t.fala;
    if (t.confirmar) falaEl.dataset.aConfirmar = t.confirmar;
    else delete falaEl.dataset.aConfirmar;
    acoesEl.replaceChildren();
    if (t.fim) {
      const b = document.createElement('a');
      b.className = 'botao';
      b.href = '#visita';
      b.textContent = FIM.botao;
      acoesEl.append(b);
    }
    // O botão da área. No fim é o da praia: no celular baixo a setinha dela fica atrás do texto, e o mapa segue logo
    // abaixo do passeio (e no menu).
    if (passo.areas?.length && AREAS_INFO[passo.areas[0]]) {
      const id = passo.areas[0];
      const b = document.createElement('button');
      b.type = 'button';
      // Link de texto com seta (interface.css, .link-seta), não mais pílula: um botão principal só por parada.
      b.className = 'link-seta passeio-ver';
      b.append(textoDoLink(AREAS_INFO[id].acao));
      b.setAttribute('aria-haspopup', 'dialog');
      b.addEventListener('click', () => abrirArea(id, null, b));
      acoesEl.append(b);
    }
  }
  // O véu mais forte do fim, no celular (passeio.css): entra e sai junto com o texto.
  function veuForte(passo) { palco.classList.toggle('is-veu-forte', passo?.id === 'fim'); }
  function esconderTexto() {
    veuForte(null);
    gsap.to(filhosTexto(), { opacity: 0, y: -8, duration: reduzido ? 0.01 : 0.3, ease: 'power1.in', stagger: reduzido ? 0 : 0.03, overwrite: true });
  }
  function mostrarTexto(passo) {
    escreverTexto(passo);
    if (reduzido) { gsap.set(filhosTexto(), { opacity: 1, y: 0, overwrite: true }); return; }
    gsap.fromTo(filhosTexto(), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, overwrite: true });
  }

  // Navegação: um item por parada; o caminho até o mar conta como um só ("Tudo perto").
  const itensNav = [];
  PASSOS.forEach((p, i) => {
    if (p.grupo && PASSOS[i - 1]?.grupo === p.grupo) return;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'parada-botao';
    b.dataset.ir = String(i);
    const nome = document.createElement('span');
    nome.className = 'parada-nome';
    nome.textContent = p.grupo ? por.perto.menu : p.texto.menu;
    b.append(nome);
    b.addEventListener('click', () => {
      if (!ativo) prender();
      irPara(i, { salto: true });
    });
    li.append(b);
    listaParadas.append(li);
    itensNav.push({ b, i, grupo: p.grupo });
  });
  function marcarNavegacao() {
    const passo = PASSOS[atual];
    itensNav.forEach(({ b, i, grupo }) => {
      const aqui = grupo ? passo.grupo === grupo : i === atual;
      if (aqui) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
      b.classList.toggle('is-vista', i < atual && !aqui);
    });
    palco.dataset.parada = passo.id;
    aviso.textContent = passo.tipo === 'filme' ? AVISOS.filmagem : AVISOS.render;
    document.dispatchEvent(new CustomEvent('passeio:parada', { detail: { id: passo.id, indice: atual } }));
  }

  // ---------- montar uma parada sem transição (embaixo das nuvens, no começo e ao mudar o tamanho) ----------
  function montarParada(i) {
    atual = i;
    const passo = PASSOS[i];
    zoomFilme(1);
    if (passo.tipo === 'alto') {
      mostrarFilme(false);
      camera.aplicar(enquadramento('alto'));
    } else if (passo.tipo === 'mapa') {
      mostrarFilme(false);
      camera.aplicar(enquadramento(passo.camera));
    } else {
      prepararFilme(passo.trecho);
      mostrarFilme(true);
      mostrarQuadroFinal(passo.trecho);
    }
    base = { ...camera.estado };
    escreverTexto(passo);
    montarSetas(passo);
    marcarNavegacao();
  }

  // Chegou: setinhas, texto, navegação; o drone começa a pairar e o filme seguinte começa a carregar. Com o texto
  // já na tela (o fim da abertura, que o trouxe), ele não entra de novo.
  function chegar(i, { textoNaTela = false } = {}) {
    atual = i;
    const passo = PASSOS[i];
    base = { ...camera.estado };
    pairarDesde = performance.now();
    if (textoNaTela) escreverTexto(passo);
    else mostrarTexto(passo);
    montarSetas(passo);
    mostrarSetas(true);
    marcarNavegacao();
    vida.entrar(passo.tipo === 'mapa' ? passo.id : null);
    palco.classList.add('is-parada');
    baixarFotos(passo);
    const proximo = PASSOS.slice(i + 1).find((p) => p.trecho)?.trecho;
    if (proximo && !filme.classList.contains('is-tocando')) prepararFilme(proximo);
  }

  let esperaFotos = null;
  function baixarFotos(passo) {
    clearTimeout(esperaFotos);
    esperaFotos = setTimeout(() => {
      (passo.areas || []).forEach((id) => {
        const r = AREAS_INFO[id]?.renders?.[0];
        if (!r) return;
        const img = new Image();
        img.decoding = 'async';
        // Render vivo: a ficha abre no pôster do vídeo.
        if (r.vivo) { img.src = fonteVivo(r.vivo, 'poster'); return; }
        img.sizes = '(min-width: 1024px) 62vw, 100vw';
        img.srcset = `${fonteRender(r.nome, 800, r.formato)} 800w, ${fonteRender(r.nome, 1200, r.formato)} 1200w`; // igual ao da ficha
      });
    }, 1800);
  }

  // ---------- as transições ----------
  async function irPara(i, { salto = false } = {}) {
    i = limitar(i, 0, PASSOS.length - 1);
    if (ficha.aberta || introducao || escolhida) return;
    if (ocupado && !salto) return;
    if (i === atual && !ocupado) return;
    const id = ++corrida;
    const vivo = () => id === corrida;
    if (ocupado) {
      apressar();
      await espera(0);
      if (!vivo()) return;
    }
    const de = atual;
    ocupado = true;
    animacoes = [];
    palco.classList.remove('is-parada', 'sobre-area');
    mostrarSetas(false);
    acender(null);
    esconderTexto();
    vida.sair();
    try {
      if (salto || Math.abs(i - de) > 1) await saltar(de, i, vivo);
      else if (i > de) await avancar(de, i, vivo);
      else await voltar(de, i, vivo);
    } catch (erro) {
      if (vivo()) montarParada(i);
    } finally {
      if (vivo()) {
        ocupado = false;
        animacoes = [];
        nevoa = PASSOS[i].tipo === 'alto' ? 0 : 1;
        chegar(i);
      }
    }
  }

  // Indo para a frente, cada par de paradas tem o seu movimento.
  async function avancar(de, para, vivo) {
    const A = PASSOS[de];
    const B = PASSOS[para];
    if (A.tipo === 'alto') return mergulho(B, vivo);
    if (A.tipo === 'filme' && B.tipo === 'mapa') return subida(A, B, vivo);
    if (A.tipo === 'mapa' && B.tipo === 'mapa') {
      atual = para;
      const caminho = CAMINHOS[`${A.id}>${B.id}`];
      if (caminho && !reduzido) return voarPelaRota(enquadramento(B.camera), caminho);
      return voar(enquadramento(B.camera), { arfagem: 5 });
    }
    if (A.tipo === 'mapa' && B.tipo === 'filme') return saida(B, vivo);
    if (A.tipo === 'filme' && B.tipo === 'filme') {
      atual = para;
      return tocarFilme(B.trecho, vivo);
    }
    return saltar(de, para, vivo);
  }

  // Das nuvens à portaria: a câmera desce com as nuvens, que cobrem a tela; o filme começa e elas se abrem.
  async function mergulho(B, vivo) {
    if (B.trecho) prepararFilme(B.trecho);
    atual = indiceDe(B.id);
    // A descida pelas nuvens (pedido do Samuel em 21/12: "transição horrível"). Antes eram 2,6 s descendo e quase
    // 2 s abrindo, com uns 3 s de tela branca suja de cinza (o véu escuro do texto ficava por cima). Agora é um voo
    // só, acelerando: o branco fecha em 1,2 s, segura no máximo 0,4 s esperando o drone, e abre do meio para fora
    // em 1,2 s, já com a portaria voando. O véu sai com a cobertura (no ticker), então o branco fica branco.
    await nevoaAte(nuvens.pico, 1.2, 'power2.in', { guiar: true });
    if (!vivo()) return;
    if (B.tipo === 'filme') {
      mostrarFilme(true);
      zoomFilme(1);
      const tocando = tocarFilme(B.trecho, vivo);
      // Espera o primeiro quadro no branco (até 0,4 s) para as nuvens abrirem já com o drone voando.
      await Promise.race([new Promise((ok) => video.addEventListener('playing', ok, { once: true })), espera(400)]);
      if (!vivo()) return;
      await nevoaAte(1, 1.3, 'sine.out');
      await tocando;
    } else {
      camera.aplicar(enquadramento(B.camera));
      await nevoaAte(1, 1.3, 'sine.out');
    }
  }

  // Da portaria filmada para a vista de cima (pedido do Samuel em 21/12). Antes tocava uma subida gerada no
  // Higgsfield, que terminava numa estrada de terra com uma lagoa que não existe ali. Agora não há vídeo: o último
  // quadro de verdade da portaria vira uma placa, e o mapa entra por baixo já no mesmo lugar: o prédio da portaria
  // embaixo do pino do vídeo, o drone inclinado como no quadro e um pouco virado. As bordas da placa se desfazem (uma
  // cópia de borda esfumada, por baixo do quadro, aparece quando ele esmaece) e o drone sobe, endireita e gira só um
  // pouco até o rumo da avenida (casar a entrada do quadro com a avenida pedia meia volta na tela deitada, e a placa
  // girando tanto parecia uma foto rodando). A placa vai presa no chão (no prédio da portaria), encolhe até a escala do
  // mapa e some entre 30% e 80% do voo. Só transform e opacidade, nada de máscara animada.
  // ASFALTO_NO_PINO: a largura do asfalto na altura do pino, no -fim.webp da chegada, em fração da largura do quadro.
  const ASFALTO_NO_PINO = { computador: 90 / 1920, celular: 105 / 720 };
  const entre = (a, b, x) => suave(limitar((x - a) / (b - a), 0, 1)); // de 0 a 1, suave, enquanto x vai de a a b
  async function subida(A, B, vivo) {
    atual = indiceDe(B.id);
    const fim = enquadramento(B.camera);
    const t = A.trecho;
    const marca = t?.marcas?.find((m) => m.id === 'portaria');
    if (reduzido || !marca || !AREAS.portaria?.ancora) {
      // Movimento reduzido: o quadro do drone encolhe e esmaece, e o drone segue a avenida.
      const ponto = enquadramento('portaria');
      camera.aplicar({ ...ponto, s: ponto.s * 1.3 });
      await Promise.all([opacidade(filme, 0, 1.1), zoomFilmeAte(0.88, null, 1.1, 'power1.out')]);
      if (!vivo()) return;
      mostrarFilme(false);
      zoomFilme(1);
      await voar(fim, { arfagem: 6, rho: 1.2 });
      return;
    }
    const f = formatoDe(t);
    const { l, a, dpr } = camera.tela;
    const pino = pontoDoFilme(celular() ? marca.celular : marca.computador, f);
    const ancora = [AREAS.portaria.ancora[0] * P1.largura, AREAS.portaria.ancora[1] * P1.altura];
    // A escala em que o asfalto do mapa (27 px da Prévia 1) fica da largura do asfalto do quadro, com o mesmo teto
    // de densidade das paradas (camada maior estourava a memória do Safari do iPad no site do shopping).
    const cobre = Math.max(l / f.w, a / f.h);
    const asfaltoTela = (celular() ? ASFALTO_NO_PINO.celular : ASFALTO_NO_PINO.computador) * f.w * cobre;
    const asfaltoMundo = AREAS.avenida.largura * P1.largura;
    const inicio = camera.ajustar({
      cx: ancora[0], cy: ancora[1], fx: pino[0], fy: pino[1], r: fim.r - 22, t: 34,
      s: Math.min(asfaltoTela / asfaltoMundo, 2.4 / (dpr || 1)),
    });
    camera.aplicar(inicio);
    // Quanto 1 px do mundo vale na tela, em volta da âncora (com a inclinação, cada ponto da tela tem a sua escala).
    const local = (e) => {
      const p = camera.paraTela(ancora[0], ancora[1], e);
      const q = camera.paraTela(ancora[0] + 40, ancora[1], e);
      const w = camera.paraTela(ancora[0], ancora[1] + 40, e);
      return { p, escala: (Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(w[0] - p[0], w[1] - p[1])) / 80, giro: Math.atan2(q[1] - p[1], q[0] - p[0]) * (180 / Math.PI) };
    };
    const de = local(camera.estado);
    const sobra = asfaltoTela / (asfaltoMundo * de.escala); // quanto o quadro está mais perto que o mapa
    placa.src = quadro.currentSrc || quadro.src;
    gsap.set(placa, { opacity: 1 });
    const origem = `${pino[0].toFixed(1)}px ${pino[1].toFixed(1)}px`;
    const borda = opacidade(quadro, 0, 0.45, 'power1.out');
    await voar(fim, {
      duracao: 1.8,
      ease: 'power2.inOut',
      rho: 0.45,
      aCada: (e, p) => {
        const agora = local(e);
        const encolhe = (agora.escala / de.escala) / (1 + (sobra - 1) * entre(0.05, 0.85, p));
        gsap.set(filmeCamada, {
          x: agora.p[0] - de.p[0], y: agora.p[1] - de.p[1], rotation: agora.giro - de.giro, scale: encolhe, transformOrigin: origem,
        });
        filme.style.opacity = (1 - entre(0.3, 0.8, p)).toFixed(3);
        // O aviso troca quando a placa (filmagem) começa a sumir e o mapa (ilustrativo) passa a ocupar a tela.
        if (p >= 0.3 && aviso.textContent !== AVISOS.render) aviso.textContent = AVISOS.render;
      },
    });
    await borda;
    gsap.set(filmeCamada, { clearProps: 'x,y,rotation' });
    gsap.set([quadro, placa], { clearProps: 'opacity' });
    placa.removeAttribute('src');
    zoomFilme(1);
    if (!vivo()) return;
    mostrarFilme(false);
  }

  // A saída: o drone volta à rotatória, vira para a estrada e entra na filmagem de verdade. A filmagem começa a
  // aparecer antes de o voo terminar e o mapa não chega tão perto (antes ia a 1,4x e a imagem do mapa, de 1536 px,
  // ficava borrada na tela grande bem quando o vídeo entrava: pedido do Samuel em 21/12).
  async function saida(B, vivo) {
    prepararFilme(B.trecho);
    const ponto = enquadramento('portaria');
    let entrou = null;
    const entrar = () => {
      if (entrou || !vivo()) return;
      atual = indiceDe(B.id);
      mostrarFilme(true);
      const tocando = tocarFilme(B.trecho, vivo);
      if (reduzido || !onda) {
        gsap.set(filme, { opacity: 0 });
        entrou = opacidade(filme, 1, 0.9).then(() => tocando);
        return;
      }
      entrou = ondasSeAbrem().then(() => tocando);
    };
    await voar({ ...ponto, r: CAMERA.portaria?.rumoSaida ?? ponto.r + 180, s: ponto.s * 1.2 }, { arfagem: 6, rho: 1.3, quando: [0.7, entrar] });
    if (!vivo()) return;
    entrar();
    await entrou;
  }

  // As ondas sobem pela tela e o drone aparece atrás delas (a máscara e as linhas estão no passeio.css, .is-onda).
  // y: onde a borda do filme está (de logo abaixo da tela até logo acima); o quadro anda o contrário e fica parado.
  // As linhas saem juntas da borda e se abrem (a de baixo fica até 30 px para trás) enquanto sobem.
  function ondasSeAbrem() {
    const { a } = camera.tela;
    const h = parseFloat(getComputedStyle(palco).getPropertyValue('--onda')) || 56;
    const linhas = [...onda.children];
    filme.classList.add('is-onda');
    onda.classList.add('is-visivel');
    aviso.textContent = AVISOS.render; // o mapa ainda ocupa a tela; vira "Imagem real" quando a onda passa do meio
    const p = { v: 0 };
    const pintar = () => {
      if (p.v >= 0.5 && aviso.textContent !== AVISOS.filmagem) aviso.textContent = AVISOS.filmagem;
      const y = (a + h) * (1 - p.v);
      gsap.set(filme, { y });
      gsap.set(filmeCamada, { y: -y });
      linhas.forEach((el, i) => gsap.set(el, { y: y + i * 15 * Math.sin(Math.PI * Math.min(1, p.v * 1.15)) }));
    };
    pintar();
    return new Promise((ok) => {
      animacoes.push(gsap.to(p, {
        v: 1,
        duration: 1.15,
        ease: 'power2.inOut',
        onUpdate: pintar,
        onComplete: fim,
        onInterrupt: fim,
      }));
      function fim() {
        filme.classList.remove('is-onda');
        onda.classList.remove('is-visivel');
        gsap.set([filme, filmeCamada, ...linhas], { clearProps: 'y' });
        ok();
      }
    });
  }

  // Voltando: o caminho mais curto e rápido.
  async function voltar(de, para, vivo) {
    const A = PASSOS[de];
    const B = PASSOS[para];
    atual = para;
    if (B.tipo === 'alto') {
      await nevoaAte(nuvens.pico, 0.9, 'power1.in', { guiar: A.tipo !== 'filme' });
      if (!vivo()) return;
      mostrarFilme(false);
      camera.aplicar(estadoDasNuvens(nuvens.pico));
      await nevoaAte(0, 1.8, 'power2.out', { guiar: true });
      return;
    }
    if (A.tipo === 'mapa' && B.tipo === 'mapa') {
      await voar(enquadramento(B.camera), { duracao: 1.4, arfagem: 4 });
      return;
    }
    if (A.tipo === 'filme' && B.tipo === 'mapa') {
      const ponto = enquadramento('portaria');
      camera.aplicar({ ...ponto, r: CAMERA.portaria?.rumoSaida ?? ponto.r + 180, s: ponto.s * 1.4 });
      await opacidade(filme, 0, 0.6);
      if (!vivo()) return;
      mostrarFilme(false);
      await voar(enquadramento(B.camera), { duracao: 1.6, arfagem: 4 });
      return;
    }
    if (A.tipo === 'mapa' && B.tipo === 'filme') {
      await voar(enquadramento('portaria'), { duracao: 1.3 });
      if (!vivo()) return;
      mostrarFilme(true);
      gsap.set(filme, { opacity: 0 });
      zoomFilme(1);
      await mostrarQuadroFinal(B.trecho);
      await opacidade(filme, 1, 0.6);
      return;
    }
    if (A.tipo === 'filme' && B.tipo === 'filme') {
      // O fim do trecho anterior aparece por cima do atual.
      const f = formatoDe(B.trecho);
      const fantasma = quadro.cloneNode();
      fantasma.src = f.fim;
      fantasma.style.opacity = '0';
      filmeCamada.append(fantasma);
      try {
        await (fantasma.decode ? fantasma.decode().catch(() => {}) : Promise.resolve());
        if (!vivo()) return;
        await opacidade(fantasma, 1, 0.55);
        if (!vivo()) return;
        await mostrarQuadroFinal(B.trecho);
      } finally {
        fantasma.remove();
      }
      return;
    }
    await saltar(de, para, vivo);
  }

  // Salto (pela navegação ou de longe): as nuvens cobrem, a parada nova se monta embaixo e elas se abrem.
  async function saltar(de, para, vivo) {
    await nevoaAte(nuvens.pico, 0.6, 'power1.in', { guiar: PASSOS[de].tipo === 'alto' });
    if (!vivo()) return;
    montarParada(para);
    if (PASSOS[para].tipo === 'alto') {
      camera.aplicar(estadoDasNuvens(nuvens.pico));
      await nevoaAte(0, 1.5, 'power2.out', { guiar: true });
    } else {
      await nevoaAte(1, 1.1, 'power2.out');
    }
  }

  // Termina na hora o que estiver andando (outra parada foi pedida no meio).
  function apressar() {
    animacoes.forEach((a) => a.progress(1));
    animacoes = [];
    terminarFilme?.();
  }
  // Rolar de novo no mesmo sentido durante um trecho: anda mais rápido.
  function acelerar() {
    animacoes.forEach((a) => a.timeScale(Math.min(TAXA_MAXIMA, a.timeScale() + 0.5)));
    if (!video.paused) video.playbackRate = Math.min(TAXA_MAXIMA, video.playbackRate + 0.5);
  }

  // ---------- a cada quadro: as nuvens e o drone pairando ----------
  // Parado numa parada, o drone balança quase nada (alguns px e um fio de giro); no filme, o quadro respira.
  function pairar(agora) {
    if (ocupado || introducao || ficha.aberta || reduzido) return;
    const passo = PASSOS[atual];
    const t = (agora - pairarDesde) / 1000;
    const entrada = suave(Math.min(1, t / 4));
    if (passo.tipo === 'mapa' && base) {
      const amplitude = (7 / base.s) * entrada;
      camera.aplicar({
        ...base,
        cx: base.cx + Math.sin(t * 0.33) * amplitude,
        cy: base.cy + Math.sin(t * 0.27 + 1.3) * amplitude,
        r: base.r + Math.sin(t * 0.19) * 0.35 * entrada,
      });
    } else if (passo.tipo === 'filme' && !filme.classList.contains('is-tocando')) {
      zoomFilme(1 + 0.03 * entrada * (0.5 - 0.5 * Math.cos(t * 0.21)));
      posicionarSetas();
    }
  }
  gsap.ticker.add(() => {
    if (!palcoVisivel) return;
    const agora = performance.now();
    if (nevoa < 0.999 || nevoa !== nevoaDesenhada) {
      nuvens.desenhar(nevoa, agora / 1000);
      nevoaDesenhada = nevoa;
      // O véu escuro do texto (que fica por cima das nuvens) sai na mesma medida em que o branco cobre a tela:
      // antes, no meio das nuvens, a faixa escura de baixo sujava o branco e a tela parecia cinza (pedido de 21/12).
      const cob = nuvens.cobertura(nevoa);
      if (veu && cob !== veuCoberto) { veu.style.opacity = cob > 0.001 ? (1 - cob).toFixed(3) : ''; veuCoberto = cob; }
    }
    pairar(agora);
    if (marcasSujas) desenharMarcas();
  });

  // ---------- abertura: da costa ao condomínio ----------
  async function abertura() {
    montarParada(0);
    nevoa = 0;
    if (reduzido || !satelite || !sateliteImg) {
      introducao = false;
      chegar(0);
      return;
    }
    const comAbertura = html.classList.contains('com-abertura');
    satelite.hidden = false;
    // O aviso "Imagem ilustrativa" fica desde o começo: a costa e a vista de cima são renders.
    gsap.set([...filhosTexto(), navegacao, dica, nuvensCanvas], { opacity: 0 });
    if (comAbertura) {
      // A barra entra quando a cortina sobe.
      gsap.from('.barra > *', {
        y: -12, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05,
        delay: Math.max(0.05, 2.3 - performance.now() / 1000), clearProps: 'opacity,transform',
      });
    }
    await Promise.race([Promise.all([carregada(p1), carregada(sateliteImg)]), espera(4500)]);
    if (!introducao) return;
    // O alfinete na tela (a imagem cobre a tela com object-fit: cover) e até onde aproximar sem borrar demais.
    const { l, a } = camera.tela;
    const w = sateliteImg.naturalWidth || 1536;
    const h = sateliteImg.naturalHeight || 2752;
    const k = Math.max(l / w, a / h);
    const px = (l - w * k) / 2 + PINO_COSTA[0] * w * k;
    const py = (a - h * k) / 2 + PINO_COSTA[1] * h * k;
    const aproximar = limitar(3.2 / (k * (devicePixelRatio || 1)), 1.6, 4);
    const atraso = comAbertura ? Math.max(0.3, 3.3 - performance.now() / 1000) : 0.6; // a cortina sobe em 2,15 s (abertura.css)
    await espera(atraso * 1000);
    if (!introducao) return;
    await aberturaPelasNuvens(px, py, aproximar);
    satelite.hidden = true;
    gsap.set(satelite, { clearProps: 'opacity' });
    gsap.set(sateliteImg, { clearProps: 'transform,transformOrigin' });
    gsap.set([navegacao, dica, nuvensCanvas], { clearProps: 'opacity' });
    animacoes = [];
    introducao = false;
    // Se a tela mudou de tamanho (ou girou) durante a abertura, a chegada é enquadrada de novo no tamanho novo.
    if (remontarDepois) { remontarDepois = false; montarParada(0); }
    chegar(0, { textoNaTela: true });
  }
  // A abertura, da costa ao condomínio, toda em código (pedido do Samuel em 21/12: "transição horrível"). Antes era um
  // vídeo do Higgsfield de 5 MB que ficava cinza perto dos 3 s e pulava para uma fazenda, e a dissolução de 0,8 s no
  // mapa mostrava as duas grades ao mesmo tempo. Agora é um "Powers of Ten" de uns 3,6 s, com as nuvens do próprio
  // site (passeio-nuvens.js):
  //   1. a costa aproxima no alfinete, acelerando, e o alfinete vai para o meio da tela (0 a 2 s);
  //   2. as nuvens passam em camadas e fecham o branco (o mesmo voo da descida até a portaria, do 0 ao pico);
  //   3. debaixo do branco inteiro a costa sai e o condomínio já está lá, sem fusão (nada de grade dupla);
  //   4. as nuvens abrem do meio para fora (pico a 1) e a câmera assenta na vista de cima (de 1,12 para 1);
  //   5. as nuvens paradas do alto voltam devagar e o texto entra.
  // O véu escuro do texto sai com a cobertura (no ticker), então o branco fica branco.
  function aberturaPelasNuvens(px, py, aproximar) {
    const { l, a } = camera.tela;
    const alto = camera.ajustar(enquadramento('alto'));
    const escala = Math.max(aproximar * 1.35, (Number(gsap.getProperty(sateliteImg, 'scale')) || 1) * 1.5);
    const n = { v: 0 };
    const passa = () => { nevoa = n.v; };
    const tl = gsap.timeline();
    tl.set(sateliteImg, { transformOrigin: `${px.toFixed(1)}px ${py.toFixed(1)}px` })
      .to(sateliteImg, { scale: escala, x: l / 2 - px, y: a / 2 - py, duration: 2, ease: 'power2.in' }, 0)
      .to(nuvensCanvas, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0.55)
      .to(n, { v: nuvens.pico, duration: 1.4, ease: 'power1.in', onUpdate: passa }, 0.6)
      .add(() => { satelite.hidden = true; camera.aplicar({ ...alto, s: alto.s * 1.12 }); }, 2)
      .to(n, { v: 1, duration: 1.3, ease: 'sine.out', onUpdate: passa }, 2.05)
      .add(() => { voar(alto, { duracao: 1.6, ease: 'power2.out', rho: 0.5 }); }, 2.05)
      .fromTo(filhosTexto(), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'power4.out', stagger: 0.09 }, 2.7)
      .to([navegacao, dica], { opacity: 1, duration: 0.6, ease: 'power1.out' }, 3)
      // As nuvens abertas somem de vez e as paradas do alto (o progresso 0) voltam, sem salto.
      .set(nuvensCanvas, { opacity: 0 }, 3.36)
      .add(() => { n.v = 0; nevoa = 0; }, 3.36)
      .to(nuvensCanvas, { opacity: 1, duration: 0.9, ease: 'power1.inOut' }, 3.4);
    animacoes.push(tl);
    return new Promise((ok) => tl.eventCallback('onComplete', ok));
  }
  function carregada(img) {
    if (!img || (img.complete && img.naturalWidth)) return Promise.resolve();
    return new Promise((ok) => {
      img.addEventListener('load', ok, { once: true });
      img.addEventListener('error', ok, { once: true });
    });
  }

  // ---------- prender e soltar a página (como no Boca do Mar) ----------
  let topo = 0;
  let rodaAcumulada = 0;
  let ultimaRoda = 0;
  let gestoUsado = false;
  let toqueY = null;
  let toqueUsado = false;
  let ultimoY = window.scrollY;
  let dedoNaTela = false;
  let prenderAoSoltar = false;
  let noMenu = false;
  // Muda quando a página sai do passeio (o soltar, ou um link seguido com o passeio solto) e quando o voltar do
  // navegador pede outra parada: a descida até uma área confere isso antes de abrir a ficha.
  let vezSolto = 0;
  let paradaPedida = -1; // a parada que o voltar pediu no meio da descida
  const menuSite = document.getElementById('menu');
  function reprender() {
    topo = secao.getBoundingClientRect().top + window.scrollY;
    if (lenis) lenis.scrollTo(topo, { immediate: true, force: true });
    else window.scrollTo(0, topo);
  }
  function prender() {
    reprender();
    lenis?.stop();
    ativo = true;
    html.classList.add('passeio-preso');
    ouvirGestos(true);
    gestoUsado = true;
    ultimaRoda = performance.now();
    toqueUsado = true;
  }
  function soltar(direcao = 0) {
    if (!ativo) return;
    vezSolto += 1;
    ativo = false;
    html.classList.remove('passeio-preso');
    ouvirGestos(false);
    lenis?.start();
    if (direcao > 0) {
      pulando = true;
      const y = topo + secao.offsetHeight;
      const pronto = () => { pulando = false; ultimoY = window.scrollY; };
      const seguranca = setTimeout(pronto, 1700);
      if (lenis) lenis.scrollTo(y, { duration: 1.2, onComplete: () => { clearTimeout(seguranca); pronto(); } });
      else window.scrollTo({ top: y, behavior: reduzido ? 'auto' : 'smooth' });
    }
  }

  // Uma rolada, um toque ou uma tecla: uma parada.
  function intencao(direcao) {
    if (!ativo || ficha.aberta) return;
    if (introducao) {
      if (direcao > 0) {
        animacoes.forEach((x) => x.timeScale(3));
      }
      return;
    }
    if (escolhida) return;
    if (ocupado) {
      if (direcao > 0) acelerar();
      return;
    }
    if (direcao > 0) {
      if (atual < PASSOS.length - 1) irPara(atual + 1);
      else soltar(1);
    } else if (atual > 0) irPara(atual - 1);
  }

  // A roda e o arrastar do dedo seguram a página (preventDefault), então só ficam ligados com o passeio preso
  // (prender e soltar): solto, a rolagem do resto do site não espera por eles.
  function ouvirGestos(sim) {
    const f = sim ? window.addEventListener : window.removeEventListener;
    f.call(window, 'wheel', aoRolar, { passive: false });
    f.call(window, 'touchmove', aoMoverDedo, { passive: false });
  }
  function aoRolar(e) {
    if (!ativo || e.ctrlKey || ficha.aberta || e.target.closest?.('[data-lenis-prevent]')) return;
    e.preventDefault();
    const agora = performance.now();
    if (agora - ultimaRoda > 220) { rodaAcumulada = 0; gestoUsado = false; }
    ultimaRoda = agora;
    if (gestoUsado) return;
    rodaAcumulada += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (Math.abs(rodaAcumulada) > 36) {
      gestoUsado = true;
      intencao(Math.sign(rodaAcumulada));
      rodaAcumulada = 0;
    }
  }
  // Com a tela ampliada pela pinça, o dedo desloca a parte ampliada: o passeio larga o arraste de um dedo enquanto
  // durar o zoom, e a classe com-zoom libera o touch-action no CSS (o da ficha também).
  const vv = window.visualViewport;
  const comZoom = () => Boolean(vv && vv.scale > 1.01);
  let estavaComZoom = false;
  function aoMudarZoom() {
    const z = comZoom();
    html.classList.toggle('com-zoom', z);
    // Saiu do zoom com o passeio preso: se o arraste da parte ampliada chegou a rolar a página, ela volta ao topo
    // do passeio (com zoom, a rolagem não solta o passeio: veja vigiarRolagem).
    if (estavaComZoom && !z && ativo && Math.abs(window.scrollY - topo) > 2) reprender();
    estavaComZoom = z;
  }
  vv?.addEventListener('resize', aoMudarZoom);
  addEventListener('pageshow', aoMudarZoom); // a página que volta do histórico pode voltar ampliada
  aoMudarZoom();
  function aoMoverDedo(e) {
    if (!ativo || toqueY === null || ficha.aberta || comZoom()) return;
    // No menu aberto por cima do passeio, o dedo é do menu: ele rola, se tiver o que rolar, e o passeio fica onde
    // está. Sem nada para rolar, o arrastar é segurado, senão a página sai do lugar no iOS antigo.
    if (noMenu) {
      if (e.cancelable && menuSite && menuSite.scrollHeight <= menuSite.clientHeight) e.preventDefault();
      return;
    }
    if (e.cancelable) e.preventDefault();
    const dy = toqueY - e.touches[0].clientY;
    if (!toqueUsado && Math.abs(dy) > 42) {
      toqueUsado = true;
      intencao(Math.sign(dy));
    }
  }
  window.addEventListener('touchstart', (e) => {
    dedoNaTela = true;
    if (!ativo || ficha.aberta || e.touches.length > 1) { toqueY = null; return; }
    toqueY = e.touches[0].clientY;
    toqueUsado = false;
    noMenu = Boolean(e.target.closest?.('.menu'));
  }, { passive: true });
  // Subindo a página com o dedo até o topo, o passeio só prende quando o dedo sai da tela: preso com o dedo ainda
  // arrastando, a página voltaria a descer sem o passeio saber (o toque começou solto, com a rolagem livre).
  function dedoSaiu(e) {
    toqueY = null;
    if (e.touches.length) return;
    dedoNaTela = false;
    if (!prenderAoSoltar) return;
    prenderAoSoltar = false;
    if (!ativo && !pulando && !ficha.aberta && window.scrollY <= secao.offsetTop + 2) prender();
  }
  window.addEventListener('touchend', dedoSaiu, { passive: true });
  window.addEventListener('touchcancel', dedoSaiu, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (!ativo || ficha.aberta || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest?.('input, select, textarea, [contenteditable], dialog, .menu')) return;
    const k = e.key;
    if (k === ' ' && e.target.closest?.('button, a, summary')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(k)) { e.preventDefault(); intencao(1); }
    else if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(k)) { e.preventDefault(); intencao(-1); }
    else if (k === 'Home' && !introducao) { e.preventDefault(); irPara(0, { salto: true }); }
    else if (k === 'End' && !introducao) { e.preventDefault(); irPara(PASSOS.length - 1, { salto: true }); }
  });

  // Subindo a página até o topo, o passeio prende de novo (na parada em que ficou).
  function vigiarRolagem() {
    const y = window.scrollY;
    const dy = y - ultimoY;
    ultimoY = y;
    // Preso, a página só desce por um caminho de fora do passeio (o Tab levando o foco ao mapa, a busca do
    // navegador, o leitor de tela, dois dedos na tela): ele solta. Só descendo, para o quique do iOS no topo não soltar.
    // Com a tela ampliada pela pinça, o arraste que passa da borda da parte ampliada rola a página: aí o passeio
    // fica preso, e a página volta ao topo dele quando o zoom acaba (aoMudarZoom).
    if (ativo && !pulando && !ficha.aberta && dy > 0 && y > topo + 40) { if (!comZoom()) soltar(0); return; }
    if (ativo || pulando || ficha.aberta) return;
    if (dy < 0 && y <= secao.offsetTop + 2) {
      if (dedoNaTela) prenderAoSoltar = true;
      else prender();
    }
  }
  if (lenis) lenis.on('scroll', vigiarRolagem);
  else window.addEventListener('scroll', vigiarRolagem, { passive: true });

  // Links da página: #passeio volta ao passeio; os outros (mapa, visita...) soltam a página antes de ir.
  let linkRecente = null; // o popstate que alguns navegadores disparam ao seguir o link fica de fora (veja lá embaixo)
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    linkRecente = { href, t: performance.now() };
    if (href === '#passeio' || href.startsWith('#parada-')) {
      e.preventDefault();
      const i = href === '#passeio' ? -1 : indiceDe(href.slice(8));
      if (ativo) {
        if (i >= 0 && i !== atual) irPara(i, { salto: true });
        return;
      }
      const ir = () => {
        if (!ativo) prender();
        if (i >= 0 && i !== atual) irPara(i, { salto: true });
      };
      // Depois do clique: o menu do celular fecha primeiro e devolve a rolagem.
      setTimeout(() => {
        if (ativo) return;
        if (lenis) lenis.scrollTo(secao, { duration: 1.2, force: true, onComplete: ir });
        else {
          window.scrollTo({ top: secao.offsetTop, behavior: reduzido ? 'auto' : 'smooth' });
          setTimeout(ir, reduzido ? 0 : 900);
        }
      }, 0);
      return;
    }
    if (href.length < 2) return;
    let alvoLink = null;
    try { alvoLink = document.querySelector(href); } catch (erro) { return; }
    const fora = alvoLink && !secao.contains(alvoLink) && !alvoLink.contains(secao);
    // Solto, no meio da descida até uma área: o link leva a página para fora, e a ficha não abre no fim dela.
    if (!ativo) { if (fora && escolhida) vezSolto += 1; return; }
    if (fora) soltar(0);
  }, true);

  // ---------- visível, tamanho, giro ----------
  new IntersectionObserver(([e]) => {
    palcoVisivel = e.isIntersecting;
    vida.pausar(!palcoVisivel);
  }).observe(palco);
  // O tamanho é o do palco, não o da janela: a barra de rolagem some quando o passeio prende a tela (e volta
  // quando solta), e o palco muda de largura sem a janela mudar.
  let medida = '';
  let tamanho = null;
  function medirDeNovo() {
    const { l, a } = camera.medir();
    const nova = `${l}x${a}`;
    if (nova === medida) return false;
    medida = nova;
    tamanho = { l, a, celular: celular() };
    reservados = null;
    sincronizarNuvens();
    nevoaDesenhada = -1;
    return true;
  }
  let reenquadrarDepois = false;
  function remontar() {
    const antes = tamanho;
    const mudou = medirDeNovo();
    if (!mudou && !remontarDepois && !reenquadrarDepois) return;
    // Só a barra de rolagem mudou (ela some quando o passeio prende a tela e volta quando solta, no Windows e no Mac
    // com mouse; a ficha também a esconde enquanto está aberta): a largura muda pouco e o resto fica. A parada só se
    // reenquadra, sem refazer o texto e as setinhas; no meio de uma transição, isso espera ela acabar.
    const soBarra = mudou && antes && tamanho.a === antes.a && tamanho.celular === antes.celular && Math.abs(tamanho.l - antes.l) <= 40;
    // Na abertura ou com a ficha aberta, a parada é refeita depois (no fim da abertura ou quando a ficha fecha), no
    // tamanho novo. Se foi só a barra, com a ficha aberta, a parada só se reenquadra quando ela fechar.
    if (introducao || ficha.aberta) {
      if (mudou) {
        if (ficha.aberta && soBarra && !remontarDepois) reenquadrarDepois = true;
        else remontarDepois = true;
      }
      return;
    }
    if (!remontarDepois && (soBarra || (!mudou && reenquadrarDepois))) {
      if (ocupado || escolhida) {
        reenquadrarDepois = true;
        clearTimeout(esperaTamanho);
        esperaTamanho = setTimeout(remontar, 300);
        return;
      }
      reenquadrarDepois = false;
      reenquadrar();
      return;
    }
    reenquadrarDepois = false;
    if (ocupado && !escolhida) {
      corrida += 1;
      apressar();
      ocupado = false;
    }
    if (ocupado) { remontarDepois = true; return; }
    remontarDepois = false;
    montarParada(atual);
    nevoa = PASSOS[atual].tipo === 'alto' ? 0 : 1;
    gsap.set(filhosTexto(), { opacity: 1, y: 0 });
    chegar(atual);
    if (ativo) reprender();
  }
  function reenquadrar() {
    const passo = PASSOS[atual];
    if (passo.tipo !== 'filme') {
      camera.aplicar(enquadramento(passo.tipo === 'alto' ? 'alto' : passo.camera));
      base = { ...camera.estado };
    }
    posicionarSetas();
    mostrarSetas(true);
    if (ativo) reprender();
  }
  let esperaTamanho = null;
  const aoMudarTamanho = () => { clearTimeout(esperaTamanho); esperaTamanho = setTimeout(remontar, 180); };
  window.addEventListener('resize', aoMudarTamanho);
  if ('ResizeObserver' in window) new ResizeObserver(aoMudarTamanho).observe(chao);

  // ---------- começar ----------
  // Restauração da rolagem manual: o recarregar não cai no meio da página, e o voltar do navegador fica com o
  // popstate lá embaixo. Pelo ScrollTrigger, que guarda o modo ao ser registrado e o repõe a cada refresh (com o
  // "auto" que ele viu primeiro, desfaria o nosso).
  if ('scrollRestoration' in history) {
    if (ScrollTrigger?.clearScrollMemory) ScrollTrigger.clearScrollMemory('manual');
    else history.scrollRestoration = 'manual';
  }
  html.classList.add('passeio-pronto');
  // O endereço decide o começo: sem âncora (ou com #passeio), a abertura; com a âncora de uma seção da página, a
  // página vai até ela e o passeio fica solto. Os links antigos dos capítulos que viraram paradas (#mata, #lagos,
  // #viver, #praia) e os #parada-... levam direto à parada; uma âncora que não existe na página vale como nenhuma.
  const hash = location.hash;
  const ANTIGOS = { '#mata': 'mata', '#lagos': 'lagos', '#viver': 'lotes', '#praia': 'fim' };
  const inicial = indiceDe(ANTIGOS[hash] || (hash.startsWith('#parada-') ? hash.slice(8) : ''));
  let alvoDoHash = null;
  try { alvoDoHash = hash.length > 1 ? document.querySelector(hash) : null; } catch (erro) { /* âncora inválida */ }
  const comAbertura = inicial < 0 && (!alvoDoHash || ['#passeio', '#inicio', '#conteudo'].includes(hash));
  if (comAbertura || inicial >= 0) prender();
  medirDeNovo(); // depois de prender: sem a barra de rolagem, o palco fica mais largo
  if (comAbertura) {
    abertura();
  } else {
    const i = Math.max(0, inicial);
    montarParada(i);
    nevoa = PASSOS[i].tipo === 'alto' ? 0 : 1;
    introducao = false;
    chegar(i);
  }
  // Com a âncora de uma seção, o navegador desce até ela quando o endereço é aberto, mas não quando a página é
  // recarregada (a restauração manual vale para o recarregar também): aí a página vai até ela aqui.
  if (!comAbertura && inicial < 0 && alvoDoHash && Math.abs(alvoDoHash.getBoundingClientRect().top) >= 2) {
    if (lenis) lenis.scrollTo(alvoDoHash, { immediate: true, force: true });
    else alvoDoHash.scrollIntoView();
  }

  // O voltar e o avançar do navegador. Com a restauração da rolagem manual (para o recarregar não cair no meio da
  // página), o navegador não leva a página a lugar nenhum: sem âncora, ou com a do passeio ou de uma parada, o
  // passeio prende de novo; com a de uma seção, a página vai até ela. Alguns navegadores também disparam o popstate
  // ao seguir um link #...: esse já foi tratado no clique e fica de fora.
  addEventListener('popstate', () => {
    const h = location.hash;
    if (linkRecente && linkRecente.href === h && performance.now() - linkRecente.t < 1000) { linkRecente = null; return; }
    linkRecente = null;
    if (menuSite && !menuSite.hidden) menuSite.querySelector('.menu-fechar')?.click();
    const i = indiceDe(ANTIGOS[h] || (h.startsWith('#parada-') ? h.slice(8) : ''));
    let alvo = null;
    try { alvo = h.length > 1 ? document.querySelector(h) : null; } catch (erro) { /* âncora inválida */ }
    if (i >= 0 || !alvo || secao.contains(alvo) || alvo.contains(secao)) {
      // Com a âncora de uma parada, a ficha fecha na hora, para o passeio poder ir até ela. No meio da descida, a
      // ficha não abre, e o passeio vai para a parada quando a descida acabar.
      if (ficha.aberta) ficha.fechar(i >= 0 ? { semAnimacao: true } : undefined);
      else if (escolhida && i >= 0 && i !== atual) { vezSolto += 1; paradaPedida = i; }
      if (!ativo) prender();
      if (i >= 0 && i !== atual) irPara(i, { salto: true });
      return;
    }
    if (ficha.aberta) ficha.fechar({ semAnimacao: true });
    soltar(0);
    if (lenis) lenis.scrollTo(alvo, { immediate: true, force: true });
    else alvo.scrollIntoView();
  });

  return {
    irPara: (id) => {
      const i = indiceDe(id);
      if (i < 0) return;
      if (!ativo) prender();
      irPara(i, { salto: true });
    },
    get parada() { return PASSOS[atual].id; },
    get passos() { return PASSOS.map((p) => p.id); },
  };
}

// O texto de um .link-seta fica num span, para o sublinhado ter a largura das letras e a seta ficar fora dele.
function textoDoLink(texto) {
  const t = document.createElement('span');
  t.className = 'link-seta-texto';
  t.textContent = texto;
  return t;
}
