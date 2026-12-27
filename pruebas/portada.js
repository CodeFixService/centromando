// 🚪 Portada universal (nucleo/portada.py). Uso: node portada.js   · 3 verificaciones, sin base ni internet.
//   1) 4 apps × 5 tamaños: se ve, nada se corta ni se sale, ningún globo tapa un dato · 2) recorrido: Entrar, Atrás, ?ref=, links con orden · 3) quien ya entró no la ve; dominio de un negocio tampoco.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const H = path.join(__dirname, '../..'), S = process.env.FOTOS;
const APPS = { billetera: ['lc-auth', '#ingresar', '#crear'], reservaki: ['barb-auth', '#entrar', 'registro/'], bicitaller: ['bt-auth', '#entrar', 'n/'], despegapyme: ['cfx-auth', '#entrar', 'n/'] };
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', woff2: 'font/woff2' };
let fallas = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fallas++; };
(async () => {
  const b = await chromium.launch(), M = [], R = [], K = [];
  await Promise.all(Object.entries(APPS).map(async ([app, [ses, entrar, crear]]) => {
    const abrir = async (w, h, tema, url, antes, host = 'app.localhost') => {
      const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, serviceWorkers: 'block' }), p = await c.newPage(); p.er = []; p.on('pageerror', (e) => p.er.push(e.message));
      await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname !== host) return r.abort(); let f = path.join(H, app, u.pathname); if (f.endsWith('/')) f += 'index.html';
        return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split('.').pop()] || 'text/plain' }) : r.fulfill({ status: 404, body: '' }); });
      if (antes) await p.addInitScript(antes);
      await p.goto('http://' + host + url); await p.waitForTimeout(1900); return p;
    };
    const ve = (p) => p.evaluate(() => ({ port: !!document.querySelector('.cfxp').checkVisibility(), clave: [...document.querySelectorAll('input[type=password]')].some((e) => e.checkVisibility()) }));
    for (const [w, h, t] of [[320, 640, 'dark'], [360, 740, 'light'], [768, 1024, 'light'], [1366, 768, 'light'], [1366, 768, 'dark']]) {
      const p = await abrir(w, h, t, '/'), x = await p.evaluate(() => {
        const f = [], n = document.querySelector('.cfxp'), v = (e) => e.checkVisibility() && e.getBoundingClientRect().width; if (!v(n)) return ['no se ve'];
        for (const e of n.querySelectorAll('*')) { if (!v(e) || e.closest('svg, .fijo')) continue; const q = e.getBoundingClientRect();
          if (q.right > innerWidth + .5 || q.left < -.5) f.push('fuera: ' + e.innerText.slice(0, 20));
          if (!e.children.length && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) f.push('cortado: ' + e.innerText.slice(0, 20)); }
        const G = [...n.querySelectorAll('.glo')], D = [...n.querySelectorAll('.gr, .dos b, .fil, .bt')];
        for (const a of G) for (const k of D.concat(G)) { const i = a.getBoundingClientRect(), j = k.getBoundingClientRect(); if (a !== k && i.left < j.right && j.left < i.right && i.top < j.bottom && j.top < i.bottom) f.push('tapa: ' + a.innerText + ' / ' + k.innerText.slice(0, 15)); }
        return f; });
      if (x.length || p.er.length) M.push([app, w, t, ...x, ...p.er]);
      if (S) await p.screenshot({ path: path.join(S, 'n-' + app + '-' + w + '-' + t + '.png') });
      await p.context().close();
    }
    let p = await abrir(360, 740, 'light', '/?ref=ABC123');
    const href = app === 'billetera' ? 'ref=ABC123' : await p.locator('.cc [data-cfxp=crear]').getAttribute('href');
    await p.evaluate(() => scrollTo(0, 1100)); await p.waitForTimeout(500); const fijo = await p.locator('.fijo').evaluate((e) => e.classList.contains('ver')); await p.evaluate(() => scrollTo(0, 0));
    await p.locator('.cc .cb').nth(1).click(); await p.waitForTimeout(700); const a = await ve(p), hash = new URL(p.url()).hash;
    await p.goBack(); await p.waitForTimeout(700); const at = await ve(p);
    if (!href.includes('ref=ABC123') || !fijo || a.port || !a.clave || hash !== entrar || !at.port || at.clave || p.er.length) R.push([app, href, fijo, a, hash, at, p.er]); await p.context().close();
    if (app !== 'billetera') { p = await abrir(360, 740, 'light', '/?entrar=1'); const q = await ve(p); if (q.port || !q.clave) R.push([app, '?entrar=1', q]); await p.context().close(); }
    p = await abrir(360, 740, 'light', '/', "localStorage.setItem('cfxp-conocido','1')"); let k = await ve(p); if (k.port || !k.clave) K.push([app, 'conocido', k]); await p.context().close();
    if (app !== 'billetera') { p = await abrir(360, 740, 'light', '/', null, 'www.negocio-ana.cl'); k = await ve(p); if (k.port) K.push([app, 'dominio propio', k]); await p.context().close(); }
  }));
  ok(!M.length, '1) 4 apps × 5 tamaños: nada cortado, fuera ni tapado ' + JSON.stringify(M));
  ok(!R.length, '2) Entrar, Atrás del teléfono, código de invitado, botón fijo y links con orden ' + JSON.stringify(R));
  ok(!K.length, '3) quien ya entró va directo al ingreso y el dominio de un negocio no la muestra ' + JSON.stringify(K));
  await b.close(); console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
