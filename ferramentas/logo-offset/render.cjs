// Gera public/img/marcas/offset-studio-claro.webp (o logo da OFFSET no rodapé), sem carregar as fontes dela no
// site: renderiza logo.html com o Brave (puppeteer-core da pasta do Shopping Guaratiba) e salva offset-logo.png aqui;
// depois: ffmpeg -i offset-logo.png -vf scale=418:-1:flags=lanczos -c:v libwebp -lossless 1 offset-studio-claro.webp
const puppeteer = require('C:/Users/samue/Work/clientes/shopping-guaratiba/.claude/ferramentas/lighthouse/node_modules/puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe', headless: 'new', args: ['--allow-file-access-from-files', '--disable-gpu'] });
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 100, deviceScaleFactor: 4 });
  await p.goto('file:///' + __dirname.replace(/\\/g, '/') + '/logo.html');
  await p.evaluate(() => document.fonts.ready);
  const el = await p.$('#m');
  const bb = await el.boundingBox();
  console.log(JSON.stringify(bb));
  await el.screenshot({ path: __dirname + '/offset-logo.png', omitBackground: true });
  await b.close();
})();
