// 🪶 G213 6/6 + 🚀 G227 1/6 · Medir la carga de las 6 apps (5 Mbps, 150 ms por pedido, archivos comprimidos, HTTP/2 y los mismos encabezados de caché que Cloudflare). No prueba nada: solo informa la mediana.
// Uso: node medir.js <carpeta de antes> [carpeta de después] [app,app]   → "antes → después"
//      node medir.js /home/user [-] [app,app]                          → mide solo esa carpeta
//   Antes = git -C <repo> archive <commit> | tar x -C <carpeta>/<repo>, en los 6.
//   REP=5 repeticiones · ANCHO=320 (o 1280: computador, procesador ×2 en vez de ×4) · VISTA=segunda (ya abrió antes: service worker y caché llenos) · PUBLICAS=1 (tienda, reserva y cobro con datos) · SESION=1 solo con sesión · PERFIL=1 con un perfil normal de Chrome (el de siempre es de incógnito y ahí Chrome IGNORA preconnect) · SW=1 primera visita CON service worker, como en la vida real (su precarga compite; listo y KB la incluyen) · DETALLE=1 pedidos a Supabase, archivos y saltos de una vuelta · MIRA='expresión' (columna mira) ms hasta que se cumple, p. ej. MIRA='window.maplibregl && L.maplibreGL' · USO=1 cuánto de cada .js NO se usa al abrir (los tiempos de esa corrida no valen)
//   ver = primer contenido · lleno = aparece lo más grande de la pantalla (los datos) · listo = 700 ms sin pedidos · js / total = KB por la red · archivos = pedidos al sitio
//   supa = pedidos a Supabase · fila = cuántos van uno detrás de otro (cada uno suma una espera) · salto = movimiento de pantalla (CLS × 1000; bueno < 100)
//   Ojo: desde G227 los tiempos no se comparan con la tabla de G213 (antes HTTP/1.1 y Supabase sin espera).
const http2 = require('http2'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { execSync } = require('child_process');
for (const k of ['HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy']) delete process.env[k];  // el navegador no sale a internet: todo lo responde el servidor de abajo
const { chromium } = require('playwright');
const { crear } = require('./sim'), { APPS, entrar } = require('./apps6');
const [ANTES, D, solo] = process.argv.slice(2), REP = +process.env.REP || 5, DESPUES = !D || D === '-' ? '/home/user' : D;
if (!ANTES) { console.log('Falta la carpeta de antes'); process.exit(1); }
const UNA = D === '-' || path.resolve(ANTES) === path.resolve(DESPUES), ANCHO = +process.env.ANCHO || 320, SEGUNDA = process.env.VISTA === 'segunda', LAT = 150, BYTES = 5e6 / 8;
const REPO = { cm: 'centromando', despega: 'despegapyme', barberia: 'reservaki', billetera: 'billetera', bicitaller: 'bicitaller', estaciona: 'estacionamiento' };
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
// Certificado de mentira, solo para tener HTTP/2 en localhost.
const cert = '/tmp/medir_cert.pem', llave = '/tmp/medir_llave.pem';
if (!fs.existsSync(cert)) execSync(`openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj /CN=localhost -keyout ${llave} -out ${cert}`, { stdio: 'ignore' });
const spki = execSync(`openssl x509 -in ${cert} -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64`).toString().trim(); // confiar en ese certificado: con un error de certificado Chrome no guarda nada en su caché
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const gz = new Map();
// Un servidor por app que cambia de carpeta: mismo origen, así la sesión sirve en las dos.
// También hace de Supabase (con la base local de sim.js) y de internet (responde vacío): Playwright no intercepta nada, porque al hacerlo apaga la caché de Chrome.
// Conectarse a cada sitio cuesta 2 vueltas (300 ms), como en la vida real. El permiso previo (CORS) de Supabase se guarda 1 día (supuesto: lo normal de PostgREST).
// est.lento: el servidor pone la demora (en la segunda visita Chrome no frena lo que pide el service worker).
const servir = (est) => new Promise((ok) => {
  const s = http2.createSecureServer({ key: fs.readFileSync(llave), cert: fs.readFileSync(cert), allowHTTP1: true, SNICallback: (n, cb) => setTimeout(cb, est.frio ? LAT * 2 : 0, null) }, async (q, r) => {
    const casa = (q.headers[':authority'] || q.headers.host || '').split(':')[0]; if (casa !== 'localhost') return fuera(est, casa, q, r);
    const raiz = est.raiz; let f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    let cod = 200, cuerpo = Buffer.alloc(0); const h = {};
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(raiz) || !fs.existsSync(f)) cod = 404;
    else {
      const ext = path.extname(f), comprime = /\.(html|js|css|svg|json|webmanifest)$/.test(ext);
      if (!gz.has(f)) { const b = fs.readFileSync(f); gz.set(f, [comprime ? zlib.gzipSync(b) : b, '"' + crypto.createHash('md5').update(b).digest('hex') + '"']); }
      const [b, etag] = gz.get(f), ruta = f.slice(raiz.length);
      Object.assign(h, { 'content-type': TIPO[ext] || 'application/octet-stream', etag, 'cache-control': ruta === '/version.json' ? 'no-store' : /^\/(shared|js)\/|^\/sw\.js$|\.html$/.test(ruta) ? 'no-cache' : 'public, max-age=0, must-revalidate' });
      if (q.headers['if-none-match'] === etag) cod = 304; else { cuerpo = b; h['content-length'] = b.length; if (comprime) h['content-encoding'] = 'gzip'; }
      est.pedidos.push([ruta, cod === 304 ? 0 : b.length]);
    }
    est.vivos++; est.ult = Date.now();
    if (est.lento) { est.libre = Math.max(Date.now() + LAT, est.libre) + cuerpo.length / BYTES * 1000; await dormir(est.libre - Date.now()); }
    try { r.writeHead(cod, h); r.end(cuerpo); } catch (e) { /* cerró la página */ }
    est.vivos--; est.ult = Date.now();
  });
  s.listen(0, () => ok(s));
});
const CORS = { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' };
async function fuera(est, casa, q, r) {
  const fin = async (cod, h, b) => { if (est.lento) await dormir(LAT); const l = {}; for (const k in h) l[k.toLowerCase()] = h[k]; try { r.writeHead(cod, l); r.end(b); } catch (e) { /* cerró la página */ } };
  if (q.method === 'OPTIONS') return fin(204, { ...CORS, 'access-control-allow-headers': q.headers['access-control-request-headers'] || '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,HEAD', 'access-control-max-age': '86400' });
  if (!/supabase\.co$/.test(casa)) return fin(200, CORS, '');
  const p = []; for await (const x of q) p.push(x); const cuerpo = Buffer.concat(p), h = Object.fromEntries(Object.entries(q.headers).filter(([k]) => k[0] !== ':'));
  const req = { url: () => 'https://' + casa + q.url, headers: () => h, method: () => q.method, postDataBuffer: () => (cuerpo.length ? cuerpo : null) };
  await est.sim.manejar({ request: () => req, fulfill: (x) => fin(x.status, x.headers || CORS, x.body || ''), abort: () => fin(500, CORS, '') }).catch(() => fin(500, CORS, ''));
}
// Páginas públicas con datos de ejemplo: [nombre, dirección].
const PUBLICAS = {
  despega: async ({ sim }) => { const su = sim.su, u = (await su("select id from public.profiles where email = 'tienda@x.cl'"))[0].id;
    await su("update public.profiles set slug = 'ana', telefono = '56912345678', plan = 'pro', pro_until = now() + interval '30 days' where id = $1", [u]);
    await su("insert into public.catalog_items (owner_id, client_key, nombre, precio, categoria, stock) select $1, 'p' || n, 'Producto de prueba número ' || n, 1990 * n, 'Categoría ' || (n % 4), 10 from generate_series(1, 24) n", [u]); return [['tienda', '/t/?s=ana']]; },
  barberia: async ({ sim }) => [['reserva', '/b/?b=' + (await sim.su('select codigo from public.barberias limit 1'))[0].codigo]],
  bicitaller: async ({ sim }) => [['reserva', '/t/?s=' + (await sim.su('select slug from public.talleres limit 1'))[0].slug]],
  billetera: async ({ sim }) => { const su = sim.su, neg = (await su('select id, dueno from public.negocios limit 1'))[0], c = await sim.pool.connect();
    await c.query("select set_config('request.jwt.claim.sub', $1, false)", [neg.dueno]); await c.query("select public.crear_cliente('Ana Soto', '', null, null, 'Paga los viernes', null, '1234', 35000, true, true)"); c.release();
    return [['cuenta del cliente', '/c/#' + (await su('select link_codigo from public.clientes limit 1'))[0].link_codigo]]; },
};
const mediana = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
// Letras que nunca corrieron (V8: el rango más chico manda) → KB comprimidos que sobran, en proporción.
const sobra = (l, P) => l.map((x) => { const n = (x.source || '').length, u = new Uint8Array(n).fill(1);
  x.functions.flatMap((f) => f.ranges).sort((a, b) => (b.endOffset - b.startOffset) - (a.endOffset - a.startOffset)).forEach((r) => u.fill(r.count ? 1 : 0, r.startOffset, r.endOffset));
  const ruta = new URL(x.url).pathname, kb = ((P.find((y) => y[0] === ruta) || [])[1] || 0) / 1024, no = 1 - u.reduce((a, b) => a + b, 0) / (n || 1); return [ruta, kb, no]; }).filter((x) => /\.js$/.test(x[0])).sort((a, b) => b[1] * b[2] - a[1] * a[2]);
const perfiles = []; process.on('exit', () => perfiles.forEach((x) => { try { fs.rmSync(x, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* Chrome aún lo cierra */ } }));
const enFila = (l) => { let fin = 0, n = 0; l.slice().sort((a, b) => a[1] - b[1]).forEach(([i, f]) => { if (i >= fin) { n++; fin = f; } }); return n; };
(async () => {
  console.log(`${ANCHO} px · ${SEGUNDA ? 'SEGUNDA visita' : 'primera visita'} · mediana de ${REP}`);
  for (const app of (solo ? solo.split(',') : Object.keys(REPO))) {
    const db = 'medir_' + app; execSync(__dirname + '/base.sh ' + (UNA ? ANTES : DESPUES) + '/' + REPO[app] + ' ' + db, { stdio: 'ignore' });
    const est = { raiz: (UNA ? ANTES : DESPUES) + '/' + REPO[app], pedidos: [], vivos: 0, ult: 0, libre: 0, lento: false }, s = await servir(est), base = 'https://localhost:' + s.address().port;
    const sim = est.sim = crear({ db }), opNav = { args: ['--host-resolver-rules=MAP * 127.0.0.1:' + s.address().port + ', EXCLUDE localhost', '--ignore-certificate-errors-spki-list=' + spki] }, nav = await chromium.launch(opNav);
    const ctxNuevo = async (extra) => {
      const op = Object.assign({ viewport: { width: ANCHO, height: ANCHO < 900 ? 640 : 800 }, serviceWorkers: SEGUNDA || process.env.SW ? 'allow' : 'block', locale: 'es-CL', timezoneId: 'America/Santiago' }, extra);
      let c;
      if (process.env.PERFIL) {
        const guardado = op.storageState, dir = fs.mkdtempSync('/tmp/medir_perfil_'); delete op.storageState;
        c = await chromium.launchPersistentContext(dir, { ...opNav, executablePath: '/opt/pw-browsers/chromium', ...op }); perfiles.push(dir);
        if (guardado) await c.addInitScript((o) => { o.forEach((x) => { if (x.origin === location.origin) x.localStorage.forEach((y) => { if (localStorage.getItem(y.name) === null) localStorage.setItem(y.name, y.value); }); }); }, guardado.origins);
      } else c = await nav.newContext(op);
      await c.addInitScript(() => { window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; }); return c;
    };
    const una = async (raiz, url, sesion) => {
      est.raiz = raiz; est.lento = est.frio = false; const c = await ctxNuevo(sesion ? { storageState: sesion } : {});
      if (SEGUNDA) { // 1.ª visita sin freno: hasta que el service worker manda y no baja nada más
        const q = await c.newPage(); await q.goto(base + url); await q.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 8000))]));
        await dormir(1500); while (Date.now() - est.ult < 1500) await dormir(200); await q.close(); await dormir(200);
      }
      const p = await c.newPage(); est.pedidos = []; est.vivos = 0; est.libre = 0; est.lento = SEGUNDA || !!process.env.SW; est.frio = true;
      await p.addInitScript(() => { window.__lcp = 0; window.__cls = 0; window.__saltos = []; const r = (q) => '[' + [q.x, q.y, q.width, q.height].map(Math.round) + ']', v = (t, f) => { try { new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type: t, buffered: true }); } catch (e) {} };
        v('largest-contentful-paint', (e) => { window.__lcp = Math.round(e.startTime); });
        v('layout-shift', (e) => { if (e.hadRecentInput) return; window.__cls += e.value; window.__saltos.push(Math.round(e.value * 1000) + '@' + Math.round(e.startTime) + ' ' + (e.sources || []).slice(0, 3).map((x) => x.node && (x.node.id ? '#' + x.node.id : (x.node.nodeName || '') + '.' + (x.node.className || '')) + r(x.previousRect) + '→' + r(x.currentRect)).join(', ')); }); });
      if (process.env.MIRA) await p.addInitScript('(() => { const t = setInterval(() => { let v; try { v = (' + process.env.MIRA + '); } catch (e) {} if (v) { clearInterval(t); window.__mira = Math.round(performance.now()); } }, 15); })()');
      const cdp = await c.newCDPSession(p); await cdp.send('Network.enable');
      if (!SEGUNDA && !process.env.SW) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: LAT, downloadThroughput: BYTES, uploadThroughput: 2e6 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: ANCHO < 900 ? 4 : 2 });
      let n = 0, ult = 0, vivos = 0; const t0 = Date.now(), supa = new Map();
      p.on('request', (r) => { vivos++; n++; ult = Date.now(); if (/supabase\.co\/(rest|auth|storage|functions)/.test(r.url())) supa.set(r, [Date.now() - t0, 1e9, r.method() + ' ' + r.url().replace(/^.*?\.co\//, '').slice(0, 140)]); });
      const fin = (r) => { vivos--; ult = Date.now(); if (supa.has(r)) supa.get(r)[1] = Date.now() - t0; }; p.on('requestfinished', fin); p.on('requestfailed', (r) => { if (process.env.DETALLE) console.log('   ✗ ' + r.url().slice(0, 110) + ' ' + (r.failure() || {}).errorText); fin(r); });
      if (process.env.USO) await p.coverage.startJSCoverage();
      await p.goto(base + url, { waitUntil: 'commit' });
      while (Date.now() - t0 < 15000 && !(n && vivos <= 0 && est.vivos <= 0 && Date.now() - Math.max(ult, est.ult) > 700)) await p.waitForTimeout(50);
      const v = await p.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return { ver: e ? Math.round(e.startTime) : 0, lleno: window.__lcp, salto: Math.round(window.__cls * 1000), saltos: window.__saltos, mira: window.__mira || 0 }; }).catch(() => ({ ver: 0, lleno: 0, salto: 0 }));
      const P = est.pedidos.slice(), kb = (f) => Math.round(P.filter(([x]) => f.test(x)).reduce((a, x) => a + x[1], 0) / 1024), S = [...supa.values()], uso = process.env.USO ? sobra(await p.coverage.stopJSCoverage(), P) : null; await c.close();
      return { ver: v.ver, lleno: v.lleno, listo: ult - t0, js: kb(/\.js$/), total: kb(/./), archivos: P.length, supa: S.length, fila: enFila(S), salto: v.salto, mira: v.mira, _: { S, P, saltos: v.saltos, uso } };
    };
    try {
      const [url, correo, sel, tab] = await APPS[app][2]({ sim, base });
      let vistas;
      if (process.env.PUBLICAS) vistas = PUBLICAS[app] ? (await PUBLICAS[app]({ sim })).map((x) => [x[0] + ' ' + x[1].replace(/=.*|#.*/, ''), x[1], null]) : [];
      else {
        est.lento = est.frio = false; const c = await ctxNuevo(), p = await c.newPage(); await entrar(p, base, url, correo, 'clave123', sel, tab);
        const dentro = p.url().replace(base, ''), sesion = await c.storageState(); await c.close();
        vistas = [['portada', '/', null], ['con sesión ' + dentro, dentro, sesion]].filter((x) => !process.env.SESION || x[2]);
      }
      for (const [nombre, u, ses] of vistas) {
        const m = { antes: [], despues: [] };
        for (let i = 0; i < REP; i++) for (const k of UNA ? ['antes'] : (i % 2 ? ['despues', 'antes'] : ['antes', 'despues'])) m[k].push(await una((k === 'antes' ? ANTES : DESPUES) + '/' + REPO[app], u, ses));
        const v = (k, x) => mediana(m[k].map((z) => z[x]));
        console.log(app + ' · ' + nombre + ': ' + JSON.stringify(Object.fromEntries(['ver', 'lleno', 'listo', 'js', 'total', 'archivos', 'supa', 'fila', 'salto'].concat(process.env.MIRA ? 'mira' : []).map((x) => [x, UNA ? v('antes', x) : v('antes', x) + ' → ' + v('despues', x)]))));
        if (process.env.DETALLE) { const x = m[UNA ? 'antes' : 'despues'][0]._;
          x.S.forEach((y) => console.log('   ☁ ' + y[0] + '-' + y[1] + ' ' + y[2]));
          console.log('   📄 ' + x.P.filter((y) => y[1] > 4096).sort((a, b) => b[1] - a[1]).map((y) => y[0] + ' ' + Math.round(y[1] / 1024)).join(' · '));
          if (x.uso) console.log('   🗑 sin usar ' + Math.round(x.uso.reduce((a, y) => a + y[1] * y[2], 0)) + ' de ' + Math.round(x.uso.reduce((a, y) => a + y[1], 0)) + ' KB: ' + x.uso.slice(0, 16).map((y) => y[0] + ' ' + Math.round(y[1] * y[2]) + '/' + Math.round(y[1])).join(' · '));
          if (x.saltos && x.saltos.length) console.log('   ↕ ' + x.saltos.join(' | ')); }
      }
    } catch (e) { console.log('✗ ' + app + ': ' + e.message.split('\n')[0]); }
    await nav.close(); s.close(); await sim.cerrar();
  }
  process.exit(0);
})();
