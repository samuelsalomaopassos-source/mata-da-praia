// Onde fica: a câmera chega perto do pino com a rolagem (o pino fica parado e a costa cresce em volta dele), um
// anel pulsa na ponta do pino e a linha até o mar se desenha, com "900 m". Pontos medidos nas próprias imagens
// (fração da imagem): a ponta do pino e a beira do mar na mesma altura. Se trocar a imagem, medir de novo.
const PONTOS = {
  deitada: { pino: [0.4974, 0.5949], mar: [0.615, 0.5949] }, // onde-satelite-16x9 (a ampliação de 21/12 manteve o enquadramento)
  emPe: { pino: [0.4963, 0.4995], mar: [0.615, 0.4995] }, // onde-satelite-9x16
};
const ZOOM = { ao_lado: 0.38, embaixo: 0.5 }; // quanto a costa cresce até a seção encher a tela
// Quando o texto fica embaixo (celular e tablet em pé), a câmera também sobe o pino para o terço de cima, sem
// descobrir a borda da imagem, para o pino e o "900 m" não ficarem atrás do título (nem do "Onde fica", em
// celular baixo).
const TEXTO_AO_LADO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';

export function iniciarOnde({ gsap, ScrollTrigger, reduzido }) {
  const secao = document.querySelector('[data-onde]');
  if (!secao) return;
  const palco = secao.querySelector('.onde-palco');
  const foto = secao.querySelector('[data-onde-foto]');
  const img = foto.querySelector('img');
  const linha = secao.querySelector('[data-onde-linha]');
  const anel = secao.querySelector('[data-onde-anel]');
  const mar = secao.querySelector('[data-onde-mar]');
  const texto = secao.querySelector('.onde-texto');
  const aoLado = matchMedia(TEXTO_AO_LADO);
  let zoom = 1;
  let desenho = reduzido ? 1 : 0;

  // Onde uma fração da imagem cai no palco, com object-fit: cover (antes do zoom).
  function naTela(fx, fy) {
    const l = palco.clientWidth;
    const a = palco.clientHeight;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const k = Math.max(l / w, a / h);
    return [(l - w * k) / 2 + fx * w * k, (a - h * k) / 2 + fy * h * k];
  }

  function desenhar() {
    if (!img.naturalWidth) return;
    const pts = img.naturalWidth > img.naturalHeight ? PONTOS.deitada : PONTOS.emPe;
    const [px, py] = naTela(...pts.pino);
    const [mx] = naTela(...pts.mar);
    const l = palco.clientWidth;
    const a = palco.clientHeight;
    const alvo = Math.min(a * 0.3, texto.offsetTop - 56);
    const sobe = aoLado.matches ? 0 : Math.min(Math.max(0, py - alvo), (a - py) * (zoom - 1));
    gsap.set(foto, { transformOrigin: `${px.toFixed(1)}px ${py.toFixed(1)}px`, scale: zoom, y: -sobe });
    const y = py - sobe;
    const beira = px + (mx - px) * zoom; // a beira do mar depois do zoom
    const ponta = px + (beira - px) * desenho;
    linha.setAttribute('d', desenho > 0.01 ? `M${px.toFixed(1)} ${y.toFixed(1)}H${ponta.toFixed(1)}` : '');
    anel.style.transform = `translate(${px.toFixed(1)}px, ${y.toFixed(1)}px)`;
    // O "900 m" vai ao lado da ponta da linha; se não couber na tela, sobe para cima dela.
    const ml = mar.offsetWidth;
    const ma = mar.offsetHeight;
    const cabe = beira + 14 + ml <= l - 12;
    const xm = cabe ? beira + 14 : Math.min(beira - ml / 2, l - ml - 12);
    const ym = cabe ? y - ma / 2 : y - ma - 14;
    mar.style.transform = `translate(${xm.toFixed(1)}px, ${ym.toFixed(1)}px)`;
    secao.classList.toggle('is-chegou', desenho >= 0.98);
    secao.classList.add('is-pronta');
  }

  const suave = (t) => t * t * (3 - 2 * t);
  if (!reduzido) {
    ScrollTrigger.create({
      trigger: secao,
      start: 'top bottom',
      end: 'top top',
      scrub: true,
      onUpdate: (self) => {
        const t = self.progress;
        zoom = 1 + (aoLado.matches ? ZOOM.ao_lado : ZOOM.embaixo) * suave(t);
        desenho = suave(Math.min(1, Math.max(0, (t - 0.5) / 0.4)));
        desenhar();
      },
    });
  }
  img.addEventListener('load', desenhar);
  if (img.complete) desenhar();
  new ResizeObserver(desenhar).observe(palco);
}
