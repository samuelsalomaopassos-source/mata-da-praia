// A praia: no computador a metade da foto se abre até a tela inteira (a divisão do palco se rompe); no
// celular a praia já ocupa a tela e a câmera recua. A palavra "Praia" chega depois. Preso à rolagem.
const DIVIDIDO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';

export function iniciarPraia({ gsap, reduzido }) {
  const voo = document.querySelector('[data-praia]');
  if (!voo || reduzido) return; // sem movimento: a foto já aparece inteira, com a palavra (CSS)
  const foto = voo.querySelector('.praia-foto');
  const img = foto.querySelector('img');
  const chegam = voo.querySelectorAll('.praia-palavra, .praia-legenda');
  // Depois de cada refresh (fontes, resize) o GSAP volta os estilos e, parado no 0, não redesenha: força o
  // desenho no ponto atual, para a foto começar aberta pela metade e não inteira.
  const gatilho = {
    trigger: voo, start: 'top top', end: 'bottom bottom', scrub: 0.6,
    onRefresh: (st) => st.animation?.progress(1, true).progress(st.progress, true),
  };

  const mm = gsap.matchMedia();
  mm.add(DIVIDIDO, () => {
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...gatilho } })
      .fromTo(foto, { clipPath: 'inset(0% 50% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power2.inOut' }, 0)
      .fromTo(img, { scale: 1.22 }, { scale: 1, duration: 1 }, 0)
      .fromTo(chegam, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', stagger: 0.05 }, 0.5);
  });
  mm.add('(max-width: 1023px) and (orientation: portrait), (max-width: 1023px) and (min-height: 561px), (max-width: 559px)', () => {
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...gatilho } })
      .fromTo(img, { scale: 1.28 }, { scale: 1, duration: 1 }, 0)
      .fromTo(chegam, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.05 }, 0.3);
  });
}
