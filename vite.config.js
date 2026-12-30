import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

// Endereço do site, sem barra no fim: link canônico, imagem de compartilhamento, sitemap e robots.
// Domínio escolhido pelo Samuel em 30/12/2026 (o matadapraia.com.br não é do grupo). A prévia do Pages usa o endereço
// dela, passado pelo workflow. Vazio, o build deixa essas linhas de fora e avisa.
const SITE_URL = 'https://matadapraiaguaratiba.com.br';

// Ligado ao endereço do site e à segurança. No build:
// - troca %SITE% pelo endereço; sem endereço, tira as linhas que dependem dele e avisa;
// - põe a CSP por meta em cada página, com o hash dos scripts embutidos;
// - gera o .htaccess da Hostinger (HTTPS, cabeçalhos de segurança, 404, cache), o robots.txt, o sitemap.xml e o llms.txt.
const PAGINAS = { main: 'index.html', privacidade: 'privacidade/index.html', erro: '404.html' };

const MEDICAO = {
  script: 'https://www.googletagmanager.com https://connect.facebook.net',
  img: 'https://*.google-analytics.com https://*.googletagmanager.com https://www.facebook.com',
  connect: 'https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.facebook.com https://connect.facebook.net',
};
const csp = (hashes, extra = '') => [
  "default-src 'self'",
  `script-src 'self' ${hashes.join(' ')} ${MEDICAO.script}`.replace(/\s+/g, ' '),
  "style-src 'self'",
  `img-src 'self' data: ${MEDICAO.img}`,
  "font-src 'self'",
  "media-src 'self'",
  `connect-src 'self' ${MEDICAO.connect}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  extra,
].filter(Boolean).join('; ');

function site() {
  let url = '';
  const hashes = new Set();
  return {
    name: 'mata-da-praia-site',
    apply: 'build',
    configResolved(cfg) {
      url = (process.env.SITE_URL ?? SITE_URL).replace(/\/+$/, '');
      if (!url) cfg.logger.warn('\n[A CONFIRMAR] SITE_URL vazio no vite.config.js: o build sai sem link canônico, og:url, og:image, sitemap e robots com endereço.\n');
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        html = url ? html.replaceAll('%SITE%', url) : html.split('\n').filter((l) => !l.includes('%SITE%')).join('\n');
        if (!url) html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, '');
        const meus = [];
        html.replace(/<script>([\s\S]*?)<\/script>/g, (_, codigo) => {
          const h = `'sha256-${createHash('sha256').update(codigo).digest('base64')}'`;
          meus.push(h);
          hashes.add(h);
        });
        const meta = `<meta http-equiv="Content-Security-Policy" content="${csp(meus)}">`;
        return html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  ${meta}`);
      },
    },
    // Depois do HTML pronto (o hash dos scripts embutidos só existe então).
    generateBundle: { order: 'post', handler() {
      if (!hashes.size) this.error('nenhum hash de script embutido: a CSP do .htaccess bloquearia a abertura');
      const cabecalho = csp([...hashes], "frame-ancestors 'self'; upgrade-insecure-requests");
      this.emitFile({ type: 'asset', fileName: '.htaccess', source: htaccess(cabecalho) });
      this.emitFile({
        type: 'asset', fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n${url ? `\nSitemap: ${url}/sitemap.xml\n` : ''}`,
      });
      if (url) {
        const hoje = new Date().toLocaleDateString('sv'); // AAAA-MM-DD no fuso local
        this.emitFile({
          type: 'asset', fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
            + ['/', '/privacidade/'].map((p) => `  <url><loc>${url}${p}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')
            + '\n</urlset>\n',
        });
      }
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llms(url) });
    } },
  };
}

function htaccess(cabecalhoCsp) {
  return `# Gerado pelo build (vite.config.js). Não editar na Hostinger: o próximo deploy sobrescreve.
Options -Indexes
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  # Sempre HTTPS e sem www
  RewriteCond %{HTTPS} off [OR]
  RewriteCond %{HTTP_HOST} ^www\\. [NC]
  RewriteCond %{HTTP_HOST} ^(?:www\\.)?(.+)$ [NC]
  RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
  # Arquivos internos nunca são servidos
  RewriteRule (^|/)\\.(?!well-known/) - [F]
  RewriteRule \\.(env|log|md|map|sh|mjs|bak)$ - [F,NC]
</IfModule>

<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Header always set Content-Security-Policy "${cabecalhoCsp}"
  Header always unset X-Powered-By
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\\.(js|css|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\\.(webp|png|jpg|svg|webmanifest|ico|mp4|webm)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/javascript application/json application/manifest+json image/svg+xml
</IfModule>
AddType application/manifest+json .webmanifest
AddType video/mp4 .mp4
`;
}

function llms(url) {
  const u = (p) => (url ? `${url}${p}` : p);
  return `# Mata da Praia

> Condomínio de lotes de 600 m² do Grupo Guaratiba em Guaratiba, Prado (BA), entre 300 mil m² de mata nativa e a Praia de Guaratiba, a 900 m. As visitas são agendadas pelo WhatsApp (73) 99820-9084.

- [Site](${u('/')}): um passeio de drone pelo condomínio (a portaria, a avenida dos ipês, os lotes, os lagos e a mata nativa, com uma ficha e imagens de cada área), o caminho até a praia, o mapa do condomínio com a origem do nome de cada rua, como chegar e o agendamento da visita.
- [Política de privacidade](${u('/privacidade/')})

Os renders e o mapa do site são ilustrativos; os trechos de drone do passeio são filmagem real. O site não mostra preços.
`;
}

// A pasta do site no endereço: '/' na Hostinger; no GitHub Pages, BASE=/mata-da-praia/ (o workflow passa).
export default defineConfig({
  base: process.env.BASE || '/',
  plugins: [site()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    rollupOptions: { input: Object.fromEntries(Object.entries(PAGINAS).map(([k, v]) => [k, resolve(import.meta.dirname, v)])) },
  },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
