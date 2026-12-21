// Quem faz: o "30" conta quando aparece, e a casa do projeto passeia por fora em vídeo quando metade dela está na
// tela (para quando sai). Com movimento reduzido ou economia de dados, fica a foto e o botão toca quando pedir.
export function iniciarQuem({ gsap, ScrollTrigger, reduzido }) {
  const secao = document.querySelector('[data-quem]');
  if (!secao) return;

  const trinta = secao.querySelector('.quem-30');
  if (trinta && !reduzido) {
    const n = { v: 0 };
    ScrollTrigger.create({
      trigger: trinta,
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.fromTo(n, { v: 0 }, { v: 30, duration: 1.6, ease: 'power3.out', onUpdate: () => { trinta.textContent = String(Math.round(n.v)); } }),
    });
  }

  const fig = secao.querySelector('.quem-casa');
  const video = secao.querySelector('[data-quem-video]');
  const botao = secao.querySelector('[data-quem-botao]');
  if (!fig || !video || !botao) return;
  const economia = Boolean(navigator.connection?.saveData);
  const sozinho = !reduzido && !economia;
  let parouAMao = false;
  let visivel = false;

  function rotulo() {
    const tocando = !video.paused;
    botao.setAttribute('aria-pressed', String(tocando));
    botao.textContent = tocando ? 'Pausar' : video.currentTime > 0 ? 'Continuar' : 'Ver a casa por fora';
  }
  async function tocar() {
    if (!video.getAttribute('src')) {
      video.src = `${import.meta.env.BASE_URL}video/tour-casa-${innerWidth >= 1024 ? 1080 : 720}.mp4?v=1`;
    }
    try { await video.play(); } catch { /* o navegador recusou: fica a foto */ }
  }
  video.addEventListener('playing', () => { fig.classList.add('is-tocando'); rotulo(); });
  video.addEventListener('pause', rotulo);
  botao.addEventListener('click', () => {
    if (video.paused) { parouAMao = false; tocar(); } else { parouAMao = true; video.pause(); }
  });
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && sozinho && !parouAMao) tocar();
    else if (!visivel && !video.paused) video.pause();
  }, { threshold: 0.5 }).observe(fig);
}
