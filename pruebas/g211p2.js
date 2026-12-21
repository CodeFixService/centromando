// G211 parte 2 · 🟠 TÉRMINOS DECÍAN «<tienda o persona> es una aplicación de CodeFix»: ayuda.js usaba `nombre` de CFX_AYUDA.iniciar
//   (la persona/tienda, para el saludo) como nombre de la app en lo legal. Ahora la app va en `marca` (o NOMBRE de fábrica).
//   FALLA con el código viejo (sale «Tienda Ana es una aplicación…»). Sin base: carga nucleo/ayuda.js en una página vacía.
// Uso: node g211p2.js
const { chromium } = require('playwright');
const path = require('path');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await p.route('http://prueba.local/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><title>x</title></head><body></body></html>' }));
    await p.goto('http://prueba.local/'); await p.evaluate(() => { window.CFX_SIN_HOLA = true; });
    for (const a of ['seguro.js', 'ayuda.js', 'ayuda-mas.js']) await p.addScriptTag({ path: path.join(__dirname, '../nucleo/' + a) });
    const leer = async (o) => p.evaluate(async (o) => {
      window.CFX_AYUDA.iniciar(Object.assign({ rpc: async () => null, admin: false }, o));
      window.CFX_LEGAL.terminos(); await new Promise((r) => setTimeout(r, 200));
      const c = [...document.querySelectorAll('.ca-cuerpo')].pop(); return c ? c.textContent : '';
    }, o);
    const t1 = await leer({ app: 'orbita', nombre: 'Tienda Ana' });
    ok(/Despega Pyme es una aplicación de/.test(t1) && !/Tienda Ana/.test(t1), '📄 Despega: «Despega Pyme es una aplicación de…», no la tienda');
    const t2 = await leer({ app: 'estaciona', nombre: 'Juan Pérez' });
    ok(/Estaciona es una aplicación de/.test(t2) && !/Juan Pérez/.test(t2), '📄 Estaciona: el nombre de la persona no sale como la app');
    const t3 = await leer({ app: 'barberia', nombre: 'Pedro', marca: 'Reservaki Spa' });
    ok(/Reservaki Spa es una aplicación de/.test(t3) && !/Pedro/.test(t3), '📄 marca: la app puede pasar su nombre visible aparte');
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  if (errs.length) console.log('  (errores de página: ' + errs.slice(0, 3).join(' | ') + ')');
  await b.close(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
