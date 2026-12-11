// Início: a cena fica presa por cerca de 150vh (110vh no celular). Enquanto ela rola:
//   1. a câmera do símbolo 3D entra na copa (o 3D lê o progresso por aoProgresso);
//   2. a palavra que pesa: MATA e PRAIA diminuem até 8%;
//   3. a cena se funde no primeiro render da mata (a trilha), que fica no palco para o capítulo seguinte.
// Com movimento reduzido: cena curta, sem escala e sem câmera, só fades.
export function iniciarInicio({ gsap, reduzido }) {
  const secao = document.querySelector('.inicio');
  const palavras = gsap.utils.toArray('[data-pesa]', secao);
  const apoio = gsap.utils.toArray('.inicio-texto, .inicio-assinatura', secao);
  const trilha = document.querySelector('.palco-render[data-render="trilha"]');
  const ouvintes = new Set();
  let progresso = 0;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate() {
      progresso = this.progress();
      ouvintes.forEach((f) => f(progresso));
    },
    scrollTrigger: {
      trigger: secao,
      start: 'top top',
      end: 'bottom bottom',
      scrub: reduzido ? true : 0.6,
      invalidateOnRefresh: true,
    },
  });

  if (!reduzido) tl.to(palavras, { scale: 0.92, duration: 1 }, 0);
  tl.to(apoio, { autoAlpha: 0, duration: 0.18 }, 0.6)
    .to(palavras, { opacity: 0, duration: 0.2 }, 0.72)
    .fromTo(trilha, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24 }, 0.7)
    .set({}, {}, 1);

  // Entrada do texto do início logo depois da abertura (ou já, se ela não acontecer). Se o script chegar
  // tarde, o texto já está na tela e fica como está.
  const comAbertura = document.documentElement.classList.contains('com-abertura');
  const decorrido = performance.now() / 1000;
  if (!reduzido && decorrido < 1.2) {
    gsap.from(['.barra', '.inicio-texto > *'], {
      y: (i) => (i === 0 ? -12 : 24),
      opacity: 0,
      duration: 0.7,
      ease: 'power4.out',
      stagger: 0.08,
      delay: comAbertura ? Math.max(0.1, 1.35 - decorrido) : 0.1,
      clearProps: 'transform,opacity',
    });
  }

  return {
    progresso: () => progresso,
    aoProgresso: (f) => ouvintes.add(f),
  };
}
