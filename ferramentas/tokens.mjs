// Gera src/estilos/tokens.css a partir do tokens.json do design system Mata da Praia.
// Uso: npm run tokens  (rodar de novo sempre que o tokens.json mudar; não editar o CSS à mão)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(aqui, '../../docs/design-system/tokens.json');
const destino = resolve(aqui, '../src/estilos/tokens.css');
const t = JSON.parse(readFileSync(origem, 'utf8'));

const valor = (v) => String(v).replace(/\{([a-z0-9-]+)\}/g, 'var(--$1)');
const linha = (nome, v, uso) => `  --${nome}: ${valor(v)};${uso ? ` /* ${uso} */` : ''}`;
const out = [];

out.push('/* Mata da Praia: gerado por ferramentas/tokens.mjs a partir de docs/design-system/tokens.json. Não editar à mão. */');
out.push(':root {');
for (const c of t.color.tokens) out.push(linha(c.name, c.value, c.usage));
for (const grupo of ['spacing', 'radius', 'duracao', 'curva']) {
  for (const k of t[grupo].tokens) out.push(linha(k.name, k.value, k.usage));
}
for (const [nome, v] of Object.entries(t.type.families)) out.push(`  --font-${nome}: ${v};`);
for (const g of t.type.groups) {
  for (const s of g.styles) {
    out.push(`  --text-${s.name}: ${s.fontWeight} ${s.fontSize}/${s.lineHeight} var(--font-${g.family}); /* ${s.usage} */`);
    out.push(`  --tracking-${s.name}: ${s.letterSpacing || '0'};`);
  }
}
out.push('}');
out.push('');
for (const f of t.type.fonts) {
  const arquivo = f.file.replace(/^fonts\//, '/fonts/');
  out.push(`@font-face {\n  font-family: "${f.family}";\n  src: url("${arquivo}") format("woff2");\n  font-weight: ${f.weight};\n  font-style: ${f.style};\n  font-display: swap;\n}`);
}
writeFileSync(destino, out.join('\n') + '\n');
console.log('tokens.css gerado:', destino);
