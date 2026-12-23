// G213 2/6 · 🪶 defer en todas las páginas y ayuda.js partida (ayuda-mas.js a pedido). FALLA con lo viejo. Sin base; usa navegador.
//   1) las páginas de las 6 apps: todos los <script src> con defer, CFX_ANTES antes que nada, errores/cola/seguro en su orden, y nada de la página corre antes que
//      los archivos que usa. En el navegador: con un archivo que demora 3 s, el ingreso de cada app ya se ve (antes: pantalla en blanco hasta que llegaba);
//   2) ayuda-mas.js no se baja al abrir, sí al tocar (términos), con lo mismo de siempre; sin red avisa y el toque siguiente funciona; ayuda.js pesa 20 % menos;
//   3) el capturador (G214) igual ve un archivo que falló ANTES de que él corriera, y CFX_LISTO espera al último archivo.
// Uso: node g213p2.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { servir } = require('./h');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = '/home/user/';
const APPS = { centromando: ['shared', '/'], despegapyme: ['shared', '/'], reservaki: ['shared', '/'], bicitaller: ['shared', '/'], billetera: ['js', '/'], estacionamiento: ['js', '/'] };
const SIN = /(^docs\/|guia|legal|actualizar\.html|^contador\/|^apps\/admin\/)/;  // = SALTAR de sincronizar.py (G217: billetera/admin/index.html también es solo un desvío; se salta abajo)
(async () => {
  // ---------- 1 ----------
  const malas = []; let n = 0;
  for (const [r, [js]] of Object.entries(APPS)) for (const pg of execFileSync('git', ['-C', H + r, 'ls-files', '*.html'], { encoding: 'utf8' }).trim().split('\n').filter((x) => !SIN.test(x) && !(r === 'billetera' && x === 'admin/index.html'))) {
    const s = fs.readFileSync(H + r + '/' + pg, 'utf8'), S = [...s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)], mal = (m) => malas.push(r + '/' + pg + ': ' + m); n++;
    const src = S.filter((x) => /src=/.test(x[1])), ord = src.map((x) => /src="([^"]+)"/.exec(x[1])[1].split('/').pop());
    if (src.some((x) => !/\bdefer\b/.test(x[1]))) mal('archivo sin defer');
    if (!S.length || !/CFX_ANTES=\[\]/.test(S[0][2])) mal('CFX_ANTES no va primero');
    if (ord.slice(0, 2).join() !== 'errores.js,cola.js' || !(ord.indexOf('seguro.js') < ord.findIndex((x) => !['errores.js', 'cola.js', 'equipos.js', 'carga.js', 'humano.js', 'seguro.js'].includes(x)))) mal('orden ' + ord.slice(0, 6).join());
    if (ord.includes('ayuda-mas.js')) mal('enlaza ayuda-mas.js');
    S.forEach((x, i) => { if (!x[1] && i && !/^\s*window\.CFX_BARRA = /.test(x[2]) && !/^\s*(\/\/.*\s*)?window\.CFX_PIDE = /.test(x[2]) && !/localStorage\.getItem\('est:tema'\)/.test(x[2])) mal('script de la página corre antes que sus archivos'); });
    if (!fs.readFileSync(H + r + '/sw.js', 'utf8').includes("'" + js + "/ayuda-mas.js'")) mal('sw.js sin ayuda-mas.js');
  }
  const b = await chromium.launch(), nada = [], srv = {}, raro = [];
  for (const r of Object.keys(APPS)) { const s = await servir(H + r); srv[r] = [s, 'http://localhost:' + s.address().port]; }
  const pagina = async () => { const c = await b.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' }); const p = await c.newPage(); p.on('pageerror', (e) => raro.push(e.message)); await p.route((u) => u.hostname !== 'localhost', (x) => x.abort()); return p; };
  await Promise.all(Object.entries(APPS).map(async ([r, [js, u]]) => {
    const p = await pagina();
    await p.route('**/' + js + '/humano.js*', async (x) => { await new Promise((k) => setTimeout(k, 3000)); await x.continue().catch(() => {}); });
    await p.goto(srv[r][1] + u, { waitUntil: 'commit' }); await p.waitForTimeout(2200);
    const v = await p.evaluate(() => (document.body ? document.body.innerText.trim().length : 0) > 5 && performance.getEntriesByName('first-contentful-paint').length > 0).catch(() => false);
    if (!v) nada.push(r);
    await p.context().close();
  }));
  ok(!malas.length && !nada.length && n >= 30, '🪶 ' + n + ' páginas con defer y en orden · con un archivo lento la página ya se ve' + (malas.length ? ' · ' + malas.length + ' mal: ' + malas.slice(0, 3).join(' | ') : '') + (nada.length ? ' · en blanco: ' + nada.join(', ') : ''));

  // ---------- 2 ----------
  const nuc = require('./nucleo'), kb = (s) => zlib.gzipSync(s).length / 1024;
  let q = {}, antes = 999, ahora = 999;
  try {
    ahora = kb(nuc.copia('ayuda.js')); antes = ahora + kb(nuc.copia('ayuda-mas.js'));
    const p = await pagina(), pedidos = []; let cortar = true;
    p.on('request', (x) => { if (/ayuda-mas\.js/.test(x.url())) pedidos.push(x.url()); });
    await p.route('**/ayuda-mas.js*', (x) => (cortar ? x.abort() : x.continue()));
    await p.goto(srv.despegapyme[1] + '/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    q.alAbrir = pedidos.length;
    await p.evaluate(() => window.CFX_LEGAL.terminos('orbita')); q.aviso = await p.evaluate(() => (document.querySelector('.cfx-toast') || {}).textContent || '');
    cortar = false;
    q.t = await p.evaluate(async () => { await window.CFX_LEGAL.terminos('orbita'); return document.querySelector('dialog.cfx-ayuda[open]').innerText; });
    q.r = await p.evaluate(async () => { const x = window.CFX_RUEDA.abrir({ color: '#2563eb', deg: '' }); await new Promise((k) => setTimeout(k, 200)); document.querySelector('dialog.cfx-rd .cfx-rd-si').click(); return (await x).color; });
    q.veces = pedidos.length;
    await p.context().close();
  } catch (e) { q.err = e.message.split('\n')[0]; }
  ok(q.alAbrir === 0 && /conexión/.test(q.aviso) && /Retracto|retracto/.test(q.t) && q.r === '#2563eb' && q.veces === 2 && ahora < antes * 0.8,
    '🛟 ayuda-mas.js solo al tocar · sin red avisa y al 2.º toque abre · al abrir la app: ' + Math.round(antes) + '→' + Math.round(ahora) + ' KB' + (ahora < antes * 0.8 ? '' : ' (menos de 20 %)') + (q.err ? ' · ' + q.err : ''));

  // ---------- 3 ----------
  const sync = fs.readFileSync(path.join(__dirname, '../nucleo/sincronizar.py'), 'utf8'), ant = (/^ANTENA = '(.*)'$/m.exec(sync) || [])[1] || '';
  const e = fs.readFileSync(path.join(__dirname, '../nucleo/errores.js'));
  const s3 = http.createServer((rq, rs) => {
    if (rq.url === '/shared/errores.js') return setTimeout(() => { rs.writeHead(200, { 'Content-Type': 'application/javascript' }); rs.end(e); }, 700);
    if (rq.url === '/ultimo.js') return setTimeout(() => { rs.writeHead(200, { 'Content-Type': 'application/javascript' }); rs.end('window.ORDEN.push("ultimo")'); }, 1000);
    if (/\.js/.test(rq.url)) { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    rs.end('<!doctype html><html><head><title>x</title>' + ant + '<script defer src="/shared/errores.js"></script><script defer src="/perdido.js"></script></head><body><p>Hola a todos</p>' +
      '<script type="module">window.ORDEN = ["pagina"]; window.CFX_LISTO(() => window.ORDEN.push("listo"));</script><script defer src="/ultimo.js"></script></body></html>');
  });
  await new Promise((k) => s3.listen(0, k));
  const p = await pagina(); await p.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; });
  await p.goto('http://localhost:' + s3.address().port + '/', { waitUntil: 'load' }); await p.waitForTimeout(300);
  const z = await p.evaluate(() => ({ o: (window.ORDEN || []).join(), l: window.CFX_ERRORES.pendientes().map((x) => x.t + ' ' + x.m), a: (window.CFX_ANTES || [1]).length }));
  ok(z.o === 'pagina,ultimo,listo' && z.l.filter((x) => /recurso No cargó \/perdido\.js/.test(x)).length === 1 && z.a === 0, '👂 lo que falló antes del capturador queda anotado 1 vez (' + (z.l.join(' | ') || 'nada') + ') · orden: ' + z.o);
  await b.close(); s3.close(); Object.values(srv).forEach(([s]) => s.close());
  if (raro.length) ok(false, 'errores de página: ' + [...new Set(raro)].slice(0, 3).join(' | '));
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
