// Servidor de teste que imita a Hostinger lendo o dist/.htaccess: aplica os cabeçalhos "Header always set",
// serve a 404 própria com status 404 e bloqueia arquivos internos (403), como as regras do .htaccess.
// Não faz o redirecionamento para HTTPS (aqui é http local) e deixa de fora o upgrade-insecure-requests,
// que num endereço http local trocaria tudo para https. Uso: node ferramentas/servidor-apache.mjs [porta]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const porta = Number(process.argv[2] || 8142);
const ht = readFileSync(resolve(raiz, '.htaccess'), 'utf8');
const cabecalhos = [...ht.matchAll(/^\s*Header always set (\S+) "(.*)"\s*$/gm)].map(([, n, v]) => [n, v.replace(/;\s*upgrade-insecure-requests/, '')]);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm' };

createServer((req, res) => {
  for (const [n, v] of cabecalhos) res.setHeader(n, v);
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (/(^|\/)\.(?!well-known\/)/.test(caminho) || /\.(env|log|md|map|sh|mjs|bak)$/i.test(caminho)) { res.statusCode = 403; return res.end('403'); }
  let arquivo = resolve(raiz, '.' + caminho);
  if (!arquivo.startsWith(raiz + sep) && arquivo !== raiz) { res.statusCode = 403; return res.end('403'); }
  if (existsSync(arquivo) && statSync(arquivo).isDirectory()) {
    if (!caminho.endsWith('/')) { res.writeHead(301, { Location: caminho + '/' }); return res.end(); }
    arquivo = resolve(arquivo, 'index.html');
  }
  if (!existsSync(arquivo)) { res.statusCode = 404; arquivo = resolve(raiz, '404.html'); }
  res.setHeader('Content-Type', tipos[extname(arquivo)] || 'application/octet-stream');
  // Vídeo em partes (Range), como o Apache: o Safari do iPhone só toca vídeo assim.
  const corpo = readFileSync(arquivo);
  res.setHeader('Accept-Ranges', 'bytes');
  const faixa = res.statusCode === 200 && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (faixa) {
    const total = corpo.length;
    let ini = faixa[1] === '' ? total - Number(faixa[2]) : Number(faixa[1]);
    let fim = faixa[1] !== '' && faixa[2] !== '' ? Number(faixa[2]) : total - 1;
    ini = Math.max(0, ini);
    fim = Math.min(fim, total - 1);
    if (ini > fim) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); return res.end(); }
    res.writeHead(206, { 'Content-Range': `bytes ${ini}-${fim}/${total}`, 'Content-Length': fim - ini + 1 });
    return res.end(corpo.subarray(ini, fim + 1));
  }
  res.end(corpo);
}).listen(porta, '127.0.0.1', () => console.log(`dist com os cabeçalhos do .htaccess em http://localhost:${porta}`));
