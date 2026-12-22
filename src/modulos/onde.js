// Onde fica: a praia ao anoitecer, tirada do drone do cliente (quadro de 1:24 do drone-bruto-praia-noite, tratado
// em 21/12/2026). Com a rolagem, a câmera chega perto da barraca acesa (a foto cresce em volta dela). Até 21/12 a
// imagem era o satélite da costa, com um pino, um anel e a linha dos 900 m até o mar; o Samuel pediu outra ideia,
// porque o satélite se repetia na abertura e no mapa. O "900 m" ficou no texto. Ponto medido na própria imagem
// (fração da imagem); se trocar a imagem, medir de novo.
const FOCO = {
  deitada: [0.711, 0.646], // onde-praia-noite-16x9 (recorte 2560×1440 a partir de 640, 300 do quadro 4K)
  emPe: [0.502, 0.569], // onde-praia-noite-9x16 (recorte 1215×2160 a partir de 1850, 0)
};
const ZOOM = { ao_lado: 0.3, embaixo: 0.2 }; // quanto a foto cresce até a seção encher a tela (em pé, pouco: mais que isso a
// barraca toma a tela e some a praia)
// Quando o texto fica embaixo (celular e tablet em pé), a câmera também sobe a barraca para o terço de cima, sem
// descobrir a borda da imagem, para ela não ficar atrás do título.
const TEXTO_AO_LADO = '(min-width: 1024px), (orientation: landscape) and (min-width: 560px) and (max-height: 560px)';

export function iniciarOnde({ gsap, ScrollTrigger, reduzido }) {
  const secao = document.querySelector('[data-onde]');
  if (!secao) return;
  const palco = secao.querySelector('.onde-palco');
  const foto = secao.querySelector('[data-onde-foto]');
  const img = foto.querySelector('img');
  const texto = secao.querySelector('.onde-texto');
  const aoLado = matchMedia(TEXTO_AO_LADO);
  let zoom = 1;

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
    const [px, py] = naTela(...(img.naturalWidth > img.naturalHeight ? FOCO.deitada : FOCO.emPe));
    const a = palco.clientHeight;
    const alvo = Math.min(a * 0.3, texto.offsetTop - 56);
    const sobe = aoLado.matches ? 0 : Math.min(Math.max(0, py - alvo), (a - py) * (zoom - 1));
    gsap.set(foto, { transformOrigin: `${px.toFixed(1)}px ${py.toFixed(1)}px`, scale: zoom, y: -sobe });
  }

  const suave = (t) => t * t * (3 - 2 * t);
  if (!reduzido) {
    ScrollTrigger.create({
      trigger: secao,
      start: 'top bottom',
      end: 'top top',
      scrub: true,
      onUpdate: (self) => {
        zoom = 1 + (aoLado.matches ? ZOOM.ao_lado : ZOOM.embaixo) * suave(self.progress);
        desenhar();
      },
    });
  }
  img.addEventListener('load', desenhar);
  if (img.complete) desenhar();
  new ResizeObserver(desenhar).observe(palco);
}
