// Quem faz: o "30" conta quando aparece, e a casa do projeto passeia por fora em vídeo quando metade dela está na
// tela (para quando sai). Com movimento reduzido ou economia de dados, fica a foto e o botão toca quando pedir.
export function iniciarQuem({ gsap, ScrollTrigger, reduzido }) {
  const secao = document.querySelector('[data-quem]');
  if (!secao) return;

  const trinta = secao.querySelector('.quem-30');
  if (trinta && !reduzido) contarComoRolo(trinta, { gsap, ScrollTrigger });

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

// O "30" conta como um contador de rolo (pedido do Samuel em 21/12: o número que crescia "bugava"). Antes o texto
// trocava a cada quadro, e na Fraunces cada algarismo tem uma largura (o tabular-nums não vale nela): o título
// quebrava de novo enquanto contava (de 2 para 3 linhas no PC, no tablet e no notebook) e tudo embaixo pulava.
// Agora o espaço é o do "30" final desde o começo: cada coluna guarda o algarismo final, invisível, que dá a largura
// e a linha de base, e por cima corre uma fita de algarismos que só anda com transform (nada redesenha a página).
// A unidade passa por todos os números (0 a 9, três vezes, até o 0) e a dezena vira quando a unidade passa do 9
// para o 0, como num odômetro. O leitor de tela ouve só o "30". Com movimento reduzido, o 30 fica parado.
function contarComoRolo(el, { gsap, ScrollTrigger }) {
  const final = el.textContent.trim();
  if (!/^\d{2}$/.test(final)) return;
  const alvo = Number(final);
  const fitas = [
    ['\u00a0', ...Array.from({ length: Number(final[0]) }, (_, i) => String(i + 1))], // dezena: vazia, 1, 2, 3
    Array.from({ length: alvo + 1 }, (_, i) => String(i % 10)), // unidade: 0 1 ... 9 0 1 ... 9 0
  ];
  // O rolo só existe enquanto gira: antes e depois, o título tem o texto "30" puro (o que o buscador e o copiar e colar
  // pegam). As reservas têm a largura dos algarismos finais, então a troca do rolo pelo texto não mexe na linha.
  let colunas = [];
  const montar = () => {
    const leitor = document.createElement('span');
    leitor.className = 'so-leitor';
    leitor.textContent = final;
    const rolo = document.createElement('span');
    rolo.className = 'quem-rolo';
    rolo.setAttribute('aria-hidden', 'true');
    colunas = fitas.map((digitos, i) => {
      const col = document.createElement('span');
      col.className = 'quem-rolo-col';
      const reserva = document.createElement('span');
      reserva.className = 'quem-rolo-reserva';
      reserva.textContent = final[i];
      const fita = document.createElement('span');
      fita.className = 'quem-rolo-fita';
      digitos.forEach((d) => { const s = document.createElement('span'); s.textContent = d; fita.append(s); });
      col.append(reserva, fita);
      rolo.append(col);
      return fita;
    });
    el.replaceChildren(leitor, rolo);
    el.classList.add('is-rolo');
  };
  const desmontar = () => { el.classList.remove('is-rolo'); el.textContent = final; };
  // Na fita, cada algarismo tem uma linha um pouco mais alta que a do título (1,12 contra 0,95), para o vizinho de cima e o de
  // baixo ficarem longe da janela da coluna e não aparecerem pela borda. A fita sobe meia diferença para o algarismo
  // da janela cair na mesma linha de base do resto do título. Tudo em em: acompanha a fonte em qualquer tela.
  let passo = 1.12;
  const n = { v: 0 };
  const pintar = () => {
    const v = n.v;
    const dezena = Math.min(fitas[0].length - 1, Math.floor(v / 10) + Math.max(0, (v % 10) - 9));
    colunas[0].style.transform = `translate3d(0, ${(-dezena * passo).toFixed(4)}em, 0)`;
    colunas[1].style.transform = `translate3d(0, ${(-v * passo).toFixed(4)}em, 0)`;
  };
  // O rolo se monta (no 0) um pouco antes de o título entrar, para ninguém ver o "30" virar "0" na hora de contar.
  let montado = false;
  const preparar = () => {
    if (montado) return;
    montado = true;
    montar();
    const cs = getComputedStyle(el);
    const fonte = parseFloat(cs.fontSize);
    const linha = parseFloat(cs.lineHeight) / fonte;
    passo = parseFloat(getComputedStyle(colunas[1].firstElementChild).lineHeight) / fonte || 1.12;
    if (linha) colunas.forEach((fita) => { fita.style.top = `${(-(passo - linha) / 2).toFixed(4)}em`; });
    pintar();
  };
  ScrollTrigger.create({ trigger: el, start: 'top bottom', once: true, onEnter: preparar });
  // Conta assim que o número aparece inteiro (a base dele chega à borda de baixo da tela). Com 'top 85%', no celular
  // pequeno o título ficava um tempo parado em "de  0 anos" antes de começar a contar.
  ScrollTrigger.create({
    trigger: el,
    start: 'bottom bottom',
    once: true,
    onEnter: () => {
      preparar();
      gsap.to(n, { v: alvo, duration: 1.5, ease: 'power3.inOut', onUpdate: pintar, onComplete: desmontar });
    },
  });
}
