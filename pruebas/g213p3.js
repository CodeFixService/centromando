// G213 3/6 · 🪶 Núcleo liviano en las páginas públicas (publica.js). FALLA con lo viejo. Sin base (las consultas responden casi vacío); usa navegador.
//   1) las 13 páginas de PUBLICAS (sincronizar.py), sin cuenta: enlazan solo lo corto + lo suyo, lo que no se usa no se baja, instalar/barra/ayuda/datos llegan igual,
//      y nadie usa algo del núcleo que no llegó;
//   2) a pedido: escribir en un campo → voz (con su micrófono) · 📋 Copiar → vitrina y copia al primer toque · sin red avisa y el toque siguiente funciona;
//   3) con sesión guardada llegan TODOS los archivos del núcleo, y ayuda.js espera a que estén antes de armar la cuenta (Premium, pagos…).
// Uso: node g213p3.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { servir } = require('./h');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = process.env.G213_REPOS || '/home/user/';  // G213_REPOS: probar contra otra copia de los repos
const APPS = { bicitaller: ['shared', 'bt-auth', { d: '', g: '', n: '', p: '', r: '', t: 'vitrina', u: '' }], reservaki: ['shared', 'barb-auth', { b: 'vitrina', r: '' }],
  despegapyme: ['shared', 'cfx-auth', { t: 'pagos vitrina filtro', r: 'pagos', n: '' }], billetera: ['js', 'lc-auth', { c: 'vitrina' }] };
const JS = ['iconos', 'instalar', 'barra', 'ui', 'auto', 'fotos', 'voz', 'respaldo', 'pagos', 'verificar', 'premium', 'empresa', 'ayuda', 'datos', 'vitrina', 'filtro', 'limpiar', 'buscar'];
const CORTOS = ['iconos', 'ui', 'auto', 'fotos', 'empresa'], LUEGO = ['instalar', 'barra', 'ayuda', 'datos'];
(async () => {
  const b = await chromium.launch(), srv = {}, raro = [];
  for (const r of Object.keys(APPS)) { const s = await servir(H + r); srv[r] = [s, 'http://localhost:' + s.address().port]; }
  const pagina = async (sesion) => {
    const c = await b.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await c.newPage(); p.js = []; p.on('pageerror', (e) => { if (/CFX_|CodeFix|not defined/.test(e.message)) raro.push(new URL(p.url()).pathname + ' ' + e.message); }); p.on('request', (x) => { const m = /\/(?:shared|js)\/([\w-]+)\.js/.exec(x.url()); if (m) p.js.push(m[1]); });
    await p.route((u) => u.hostname !== 'localhost', (x) => (/\/rest\/v1\//.test(x.request().url()) ? x.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"comunas":[],"talleres":[]}' }) : x.abort()));
    if (sesion) await p.addInitScript((k) => { localStorage.setItem(k, '{"vieja":1}'); }, sesion);
    return p;
  };
  // ---------- 1 ----------
  const mal = []; let n = 0, antes = 0, ahora = 0;
  await Promise.all(Object.entries(APPS).map(async ([r, [js, , pags]]) => { for (const [pg, suyo] of Object.entries(pags)) {
    n++; const suyos = suyo.split(' ').filter(Boolean), s = fs.readFileSync(H + r + '/' + pg + '/index.html', 'utf8'), x = [...s.matchAll(/<script [^>]*src="[^"]*\/([\w-]+)\.js/g)].map((m) => m[1]).filter((k) => JS.includes(k)).sort().join();
    if (x !== CORTOS.concat(suyos).sort().join()) mal.push(r + '/' + pg + ' enlaza ' + x);
    const p = await pagina(); await p.goto(srv[r][1] + '/' + pg + '/', { waitUntil: 'load' }); await p.waitForTimeout(900);
    const bajo = JS.filter((k) => p.js.includes(k)), debe = JS.filter((k) => CORTOS.concat(suyos, LUEGO).includes(k));
    // voz: solo si la página parte con el cursor en un campo.
    if (bajo.filter((k) => k !== 'voz').join() !== debe.join()) mal.push(r + '/' + pg + ' bajó ' + bajo.join());
    if (!(await p.evaluate(() => !!(window.CFX_AYUDA && window.CodeFixInstalar && window.CodeFixBarra && window.CodeFixDatos)))) mal.push(r + '/' + pg + ' sin ayuda/instalar/barra/datos');
    const peso = (l) => l.filter((k) => fs.existsSync(H + r + '/' + js + '/' + k + '.js')).reduce((a, k) => a + require('zlib').gzipSync(fs.readFileSync(H + r + '/' + js + '/' + k + '.js')).length, 0) / 1024;
    antes += peso(JS); ahora += peso(bajo) + peso(['publica']);
    await p.context().close();
  } }));
  ok(!mal.length && n === 13, '🪶 ' + n + ' páginas públicas sin cuenta: solo lo que usan · núcleo del final ' + Math.round(antes / n) + '→' + Math.round(ahora / n) + ' KB por página' + (mal.length ? ' · ' + mal.length + ' mal: ' + mal.slice(0, 3).join(' | ') : ''));

  // ---------- 2 ----------
  let q = {};
  try {
    const p = await pagina(); let cortar = true;
    await p.route('**/vitrina.js*', (x) => (cortar ? x.abort() : x.continue()));
    await p.goto(srv.bicitaller[1] + '/d/', { waitUntil: 'load' }); await p.waitForTimeout(700);
    q.antes = p.js.includes('voz') || p.js.includes('vitrina');
    await p.focus('#q'); await p.waitForTimeout(600);
    q.voz = await p.evaluate(() => !!window.CodeFixVoz && [...document.querySelectorAll('button')].some((x) => /dict|voz|micr/i.test((x.getAttribute('aria-label') || '') + x.title + x.className) && x.getClientRects().length));
    await p.evaluate(() => { const x = document.createElement('button'); x.id = 'cop'; x.setAttribute('data-cfx-copiar', 'Banco 123'); x.textContent = 'Copiar'; document.querySelector('main').prepend(x); });
    await p.click('#cop'); await p.waitForTimeout(500); q.aviso = await p.evaluate(() => document.body.innerText.includes('Revisa tu conexión'));
    cortar = false; await p.click('#cop'); await p.waitForTimeout(600);
    q.copia = await p.evaluate(() => navigator.clipboard.readText()); q.dice = await p.textContent('#cop');
    await p.context().close();
  } catch (e) { q.err = e.message.split('\n')[0]; }
  ok(q.antes === false && q.voz && q.aviso && q.copia === 'Banco 123' && /Copiado/.test(q.dice), '👆 a pedido: 🎤 al escribir · 📋 copia al tocar · sin red avisa y el toque siguiente funciona' + (q.err || !q.copia ? ' · ' + JSON.stringify(q) : ''));

  // ---------- 3 ----------
  const faltan = [];
  await Promise.all(Object.entries(APPS).map(async ([r, [, llave, pags]]) => {
    const pg = Object.keys(pags).pop(), p = await pagina(llave);
    await p.route('**/premium.js*', async (x) => { await new Promise((k) => setTimeout(k, 1200)); await x.continue().catch(() => {}); });
    await p.goto(srv[r][1] + '/' + pg + '/', { waitUntil: 'load' });
    const v = await p.evaluate(async () => { const P = window.CFX_PUBLICA; if (!P) return { err: 'sin publica.js' }; await P.todo(); return { completa: P.completa, premium: !!window.CFX_PREMIUM, pagos: !!window.CFX_PAGOS, buscar: !!window.CFX_BUSCAR, limpiar: !!window.CFX_LIMPIAR, respaldo: !!window.CFX_RESPALDO }; });
    const no = JS.filter((k) => !p.js.includes(k)); if (v.err || no.length || Object.values(v).includes(false)) faltan.push(r + '/' + pg + ' ' + (v.err || no.join() + JSON.stringify(v)));
    await p.context().close();
  }));
  // Entrar DESPUÉS de abrir la página: la cuenta se arma recién con el núcleo completo.
  const p = await pagina(); await p.goto(srv.despegapyme[1] + '/n/', { waitUntil: 'load' }); await p.waitForTimeout(400);
  const e = await p.evaluate(async () => { let vio = null; const rpc = async () => { if (vio === null) vio = !!window.CFX_PREMIUM && !!window.CFX_PAGOS && !!window.CFX_BUSCAR; return null; };
    const sin = !window.CFX_PREMIUM; window.CFX_AYUDA.iniciar({ rpc, app: 'orbita', id: 'x', premium: false }); for (let i = 0; i < 40 && vio === null; i++) await new Promise((k) => setTimeout(k, 100)); return { sin, vio }; });
  ok(!faltan.length && e.sin && e.vio === true, '🔑 con cuenta llegan los ' + JS.length + ' archivos en las 4 apps · al entrar en la misma página, la cuenta espera al núcleo completo' + (faltan.length ? ' · ' + faltan.join(' | ') : '') + (e.vio ? '' : ' · ' + JSON.stringify(e)));
  await b.close(); Object.values(srv).forEach(([s]) => s.close());
  if (raro.length) ok(false, 'errores de página: ' + [...new Set(raro)].slice(0, 5).join(' | '));
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
