import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    cssCodeSplit: true,
  },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
