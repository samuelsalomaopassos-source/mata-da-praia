// Mata da Praia: entrada do site. Rolagem (Lenis + GSAP ScrollTrigger), barra, menu, início, a câmera do
// passeio pelos renders, as chaves dos lagos, a praia, o mapa, o formulário da visita e as entradas.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { iniciarBarra } from './modulos/barra.js';
import { iniciarMenu } from './modulos/menu.js';
import { iniciarInicio } from './modulos/inicio.js';
import { iniciarCamera } from './modulos/camera.js';
import { iniciarAbas } from './modulos/abas.js';
import { iniciarPraia } from './modulos/praia.js';
import { iniciarMapa } from './modulos/mapa.js';
import { iniciarVisita } from './modulos/visita.js';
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

iniciarBarra(ctx);
iniciarMenu(ctx);
iniciarInicio(ctx);
iniciarCamera(ctx);
iniciarAbas(ctx);
iniciarPraia(ctx);
iniciarMapa(ctx);
iniciarVisita(ctx);
iniciarEntradas(ctx);
iniciarCookies();

// As fontes mudam a altura das linhas: recalcular as posições quando chegarem.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
