// G211 parte 3 · 🟠 PESTAÑA 🧠 IA APARECÍA Y DESAPARECÍA: conIA (ayuda.js) sumaba el ítem async y lo botaba si el núcleo no estaba
//   iniciado (R) o si el menú no estaba pegado en la página cuando llegaba cfx_modulos; al re-montar el Más, 🧠 faltaba hasta la promesa.
//   FALLA con el código viejo (3 ✗). Sin base: carga nucleo/ayuda.js en una página vacía con un rpc falso ({ ia: true }).
// Uso: node g211p3.js
const { chromium } = require('playwright');
const path = require('path');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const pagina = async () => {
    const p = await b.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.route('http://prueba.local/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><title>x</title></head><body></body></html>' }));
    await p.goto('http://prueba.local/'); await p.evaluate(() => { window.CFX_SIN_HOLA = true;
      window.RPC = (fn) => new Promise((r) => setTimeout(() => r(fn === 'cfx_modulos' ? { ia: true } : null), 150));
      window.ITEMS = () => [{ k: 'a', ico: '📦', t: 'Uno', grupo: 'G', accion: () => {} }, { k: 'b', ico: '📦', t: 'Dos', grupo: 'G', accion: () => {} }];
      window.TIENE = (el) => !!el.querySelector('[data-k="ia"]'); });
    for (const a of ['seguro.js', 'ayuda.js']) await p.addScriptTag({ path: path.join(__dirname, '../nucleo/' + a) });
    return p;
  };
  try {
    let p = await pagina();
    ok(await p.evaluate(async () => { const el = document.createElement('div'); document.body.appendChild(el);
      window.CFX_MENU.montar(el, ITEMS()); window.CFX_AYUDA.iniciar({ rpc: RPC, app: 'estaciona', admin: false });
      await new Promise((r) => setTimeout(r, 600)); return TIENE(el); }), '🧠 menú armado ANTES de iniciar el núcleo: igual suma el Asistente');
    await p.close(); p = await pagina();
    ok(await p.evaluate(async () => { window.CFX_AYUDA.iniciar({ rpc: RPC, app: 'billetera', admin: false });
      const el = document.createElement('div'); window.CFX_MENU.montar(el, ITEMS());  // aún fuera de la página (como la caja de Billetera)
      await new Promise((r) => setTimeout(r, 600)); document.body.appendChild(el); await new Promise((r) => setTimeout(r, 100)); return TIENE(el); }), '🧠 menú que se pega en la página después: el Asistente no se pierde');
    ok(await p.evaluate(async () => { const el = document.createElement('div'); document.body.appendChild(el);
      window.CFX_MENU.montar(el, ITEMS()); await new Promise((r) => setTimeout(r, 600)); el.innerHTML = '';
      window.CFX_MENU.montar(el, ITEMS()); return TIENE(el); }), '🧠 al re-montar el ☰ Más, el Asistente está al tiro (no desaparece)');
    await p.close();
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  if (errs.length) console.log('  (errores de página: ' + errs.slice(0, 3).join(' | ') + ')');
  await b.close(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
