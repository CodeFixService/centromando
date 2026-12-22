// G224 · 🧠 El Asistente llega a la pantalla pedida y no vuelve al inicio (cerrar la hoja hacía "atrás" DESPUÉS de cambiar la dirección). Billetera real.
// Uso: node g224.js   ·   con el código viejo (debe fallar): VIEJO=/ruta/ia.js node g224.js
const { APPS, entrar, execSync } = require('./apps6'); const { abrir } = require('./h'); const fs = require('fs');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const [repo, , prep] = APPS.billetera, db = process.env.BD || 'g224_emp'; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page;
  try {
    if (process.env.VIEJO) await p.context().route(/\/js\/ia\.js/, (r) => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(process.env.VIEJO, 'utf8') }));
    const [url, mail, sel, tab] = await prep(t); await entrar(p, t.base, url, mail, 'clave123', sel, tab); await t.sinModales(p);
    // Escribe como la persona, toca la opción y mira dónde quedó
    const pedir = async (texto, k) => {
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForTimeout(700);
      await p.evaluate(async () => { await CFX_IA.listo(); CFX_IA.olvidar(); return void CFX_IA.abrir(); }); await p.waitForTimeout(700);
      await p.fill('#cfxiaQ', texto); await p.click('[data-ia=ir]'); await p.waitForTimeout(1500);
      const b = p.locator('.cfxia [data-k="' + k + '"]').first(); if (!await b.count()) return 'sin opción: ' + (await p.locator('.cfxia').innerText()).slice(-300);
      await b.click(); await p.waitForTimeout(1500); return p.evaluate(() => location.hash);
    };
    await p.evaluate(() => { location.hash = '#mas'; }); await p.waitForTimeout(1500);
    const r1 = await pedir('mis redes', 'm:misredes'); await t.foto('g224-redes'); ok(r1 === '#misredes', '1) "mis redes" → ' + r1);
    const L = await p.evaluate(() => CFX_IA.acciones().map((a) => a.k + '=' + a.t)); if (process.env.LISTA) console.log(L.join(' | '));
    const r2 = await pedir('mis redes', 'm:misredes'); ok(r2 === '#misredes' && await p.evaluate(() => !document.querySelector('.cfx-hoja-m')), '2) otra vez, y sin hojas abiertas → ' + r2);
    const K = await p.evaluate(() => (CFX_IA.acciones().find((a) => /comprobante/i.test(a.t)) || {}).k), r3 = await pedir('ver comprobantes', K); ok(r3 === '#comprobantes', '3) "ver comprobantes" (' + K + ') → ' + r3);
  } catch (e) { ok(false, e.message.split('\n')[0]); }
  if (t.errores && t.errores.length) console.log('errores:', t.errores.slice(0, 5));
  await (t.cerrar ? t.cerrar() : t.fin && t.fin()); process.exit(f ? 1 : 0);
})();
