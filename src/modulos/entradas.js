// Entradas por capítulo, uma vez: título, texto e imagem com 80 ms entre eles, subindo 24 px em 700 ms
// (curva-saida). O que já está na tela quando a página abre não some para entrar de novo. Sem JS ou com
// movimento reduzido, tudo já está na tela.
export function iniciarEntradas({ gsap, ScrollTrigger, reduzido }) {
  if (reduzido) return;
  const itens = gsap.utils.toArray('[data-entra]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
  if (!itens.length) return;
  gsap.set(itens, { opacity: 0, y: 24 });
  ScrollTrigger.batch(itens, {
    start: 'top 88%',
    once: true,
    onEnter: (lote) =>
      gsap.to(lote, { opacity: 1, y: 0, duration: 0.7, ease: 'power4.out', stagger: 0.08, overwrite: true }),
  });
}
