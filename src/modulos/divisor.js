// Divisor de pares: a onda respira devagar e, perto do dedo ou do mouse, sobe até 18 px naquele ponto
// e volta em cerca de 600 ms. Período 72 px, amplitude 8 px (tokens space-7 e space-2).
export function iniciarDivisores({ reduzido }) {
  const W = 400, MEIO = 28, PERIODO = 72, BASE = 8, PICO = 10, SIGMA = 70;
  const estados = [...document.querySelectorAll('[data-divisor]')].map((linha) => {
    const s = { svg: linha.querySelector('svg'), path: linha.querySelector('path'), px: -999, forca: 0, alvo: 0, fase: Math.random() * 6, visivel: false };
    const onde = (e) => { const r = s.svg.getBoundingClientRect(); s.px = ((e.clientX - r.left) / r.width) * W; };
    linha.addEventListener('pointermove', (e) => { onde(e); s.alvo = PICO; ligar(); });
    linha.addEventListener('pointerdown', (e) => { onde(e); s.alvo = PICO; s.forca = PICO; ligar(); });
    linha.addEventListener('pointerleave', () => { s.alvo = 0; });
    linha.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') s.alvo = 0; });
    return s;
  });
  if (!estados.length) return;

  function desenha(s) {
    let d = '';
    for (let x = 0; x <= W; x += 4) {
      const g = Math.exp(-((x - s.px) ** 2) / (2 * SIGMA * SIGMA));
      const y = MEIO + (BASE + s.forca * g) * Math.sin((x / PERIODO) * Math.PI * 2 + s.fase);
      d += (x === 0 ? 'M' : 'L') + x + ' ' + y.toFixed(2);
    }
    s.path.setAttribute('d', d);
  }
  estados.forEach(desenha);
  if (reduzido) return;

  let rodando = false, ultimo = 0;
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    let algum = false;
    for (const s of estados) {
      if (!s.visivel) continue;
      algum = true;
      s.forca += (s.alvo - s.forca) * Math.min(1, dt * 6);
      s.fase += dt * 0.9;
      desenha(s);
    }
    if (algum && !document.hidden) requestAnimationFrame(quadro);
    else rodando = false;
  }
  function ligar() {
    if (rodando) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => { const s = estados.find((x) => x.svg.parentElement === en.target); if (s) s.visivel = en.isIntersecting; });
    ligar();
  });
  estados.forEach((s) => io.observe(s.svg.parentElement));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ligar(); });
}
