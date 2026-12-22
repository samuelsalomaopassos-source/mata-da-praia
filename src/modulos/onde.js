// Onde fica: a praia de dia, num quadro 4K do VT de drone (6:50,4; ferramentas/onde.mjs), desde 21/12/2026 (noite).
// Com a rolagem, a câmera chega bem devagar perto da restinga, onde o coqueiro sozinho separa o rio da areia (a foto
// cresce em volta dele). Antes foi o satélite da costa (repetia a abertura e o mapa) e depois um quadro noturno do
// drone, que o Samuel achou de "qualidade péssima": além do ruído, a foto era ampliada até 1,3x. Ponto medido na
// própria imagem (fração da imagem); se trocar a imagem, medir de novo.
const FOCO = {
  deitada: [0.615, 0.546], // onde-praia-dia-16x9 (recorte 3148×1770 a partir de 0, 0 do quadro 4K)
  emPe: [0.685, 0.448], // onde-praia-dia-9x16 (recorte 1216×2160 a partir de 1100, 0)
};
// Quanto a foto cresce até a seção encher a tela: pouco, para ela não perder nitidez (o sizes do index.html cobre
// até 1,1x) e o movimento ficar só uma respiração.
const ZOOM = { ao_lado: 0.1, embaixo: 0.06 };
// Quando o texto fica embaixo (celular e tablet em pé), a câmera também sobe o foco para o terço de cima, sem
// descobrir a borda da imagem, para ele não ficar atrás do título.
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

  // Onde uma fração da imagem cai no palco, com object-fit: cover e o object-position do onde.css (antes do zoom).
  function naTela(fx, fy) {
    const l = palco.clientWidth;
    const a = palco.clientHeight;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const k = Math.max(l / w, a / h);
    const [ox = 0.5, oy = 0.5] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    return [(l - w * k) * ox + fx * w * k, (a - h * k) * oy + fy * h * k];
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
