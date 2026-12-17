// Menu do celular: tela cheia, prende o foco enquanto aberto e fecha com Esc.
export function iniciarMenu({ lenis }) {
  const menu = document.getElementById('menu');
  const abrir = document.querySelector('.barra-menu');
  if (!menu || !abrir) return;
  const fechar = menu.querySelector('.menu-fechar');
  let focoAnterior = null;

  const focaveis = () => [...menu.querySelectorAll('a[href], button:not([disabled])')];

  function tecla(e) {
    if (e.key === 'Escape') return fecha();
    if (e.key !== 'Tab') return;
    const lista = focaveis();
    const i = lista.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); lista[lista.length - 1].focus(); }
    else if (!e.shiftKey && i === lista.length - 1) { e.preventDefault(); lista[0].focus(); }
  }

  function abre() {
    focoAnterior = document.activeElement;
    menu.hidden = false;
    abrir.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    lenis?.stop();
    fechar.focus();
    document.addEventListener('keydown', tecla);
  }

  function fecha(devolverFoco = true) {
    menu.hidden = true;
    abrir.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    // Com o passeio preso, quem solta a rolagem é ele (src/modulos/passeio.js).
    if (!document.documentElement.classList.contains('passeio-preso')) lenis?.start();
    document.removeEventListener('keydown', tecla);
    if (devolverFoco) focoAnterior?.focus();
  }

  abrir.addEventListener('click', abre);
  fechar.addEventListener('click', () => fecha());
  menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) fecha(false); });
}
