// Mata da Praia: entrada do site. Rolagem (Lenis + GSAP ScrollTrigger), barra, menu, o passeio de drone
// (com as fichas das áreas), o mapa, o formulário da visita e as entradas.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { iniciarBarra } from './modulos/barra.js';
import { iniciarMenu } from './modulos/menu.js';
import { iniciarPasseio } from './modulos/passeio.js';
import { iniciarMapa } from './modulos/mapa.js';
import { iniciarVisita } from './modulos/visita.js';
import { iniciarOnde } from './modulos/onde.js';
import { iniciarQuem } from './modulos/quem.js';
import { iniciarEntradas } from './modulos/entradas.js';
import { iniciarCookies } from './modulos/cookies.js';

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

iniciarPasseio(ctx);
iniciarBarra(ctx);
iniciarMenu(ctx);
iniciarMapa(ctx);
iniciarOnde(ctx);
iniciarQuem(ctx);
iniciarVisita(ctx);
iniciarEntradas(ctx);
iniciarCookies();

// As fontes mudam a altura das linhas: recalcular as posições quando chegarem.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
