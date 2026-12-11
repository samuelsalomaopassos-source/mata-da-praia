// Mata da Praia: entrada do site. Rolagem (Lenis + GSAP ScrollTrigger), abertura, início, palco, entradas,
// divisores, pétalas e, depois da primeira pintura, o símbolo 3D (three.js carrega sob demanda).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { iniciarBarra } from './modulos/barra.js';
import { iniciarMenu } from './modulos/menu.js';
import { iniciarInicio } from './modulos/inicio.js';
import { iniciarPalco } from './modulos/palco.js';
import { iniciarEntradas } from './modulos/entradas.js';
import { iniciarDivisores } from './modulos/divisor.js';
import { iniciarPetalas } from './modulos/petalas.js';
import { podeTer3D, carregarSimbolo3D } from './modulos/simbolo.js';

gsap.registerPlugin(ScrollTrigger);

const html = document.documentElement;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toque = matchMedia('(pointer: coarse)').matches;
if (new URLSearchParams(location.search).has('revisao')) html.classList.add('revisao');

// Rolagem com peso no mouse; no toque e com movimento reduzido fica a do navegador.
let lenis = null;
if (!reduzido && !toque) {
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true, anchors: true, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const ctx = { gsap, ScrollTrigger, lenis, reduzido };

iniciarBarra(ctx);
iniciarMenu(ctx);
const inicio = iniciarInicio(ctx);
iniciarPalco(ctx);
iniciarEntradas(ctx);
iniciarDivisores(ctx);
// As pétalas viram espuma na primeira onda do símbolo só enquanto ele está parado, no começo do início.
iniciarPetalas({ ...ctx, aguaAtiva: () => inicio.progresso() < 0.04 });

// O símbolo 3D entra depois da primeira pintura. Sem WebGL, com economia de dados, aparelho fraco ou
// movimento reduzido, fica o pôster em SVG (que já está no HTML).
if (podeTer3D()) {
  const ocioso = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  ocioso(() => {
    carregarSimbolo3D().then((simbolo) => {
      if (!simbolo) return;
      inicio.aoProgresso((p) => simbolo.progresso(p));
      simbolo.progresso(inicio.progresso());
    });
  }, { timeout: 900 });
}

// As fontes mudam a altura das linhas: recalcular as posições quando chegarem.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
