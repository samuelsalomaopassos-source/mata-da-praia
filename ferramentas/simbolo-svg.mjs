// Monta o SVG do símbolo a partir de src/modulos/simbolo-geometria.js.
// O vite.config.js troca os marcadores <!-- simbolo:poster --> e <!-- simbolo:abertura --> do index.html
// por este SVG, então o símbolo chega pronto no HTML (sem depender de JS) e a geometria fica num lugar só.
import { VIEWBOX, CORES, FILEIRA, TRONCOS, ONDAS, caminhoOnda, caminhoFileira } from '../src/modulos/simbolo-geometria.js';

export function svgSimbolo(variante = 'poster') {
  const id = `simbolo-recorte-${variante}`;
  // No pôster as ondas correm: o caminho começa uma onda antes, e o recorte esconde a sobra.
  // Na abertura o traço se desenha da esquerda para a direita, então o caminho cobre só o que aparece.
  const xIni = variante === 'poster' ? ONDAS.x0 - ONDAS.comprimento : ONDAS.x0;
  const xFim = variante === 'poster' ? ONDAS.x1 + ONDAS.comprimento : ONDAS.x1;
  const fileiras = [0, 1, 2]
    .map((i) => `<path class="simbolo-fileira" pathLength="1" d="${caminhoFileira(i)}" stroke="${CORES.fileiras[i]}"/>`)
    .join('');
  const troncos = TRONCOS
    .map((t) => `<rect class="simbolo-tronco" x="${t.x}" y="${t.y}" width="${t.largura}" height="${t.altura}" fill="${CORES.tronco}"/>`)
    .join('');
  const ondas = ONDAS.medias
    .map((m, i) => `<path class="simbolo-onda" pathLength="1" d="${caminhoOnda(m, xIni, xFim)}" stroke="${CORES.ondas[i]}"/>`)
    .join('');
  return (
    `<svg class="simbolo simbolo--${variante}" viewBox="${VIEWBOX.join(' ')}" aria-hidden="true" focusable="false">` +
    `<defs><clipPath id="${id}"><rect x="${ONDAS.x0}" y="0" width="${ONDAS.x1 - ONDAS.x0}" height="800"/></clipPath></defs>` +
    `<g class="simbolo-troncos">${troncos}</g>` +
    `<g class="simbolo-copa" fill="none" stroke-width="${FILEIRA.espessura}" stroke-linejoin="miter" stroke-miterlimit="4">${fileiras}</g>` +
    `<g class="simbolo-ondas" fill="none" stroke-width="${ONDAS.espessura}" clip-path="url(#${id})">${ondas}</g>` +
    `</svg>`
  );
}

// node ferramentas/simbolo-svg.mjs > simbolo.svg  (para conferir à parte)
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`) {
  process.stdout.write(svgSimbolo(process.argv[2] || 'abertura').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
}
