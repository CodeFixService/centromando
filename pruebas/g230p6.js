// 🧪 G230 parte 6 · el 🆕 y el pop-up con las copias YA sincronizadas de las 5 apps.
// Uso: node g230p6.js   (después de sincronizar.py; máx. 3 verificaciones)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const H = '/home/user', APPS = [['despegapyme', 'shared'], ['reservaki', 'shared'], ['bicitaller', 'shared'], ['billetera', 'js'], ['estacionamiento', 'js']];
let fallas = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fallas++; };
// Cómo arma cada app su opción (sacado de su propio código, para que falle si alguien lo cambia).
const bici = fs.readFileSync(H + '/bicitaller/taller/taller.js', 'utf8'), desp = fs.readFileSync(H + '/despegapyme/index.html', 'utf8');
const obj = (n) => { const m = bici.match(new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\});')); return m ? eval('(' + m[1] + ')') : {}; };
const MODM = obj('MODM'), MODX = /modulo: MODM\[b\.dataset\.m\] \|\| MODX/.test(bici) ? obj('MODX') : null;
const deBici = (k) => ({ k, t: k, ico: '•', modulo: MODX ? MODM[k] || MODX[k] : undefined });
const src = desp.match(/const mod = \(\.\.\.ks\) => .*?;\n/)[0], mod = new Function('Cuenta', 'MODG', src + 'return mod;')({ puede: (k) => k === 'medicion' }, {});
const CASOS = {  // app → [opciones, módulos recién obtenidos, claves que deben decir 🆕]
  despegapyme: [[Object.assign({ k: 'redes', t: 'Vender en redes', ico: '•' }, mod('redes', 'webhooks', 'medicion')), { k: 'ofertas', t: 'Ofertas', ico: '•', modulo: 'ofertas' }], ['medicion'], ['redes']],
  reservaki: [['redes', 'membresias', 'recurrentes', 'cupones', 'volver'].map((k) => ({ k, t: k, ico: '•' })), ['agenda_redes', 'membresia', 'suscripciones'], ['membresias', 'recurrentes', 'redes']],
  bicitaller: [['promos', 'promoapp', 'recordar', 'planes', 'usadas', 'stock'].map(deBici), ['promos', 'mantencion', 'plan_mant', 'certificadas'], ['planes', 'promoapp', 'recordar', 'usadas']],
  billetera: [['fijos', 'pagar', 'cierre', 'avisovence', 'productos', 'recurrentes'].map((k) => ({ k, t: k, ico: '•' })), ['gastos_fijos', 'cuentas_pagar', 'cierre_caja', 'aviso_vence'], ['avisovence', 'cierre', 'fijos', 'pagar']],
  estacionamiento: [['caja', 'promoapp', 'tarifas', 'links'].map((k) => ({ k, t: k, ico: '•' })), ['cierre_caja', 'promos', 'tarifas'], ['caja', 'promoapp', 'tarifas']]
};
(async () => {
  const b = await chromium.launch(), R = {};
  for (const [app, dir] of APPS) {
    const p = await b.newPage({ viewport: { width: 320, height: 740 }, colorScheme: 'dark', timezoneId: 'America/Santiago' }), er = []; p.on('pageerror', (e) => er.push(String(e))); p.setDefaultTimeout(12000);
    await p.route('http://app.local/**', (rt) => { const u = new URL(rt.request().url()).pathname, f = path.join(H, app, u);
      if (u === '/') return rt.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="es"><body><main id="z"></main></body></html>' });
      return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404, body: '' }); });
    await p.goto('http://app.local/');
    for (const f of ['seguro', 'iconos', 'ui', 'pagos', 'ayuda', 'modulos']) await p.addScriptTag({ url: '/' + dir + '/' + f + '.js' });
    const [items, nuevos, espera] = CASOS[app];
    await p.evaluate((N) => {
      const h = new Date(Date.now() + 6 * 864e5).toISOString(), nv = {}; N.forEach((k) => { nv[k] = h; });
      window.rpc = async (f) => { if (f === 'cfx_lanzamientos_para_mi') return window.SALIO ? null : { clave: 'x', nombre: 'Módulo X', detalle: 'd', icono: '🎟️', tiene: false, precio: { precio: 990, lista: 1500, lanzamiento: true, hasta: h.slice(0, 10) } };
        if (f === 'cfx_modulos') return { _nuevos: nv }; return null; };
      window.CFX_AYUDA.iniciar({ rpc, app: 'orbita' });
    }, nuevos);
    await p.waitForSelector('dialog.cfx-ayuda').then(() => p.evaluate(() => document.querySelectorAll('dialog.cfx-ayuda').forEach((x) => { x.close(); x.remove(); }))).catch(() => {});
    const pop = await p.waitForSelector('.cfx-lz').then((e) => e.innerText()).catch(() => '');
    const nv = await p.evaluate(async (L) => { window.SALIO = 1; document.querySelectorAll('dialog, .cfx-lz').forEach((x) => x.remove()); L.forEach((x) => { x.accion = () => {}; });
      window.CFX_MENU.montar(document.getElementById('z'), L, { categorias: true }); await new Promise((s) => setTimeout(s, 700));
      const ver = () => [...document.querySelectorAll('.cfx-fila-nv')].map((x) => x.closest('[data-k]').dataset.k), V = new Set(ver());
      for (const t of document.querySelectorAll('.cfx-mm-tab')) { t.click(); await new Promise((s) => setTimeout(s, 150)); ver().forEach((k) => V.add(k)); }
      return [...V].sort(); }, items);
    R[app] = { pop: /\$990/.test(pop) && /\$1\.500/.test(pop) && /hasta el/.test(pop), nv, bien: nv.join() === espera.join(), er }; await p.close();
  }
  ok(APPS.every(([a]) => R[a].pop && !R[a].er.length), '1) pop-up con precio en las 5 apps ' + JSON.stringify(APPS.map(([a]) => [a, R[a].pop, R[a].er])));
  ok(R.bicitaller.bien, '2) BiciTaller: 🆕 en 📣 Promo destacada y 🔔 Recordatorios, no en 🏷️ Promociones ' + R.bicitaller.nv);
  ok(['despegapyme', 'reservaki', 'billetera', 'estacionamiento'].every((a) => R[a].bien), '3) 🆕 en la opción correcta en las otras 4 ' + JSON.stringify(APPS.map(([a]) => [a, R[a].nv])));
  await b.close(); console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
