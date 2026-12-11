// O símbolo 3D do início (docs/02, seção 4).
//   Geometria: três fileiras em "M" extrudadas (cerca de 12% da largura, chanfro pequeno), dois troncos e
//   três ondas em tubo. Cores das fileiras e ondas do logo, material fosco (roughness 0,7, metalness 0).
//   Luz: principal quente do alto à esquerda, preenchimento frio da direita, ambiente baixa. Sem chão.
//   Parado: as árvores balançam 1 a 2 graus num ciclo de 6 s e as ondas correm sem parar.
//   Ponteiro ou dedo perto das ondas: a amplitude sobe naquele ponto (a curva do DivisorDePares).
//   Rolagem: a câmera avança para o vão entre as fileiras, como se entrasse na copa.
// Encaixe: a câmera é calculada para o plano do símbolo cair exatamente sobre o pôster em SVG, para a
// abertura e o pôster se fundirem no 3D no mesmo lugar.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry,
  BoxGeometry, TubeGeometry, SphereGeometry, LineCurve3, Vector2, Vector3, DirectionalLight,
  HemisphereLight, Raycaster, Plane, MathUtils, SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VIEWBOX, CENTRO, CORES, FILEIRA, TRONCOS, ONDAS } from './simbolo-geometria.js';

const U = 0.01; // 100 unidades do desenho = 1 unidade da cena
const X = (x) => (x - CENTRO.x) * U;
const Y = (y) => (CENTRO.y - y) * U;
const PIVO = 540; // base dos troncos: o balanço gira em torno dela
const VAO = 252.5; // altura do vão entre a primeira e a segunda fileira, no centro (onde a câmera entra)
const PROFUNDIDADE = 0.9; // ~12% da largura

const lerp = MathUtils.lerp;
const clamp = MathUtils.clamp;
const suave = (t) => t * t * (3 - 2 * t);

export function criarSimbolo3D({ canvas, cena, caixa, celular }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const dprMax = celular ? 1.5 : 2;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.05, 400);

  scene.add(new HemisphereLight('#e6f2e8', '#0b2a1a', 1.15));
  const chave = new DirectionalLight('#fff0d6', 2.3);
  chave.position.set(-5, 8, 9);
  const frio = new DirectionalLight('#cfe6ff', 0.85);
  frio.position.set(8, 0.5, 5);
  scene.add(chave, frio);

  const simbolo = new Group();
  scene.add(simbolo);

  // Árvores: fileiras e troncos giram em torno da base dos troncos.
  const arvores = new Group();
  arvores.position.y = Y(PIVO);
  simbolo.add(arvores);
  const fileiras = CORES.fileiras.map((cor, i) => {
    const forma = new Shape(FILEIRA.contorno.map(([x, y]) => new Vector2(X(x), Y(y + i * FILEIRA.passo) - Y(PIVO))));
    const geo = new ExtrudeGeometry(forma, {
      depth: PROFUNDIDADE, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.025, bevelSegments: 2, curveSegments: 1,
    });
    geo.translate(0, 0, -PROFUNDIDADE / 2);
    const grupo = new Group();
    grupo.add(new Mesh(geo, new MeshStandardMaterial({ color: cor, roughness: 0.7, metalness: 0 })));
    arvores.add(grupo);
    return grupo;
  });
  const matTronco = new MeshStandardMaterial({ color: CORES.tronco, roughness: 0.7, metalness: 0 });
  for (const t of TRONCOS) {
    const tronco = new Mesh(new BoxGeometry(t.largura * U, t.altura * U, 0.34), matTronco);
    tronco.position.set(X(t.x + t.largura / 2), Y(t.y + t.altura / 2) - Y(PIVO), -0.06);
    arvores.add(tronco);
  }

  // Ondas: um tubo reto com pontas redondas; a senoide e o empurrão do ponteiro vêm do shader.
  const raio = (ONDAS.espessura / 2) * U;
  const xa = X(ONDAS.x0) + raio, xb = X(ONDAS.x1) - raio;
  const tubo = new TubeGeometry(new LineCurve3(new Vector3(xa, 0, 0), new Vector3(xb, 0, 0)), 240, raio, 20, false);
  const ponta1 = new SphereGeometry(raio, 20, 12).translate(xa, 0, 0);
  const ponta2 = new SphereGeometry(raio, 20, 12).translate(xb, 0, 0);
  const geoOnda = mergeGeometries([tubo, ponta1, ponta2]);
  const k = (Math.PI * 2) / (ONDAS.comprimento * U);

  const ondas = CORES.ondas.map((cor, i) => {
    const u = {
      uTempo: { value: 0 }, uAmp: { value: ONDAS.amplitude * U }, uK: { value: k }, uX0: { value: X(ONDAS.crista) },
      uPonteiro: { value: 99 }, uForca: { value: 0 },
    };
    const mat = new MeshStandardMaterial({ color: cor, roughness: 0.62, metalness: 0 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uTempo; uniform float uAmp; uniform float uK; uniform float uX0;
          uniform float uPonteiro; uniform float uForca;
          float ondaY(float x) {
            float d = x - uPonteiro;
            float g = exp(-d * d / 0.98) * uForca;
            return uAmp * (1.0 + 1.25 * g) * cos(uK * (x - uX0) - uTempo);
          }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          {
            float inc = (ondaY(position.x + 0.01) - ondaY(position.x - 0.01)) / 0.02;
            float a = atan(inc); float ca = cos(a); float sa = sin(a);
            objectNormal = vec3(objectNormal.x * ca - objectNormal.y * sa, objectNormal.x * sa + objectNormal.y * ca, objectNormal.z);
          }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.y += ondaY(position.x);`);
    };
    const malha = new Mesh(geoOnda, mat);
    malha.position.y = Y(ONDAS.medias[i]);
    simbolo.add(malha);
    return { u, y: malha.position.y, forca: 0, alvo: 0 };
  });

  // Ponteiro e dedo
  const raycaster = new Raycaster();
  const plano = new Plane(new Vector3(0, 0, 1), 0);
  const ndc = new Vector2();
  const ponto = new Vector3();
  const par = { x: 0, y: 0, ax: 0, ay: 0 };
  let ponteiroDentro = false;
  let soltarToque = 0;
  function aoPonteiro(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ponteiroDentro = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    if (!ponteiroDentro) return;
    ndc.set(x * 2 - 1, -(y * 2 - 1));
    par.ax = clamp((e.clientX - (r.left + cx0)) / r.width, -0.5, 0.5);
    par.ay = clamp((e.clientY - (r.top + cy0)) / r.height, -0.5, 0.5);
    if (e.pointerType !== 'mouse') soltarToque = performance.now() + 900;
    ligar();
  }
  window.addEventListener('pointermove', aoPonteiro, { passive: true });
  window.addEventListener('pointerdown', aoPonteiro, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ponteiroDentro = false; });

  // Medidas: a câmera encaixa o plano do símbolo (z = 0) sobre o pôster.
  let W = 1, H = 1, cx0 = 0, cy0 = 0, pxU = 1;
  function medir() {
    const r = cena.getBoundingClientRect();
    const b = caixa.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    cx0 = b.left - r.left + b.width / 2;
    cy0 = b.top - r.top + b.height / 2;
    pxU = b.height / (VIEWBOX[3] * U);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMax));
    renderer.setSize(W, H, false);
    pedirQuadro();
  }

  let p = 0;
  function posicionarCamera() {
    const e = suave(clamp((p - 0.04) / 0.84, 0, 1));
    const cx = lerp(cx0, W / 2, e);
    const cy = lerp(cy0, H / 2, e);
    const meiaW = Math.max(cx, W - cx);
    const meiaH = Math.max(cy, H - cy);
    camera.setViewOffset(meiaW * 2, meiaH * 2, meiaW - cx, meiaH - cy, W, H);
    const d0 = meiaH / (pxU * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    const ey = 1 - Math.pow(1 - e, 2.4); // alinha com o vão cedo
    const ez = e * e; // e acelera para dentro
    const alvoY = Y(VAO);
    const solto = 1 - e; // a paralaxe some quando a câmera entra
    camera.position.set(par.x * 0.9 * solto, lerp(0, alvoY, ey) - par.y * 0.5 * solto, lerp(d0, -2.4, ez));
    camera.lookAt(0, lerp(0, alvoY, ey), lerp(0, -14, ez));
  }

  // Desenho: só enquanto a cena está à vista, a aba aberta e o render ainda não cobriu o símbolo.
  const t0 = performance.now();
  let ultimo = t0, rodando = false, visivel = true, pronto = false, umQuadro = false;
  function quadro(agora) {
    if (!rodando && !umQuadro) return;
    umQuadro = false;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    const t = (agora - t0) / 1000;
    const w = (Math.PI * 2) / 6;

    // balanço: a copa inteira 1°, cada fileira um pouco mais, com atraso de cima para baixo
    arvores.rotation.z = MathUtils.degToRad(1) * Math.sin(w * t);
    fileiras.forEach((f, i) => { f.rotation.z = MathUtils.degToRad(0.9 - i * 0.3) * Math.sin(w * t - 0.5 - i * 0.35); });
    // giro lento que mostra a profundidade, mais a paralaxe do ponteiro
    if (soltarToque && agora > soltarToque) { ponteiroDentro = false; soltarToque = 0; }
    const alvoPx = ponteiroDentro ? par.ax : 0, alvoPy = ponteiroDentro ? par.ay : 0;
    par.x += (alvoPx - par.x) * Math.min(1, dt * 3);
    par.y += (alvoPy - par.y) * Math.min(1, dt * 3);
    simbolo.rotation.y = 0.085 * Math.sin(((Math.PI * 2) / 11) * t);

    posicionarCamera();

    // ondas: correm sem parar; o ponteiro sobe a amplitude perto dele
    let localX = 99, localY = 99;
    if (ponteiroDentro) {
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(plano, ponto)) {
        simbolo.worldToLocal(ponto);
        localX = ponto.x;
        localY = ponto.y;
      }
    }
    for (const o of ondas) {
      o.u.uTempo.value = t * 0.9;
      const dy = localY - o.y;
      o.alvo = ponteiroDentro ? Math.exp(-(dy * dy) / (2 * 0.8 * 0.8)) : 0;
      o.forca += (o.alvo - o.forca) * Math.min(1, dt * (o.alvo > o.forca ? 6 : 3));
      o.u.uForca.value = o.forca;
      if (ponteiroDentro) o.u.uPonteiro.value = localX;
    }

    renderer.render(scene, camera);
    if (!pronto) {
      pronto = true;
      document.documentElement.classList.add('tem-3d');
    }
    if (rodando) requestAnimationFrame(quadro);
  }
  function ligar() {
    if (rodando || !visivel || document.hidden || p >= 0.985) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }
  function desligar() { rodando = false; }
  function pedirQuadro() {
    if (rodando) return;
    umQuadro = true;
    requestAnimationFrame(quadro);
  }

  new ResizeObserver(medir).observe(cena);
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; visivel ? ligar() : desligar(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? desligar() : ligar()));
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    desligar();
    document.documentElement.classList.remove('tem-3d');
  });

  medir();
  renderer.compile(scene, camera);
  ligar();

  return {
    progresso(v) {
      p = v;
      if (p >= 0.985) { desligar(); pedirQuadro(); } else ligar();
    },
  };
}
