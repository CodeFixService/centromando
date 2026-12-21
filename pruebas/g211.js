// G211 · 🧠 Inteligencia no salía en el ☰ Más de Despega: la app monta el menú (CFX_MENU.montar) ANTES de CFX_AYUDA.iniciar,
// y conIA se iba sin conexión (R = null) y nunca volvía. Ahora espera a iniciar. Navegador con el ayuda.js real de Despega.
// 3 verificaciones (la 1 FALLA con el código viejo):
//   1) orden Despega (menú → iniciar) con 'ia' prendido: aparece la pestaña 🧠 Inteligencia con Asistente IA (núcleo viejo: no sale);
//   2) mismo orden con 'ia' apagado: no sale (nada nuevo se muestra);
//   3) orden de las otras apps (iniciar → menú): sale una sola vez, sin errores.
// Uso: node g211.js
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..', 'Aplicaciones');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const nuevo = fs.readFileSync(path.join(R, 'shared/ayuda.js'), 'utf8');
let viejo = ''; try { viejo = execSync('git -C ' + R + ' show origin/main:shared/ayuda.js', { maxBuffer: 1 << 26 }).toString(); } catch (e) { /* sin main */ }

async function probar(b, codigo, ia, menuPrimero) {
  const p = await b.newPage({ viewport: { width: 320, height: 640 } }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.setContent('<!doctype html><html><body><div id="menu"></div></body></html>');
  for (const f of ['seguro.js', 'iconos.js', 'ui.js']) await p.addScriptTag({ path: path.join(R, 'shared', f) });  // lo del núcleo que ayuda.js usa
  await p.addScriptTag({ content: codigo });
  const r = await p.evaluate(async ([ia, menuPrimero]) => {
    const rpc = async (f) => (f === 'cfx_modulos' ? { ia } : f === 'my_inbox' ? [] : null);
    const items = [{ k: 'tienda', ico: '🏪', t: 'Mi tienda', grupo: 'Tu tienda', abrir: () => {} }, { k: 'premium', ico: '⭐', t: 'Mi plan', grupo: 'Tu plan', abrir: () => {} }];
    const montar = () => window.CFX_MENU.montar(document.getElementById('menu'), items, { categorias: true, nombres: { negocio: 'Tu tienda' } });
    const ini = () => window.CFX_AYUDA.iniciar({ rpc, app: 'orbita', nombre: 'Prueba' });
    if (menuPrimero) { montar(); ini(); } else { ini(); montar(); }
    await new Promise((ok) => setTimeout(ok, 1200));
    const reg = (window.CFX_BUSCAR_REG || []).filter((x) => x.menu && x.el.isConnected).pop();
    return { tabs: [...document.querySelectorAll('.cfx-mm-tab')].map((x) => x.textContent.trim()), n: reg ? reg.L().filter((s) => s.k === 'ia').length : -1,
      cat: reg ? (reg.L().find((s) => s.k === 'ia') || {}).cfxCat || '' : '' };
  }, [ia, menuPrimero]);
  await p.close(); return Object.assign(r, { errs });
}

(async () => {
  const b = await chromium.launch();
  const v = viejo ? await probar(b, viejo, true, true) : null;
  const a = await probar(b, nuevo, true, true);
  ok(a.n === 1 && a.cat === 'inteligencia' && a.tabs.some((t) => /Inteligencia/.test(t)) && !a.errs.length,
    '1) orden Despega, ia prendido: ' + (a.n === 1 ? 'sale 🧠 (' + a.tabs.join(' · ') + ')' : 'NO sale ✗') + (v ? ' · núcleo viejo: ' + (v.n ? 'sale' : 'no sale') : '') + (a.errs.length ? ' · ' + a.errs[0] : ''));
  const c = await probar(b, nuevo, false, true);
  ok(c.n === 0 && !c.tabs.some((t) => /Inteligencia/.test(t)) && !c.errs.length, '2) orden Despega, ia apagado: ' + (c.n ? 'SALE ✗' : 'no sale'));
  const d = await probar(b, nuevo, true, false);
  ok(d.n === 1 && !d.errs.length, '3) orden de las otras apps: Asistente IA ' + d.n + ' vez' + (d.errs.length ? ' · ' + d.errs[0] : ''));
  await b.close();
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g211 OK');
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
