// G241 🏷️ El nombre de cada app va limpio (sin eslogan): título con la página ya cargada, título al compartir y nombre al instalar.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APPS = { billetera: 'Billetera', despegapyme: 'Despega Pyme', reservaki: 'Reservaki', estacionamiento: 'Estaciona', bicitaller: 'BiciTaller', centromando: 'Centro de Mando' };
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
(async () => {
  const b = await chromium.launch();
  let mal = 0;
  for (const [repo, nombre] of Object.entries(APPS)) {
    const raiz = path.join(__dirname, '..', '..', repo);
    const s = http.createServer((q, r) => {
      let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
    });
    await new Promise((x) => s.listen(0, x));
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
    const p = await c.newPage(), errs = [], u = 'http://localhost:' + s.address().port + '/';
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route((x) => x.hostname !== 'localhost', (r) => r.abort());
    const titulos = [];
    for (const d of ['', '#ingresar'].concat(repo === 'billetera' ? ['app/'] : [])) {
      await p.goto('about:blank'); await p.goto(u + d, { waitUntil: 'domcontentloaded' }); titulos.push(await p.title()); await p.waitForTimeout(1500); titulos.push(await p.title());
    }
    const m = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.webmanifest'), 'utf8')).name;
    const og = (fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').match(/og:title" content="([^"]*)"/) || [, nombre])[1];
    const ok = titulos.every((t) => t === nombre) && m === nombre && og === nombre && !errs.length;
    if (!ok) mal++;
    console.log((ok ? '✓ ' : '✗ ') + repo, JSON.stringify({ titulos: [...new Set(titulos)], instalar: m, compartir: og, errs }));
    await c.close(); s.close();
  }
  await b.close(); process.exit(mal ? 1 : 0);
})();
