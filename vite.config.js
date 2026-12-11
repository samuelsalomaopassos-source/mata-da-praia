import { defineConfig } from 'vite';
import { svgSimbolo } from './ferramentas/simbolo-svg.mjs';

// O símbolo entra no HTML já desenhado (pôster do início e abertura), gerado da mesma geometria do 3D.
const simbolo = {
  name: 'mata-simbolo',
  transformIndexHtml: (html) => html.replace(/<!-- simbolo:(\w+) -->/g, (_, variante) => svgSimbolo(variante)),
};

export default defineConfig({
  plugins: [simbolo],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    // O 3D (three.js) vem num pedaço à parte, só quando o aparelho aguenta; o aviso de 500 kB não vale aqui.
    chunkSizeWarningLimit: 650,
  },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
