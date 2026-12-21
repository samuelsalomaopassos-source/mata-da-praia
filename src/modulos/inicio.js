// Início: quando a abertura toca (primeira visita), a barra e o texto entram no momento em que a cortina
// sobe. Nas outras visitas o texto já está lá, sem piscar; só a costa se aproxima (CSS).
export function iniciarInicio({ gsap, reduzido }) {
  const html = document.documentElement;
  if (reduzido || !html.classList.contains('com-abertura')) return;
  const decorrido = performance.now() / 1000;
  const atraso = Math.max(0.05, 2.3 - decorrido); // a cortina sobe em 2,15 s (abertura.css)
  // clearProps devolve o controle ao CSS (o botão da barra aparece e some pela classe da barra).
  gsap.from('.barra > *', { y: -12, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05, delay: atraso, clearProps: 'opacity,transform' });
  gsap.from(['.inicio-titulo span', '.inicio-frase', '.inicio-acoes'], {
    y: 32,
    opacity: 0,
    duration: 1,
    ease: 'power4.out',
    stagger: 0.09,
    delay: atraso + 0.08,
    clearProps: 'opacity,transform',
  });
}
