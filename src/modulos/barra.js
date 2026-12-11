// Barra: transparente enquanto o início está preso na tela; depois, a cor sólida do capítulo.
// O link do capítulo que está no meio da tela ganha aria-current (peso 600 e a ondinha embaixo).
export function iniciarBarra({ ScrollTrigger }) {
  const barra = document.querySelector('[data-barra]');
  const inicio = document.querySelector('.inicio');
  if (!barra || !inicio) return;

  ScrollTrigger.create({
    trigger: inicio,
    start: 'bottom bottom',
    onEnter: () => barra.classList.add('barra--solida'),
    onLeaveBack: () => barra.classList.remove('barra--solida'),
  });

  document.querySelectorAll('.barra-nav a[href^="#"]').forEach((link) => {
    const alvo = document.querySelector(link.getAttribute('href'));
    if (!alvo) return; // capítulo ainda não construído
    ScrollTrigger.create({
      trigger: alvo,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (st) => (st.isActive ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')),
    });
  });
}
