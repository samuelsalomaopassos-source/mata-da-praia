// Decide se o símbolo vai em 3D e carrega o three.js só quando vai. Sem WebGL, com economia de dados,
// rede 2G, pouca memória ou movimento reduzido, fica o pôster em SVG que já veio no HTML.
export function podeTer3D() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const rede = navigator.connection;
  if (rede && (rede.saveData || /(^|-)2g$/.test(rede.effectiveType || ''))) return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return false;
  try {
    const teste = document.createElement('canvas');
    const gl = teste.getContext('webgl2') || teste.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export async function carregarSimbolo3D() {
  const canvas = document.querySelector('.simbolo-3d');
  const cena = document.querySelector('.palco-cena');
  const caixa = document.querySelector('[data-simbolo-caixa]');
  if (!canvas || !cena || !caixa) return null;
  try {
    const { criarSimbolo3D } = await import('./simbolo3d.js');
    return criarSimbolo3D({ canvas, cena, caixa, celular: matchMedia('(max-width: 1023px)').matches });
  } catch (erro) {
    console.warn('Símbolo 3D indisponível; fica o pôster.', erro);
    return null;
  }
}
