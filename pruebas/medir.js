// 🪶 G213 6/6 · Medir antes/después en las 6 apps (320 px, 5 Mbps, 150 ms, procesador ×4 más lento, archivos comprimidos, teléfono sin nada guardado).
// Uso: node medir.js <carpeta con los repos de antes> [carpeta de después] [app,app]      (REP=5 = repeticiones)
//   Antes = git -C <repo> archive <commit> | tar x -C <carpeta>/<repo>, en los 6. No prueba nada: solo informa la mediana.
//   Portada = sin cuenta · Con sesión = volver a abrir la app ya entrado. ver = primer contenido · lleno = aparece lo más grande de la pantalla (los datos) · listo = 700 ms sin pedidos · js = KB comprimidos.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const { crear } = require('./sim'), { APPS, entrar } = require('./apps6');
const [ANTES, DESPUES = '/home/user', solo] = process.argv.slice(2), REP = +process.env.REP || 5;
if (!ANTES) { console.log('Falta la carpeta de antes'); process.exit(1); }
const REPO = { cm: 'centromando', despega: 'despegapyme', barberia: 'reservaki', billetera: 'billetera', bicitaller: 'bicitaller', estaciona: 'estacionamiento' };
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const gz = new Map();
// Un servidor por app que cambia de carpeta: mismo origen, así la sesión sirve en las dos.
const servir = (est) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const raiz = est.raiz; let f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(raiz)) { r.writeHead(403); return r.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    const ext = path.extname(f), comprime = /\.(html|js|css|svg|json|webmanifest)$/.test(ext);
    if (!gz.has(f)) gz.set(f, comprime ? zlib.gzipSync(fs.readFileSync(f)) : fs.readFileSync(f));
    r.writeHead(200, Object.assign({ 'Content-Type': TIPO[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600', 'Content-Length': gz.get(f).length }, comprime ? { 'Content-Encoding': 'gzip' } : {}));
    r.end(gz.get(f));
  });
  s.listen(0, () => ok(s));
});
const mediana = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  const filas = {};
  for (const app of (solo ? solo.split(',') : Object.keys(REPO))) {
    const db = 'medir_' + app; execSync(__dirname + '/base.sh ' + DESPUES + '/' + REPO[app] + ' ' + db, { stdio: 'ignore' });
    const est = { raiz: DESPUES + '/' + REPO[app] }, s = await servir(est), base = 'http://localhost:' + s.address().port;
    const sim = crear({ db }), nav = await chromium.launch();
    const ctxNuevo = async (extra) => {
      const c = await nav.newContext(Object.assign({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block', locale: 'es-CL', timezoneId: 'America/Santiago' }, extra));
      await c.route((u) => u.hostname !== 'localhost' && !/supabase\.co$/.test(u.hostname), (r) => r.fulfill({ status: 200, body: '' }));
      await sim.conectar(c); await c.addInitScript(() => { window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; }); return c;
    };
    const una = async (raiz, url, sesion) => {
      est.raiz = raiz; const c = await ctxNuevo(sesion ? { storageState: sesion } : {}), p = await c.newPage();
      await p.addInitScript(() => { window.__lcp = 0; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__lcp = Math.round(e.startTime); })).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {} });
      const cdp = await c.newCDPSession(p); await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 5e6 / 8, uploadThroughput: 2e6 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      let n = 0, ult = 0, vivos = 0, js = 0, archivos = 0; const t0 = Date.now();
      p.on('request', () => { vivos++; n++; ult = Date.now(); });
      const fin = () => { vivos--; ult = Date.now(); }; p.on('requestfinished', fin); p.on('requestfailed', fin);
      p.on('response', (r) => { if (r.url().startsWith(base) && /\.js(\?|$)/.test(r.url())) { archivos++; js += +r.headers()['content-length'] || 0; } });
      await p.goto(base + url, { waitUntil: 'commit' });
      while (Date.now() - t0 < 15000 && !(n && vivos <= 0 && Date.now() - ult > 700)) await p.waitForTimeout(50);
      const ver = await p.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? Math.round(e.startTime) : 0; }).catch(() => 0);
      const lleno = await p.evaluate(() => window.__lcp).catch(() => 0);
      await c.close(); return { ver, lleno, listo: ult - t0, js: Math.round(js / 1024), archivos };
    };
    try {
      const [url, correo, sel, tab] = await APPS[app][2]({ sim, base });
      const c = await ctxNuevo(), p = await c.newPage(); await entrar(p, base, url, correo, 'clave123', sel, tab);
      const dentro = p.url().replace(base, ''), sesion = await c.storageState(); await c.close();
      for (const [nombre, u, ses] of [['portada', '/', null], ['con sesión ' + dentro, dentro, sesion]].filter((x) => !process.env.SESION || x[2])) {
        const m = { antes: [], despues: [] };
        for (let i = 0; i < REP; i++) for (const k of (i % 2 ? ['despues', 'antes'] : ['antes', 'despues'])) m[k].push(await una((k === 'antes' ? ANTES : DESPUES) + '/' + REPO[app], u, ses));
        if (process.env.DETALLE) console.log(JSON.stringify(m));
      const v = (k, x) => mediana(m[k].map((z) => z[x]));
        filas[app + ' · ' + nombre] = Object.fromEntries(['ver', 'lleno', 'listo', 'js', 'archivos'].map((x) => [x, v('antes', x) + ' → ' + v('despues', x)]));
        console.log(app + ' · ' + nombre + ': ' + JSON.stringify(filas[app + ' · ' + nombre]));
      }
    } catch (e) { console.log('✗ ' + app + ': ' + e.message.split('\n')[0]); }
    await nav.close(); s.close(); await sim.cerrar();
  }
})();
