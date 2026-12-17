// Barra: transparente sobre o passeio de drone; quando a página segue para o mapa, a cor sólida do capítulo.
// O link do capítulo que está no meio da tela ganha aria-current (peso 600 e a ondinha embaixo).
export function iniciarBarra({ ScrollTrigger }) {
  const barra = document.querySelector('[data-barra]');
  const passeio = document.querySelector('[data-passeio]');
  if (!barra || !passeio) return;

  ScrollTrigger.create({
    trigger: passeio,
    start: () => `bottom ${barra.offsetHeight}px`, // texto nenhum passa por baixo de uma barra transparente
    onEnter: () => barra.classList.add('barra--solida'),
    onLeaveBack: () => barra.classList.remove('barra--solida'),
  });

  // A cor da barra acompanha o capítulo que está embaixo dela (lagos, praia e mapa têm a sua).
  document.querySelectorAll('[data-barra-cor]').forEach((secao) => {
    ScrollTrigger.create({
      trigger: secao,
      start: 'top 80px',
      end: 'bottom 80px',
      onToggle: (st) => {
        if (st.isActive) barra.style.setProperty('--barra-cor', secao.dataset.barraCor);
        else if (barra.style.getPropertyValue('--barra-cor') === secao.dataset.barraCor) barra.style.removeProperty('--barra-cor');
      },
    });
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
