// Aviso de cookies e medição. O GA4 e o Pixel da Meta só carregam depois do "Aceitar". "Recusar" tem o
// mesmo peso e o mesmo tamanho. A escolha vale por 12 meses e muda em "Preferências de cookies" (rodapé e
// página de privacidade). Sem IDs em dados/medicao.js, nada disso liga. No dev, ?cookies mostra o aviso.
import { GA4_ID, PIXEL_ID } from '../dados/medicao.js';

const CHAVE = 'mp-cookies';
const VALIDADE = 365 * 24 * 60 * 60 * 1000;
let carregado = false;

function ler() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (!s || Date.now() - s.data > VALIDADE) return null;
    return s.escolha;
  } catch (e) {
    return null;
  }
}
function gravar(escolha) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ escolha, data: Date.now() })); } catch (e) { /* sem armazenamento */ }
}

function script(src) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
}

function carregar() {
  if (carregado) return;
  carregado = true;
  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`);
  }
  if (PIXEL_ID && !window.fbq) {
    // O carregador oficial do Pixel, escrito sem script inline (a CSP não permite).
    const fbq = function fbq(...args) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;
    script('https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }
}

// Apaga os cookies que o GA4 e o Pixel deixaram (quando a pessoa muda de ideia e recusa).
function apagarCookies() {
  const dominio = location.hostname.replace(/^www\./, '');
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gat|_fbp|_fbc)/.test(n)).forEach((n) => {
    for (const d of ['', `; domain=${dominio}`, `; domain=.${dominio}`]) {
      document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    }
  });
}

function criarAviso() {
  const aviso = document.createElement('section');
  aviso.className = 'cookies';
  aviso.setAttribute('aria-label', 'Aviso de cookies');
  aviso.hidden = true;
  const texto = document.createElement('p');
  texto.className = 'cookies-texto';
  texto.textContent = 'Usamos cookies para medir as visitas e melhorar os anúncios. Você escolhe.';
  const acoes = document.createElement('div');
  acoes.className = 'cookies-acoes';
  const aceitar = document.createElement('button');
  aceitar.type = 'button';
  aceitar.className = 'cookies-botao cookies-botao--aceitar';
  aceitar.textContent = 'Aceitar';
  const recusar = document.createElement('button');
  recusar.type = 'button';
  recusar.className = 'cookies-botao';
  recusar.textContent = 'Recusar';
  const politica = document.createElement('a');
  politica.className = 'cookies-link';
  politica.href = `${import.meta.env.BASE_URL}privacidade/`;
  politica.textContent = 'Política de privacidade';
  acoes.append(aceitar, recusar);
  aviso.append(texto, acoes, politica);
  document.body.append(aviso);
  return { aviso, aceitar, recusar };
}

export function iniciarCookies() {
  const teste = import.meta.env.DEV && new URLSearchParams(location.search).has('cookies');
  if (!GA4_ID && !PIXEL_ID && !teste) return; // os links de preferências seguem escondidos

  const { aviso, aceitar, recusar } = criarAviso();
  let focoAnterior = null;
  const mostrar = (focar) => {
    focoAnterior = document.activeElement;
    aviso.hidden = false;
    void aviso.offsetWidth; // aplica o estado inicial antes da transição
    aviso.classList.add('is-visivel');
    if (focar) aceitar.focus({ preventScroll: true });
  };
  const esconder = () => {
    aviso.classList.remove('is-visivel');
    aviso.hidden = true;
    if (focoAnterior && aviso.contains(document.activeElement)) focoAnterior.focus?.({ preventScroll: true });
  };

  aceitar.addEventListener('click', () => {
    gravar('aceito');
    esconder();
    carregar();
  });
  recusar.addEventListener('click', () => {
    const antes = ler();
    gravar('recusado');
    esconder();
    if (antes === 'aceito' || carregado) {
      apagarCookies();
      location.reload(); // os scripts já carregados só saem recarregando
    }
  });
  aviso.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ler()) esconder(); });

  document.querySelectorAll('[data-cookies-abrir]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => mostrar(true));
  });

  const escolha = ler();
  if (escolha === 'aceito') carregar();
  else if (!escolha) mostrar(false);

  // Conversão: o pedido de visita pelo WhatsApp (formulário ou link direto).
  document.addEventListener('agendar_visita', (e) => {
    if (!carregado) return;
    const origem = e.detail?.origem || 'formulario';
    window.gtag?.('event', 'generate_lead', { method: 'whatsapp', origem });
    window.fbq?.('track', 'Lead', { origem });
  });
}
