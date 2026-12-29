// G237 · CM → Resumen → Empresas: los mismos 4 indicadores en las 6 apps, en el mismo orden, en 2x2 y sin tarjetas montadas. FALLA con lo viejo (sin kpis4).
// Uso: node g237.js   (no necesita base ni las otras apps)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..') + '/', leer = (f) => fs.readFileSync(R + f, 'utf8');
// Los nombres que devuelve hoy admin_resumen() en cada base.
const DATOS = [{ usuarios: 1, activos7: 1, nuevos7: 0, pro: 2, prueba: 9, pagos_pendientes: 3, ingresos_mes: 4900 },
  { negocios: 1, activos_7d: 8, premium: 2, en_prueba: 9, pagos_pendientes: 3, ingresos_mes: 4900, mrr: 777 },
  { negocios: 1, negocios_pro: 2, clientes: 8, clientes_pro: 9, pagos_por_revisar: 3, ingresos_mes: 4900 },
  { barberias: 1, barberias_premium: 2, clientes_premium: 9, ingresos_mes: 4900, ingresos_total: 777, pendientes: 3, pagos_por_revisar: 3 },
  { talleres: 1, talleres_premium: 2, clientes_premium: 9, pagos_por_revisar: 3, ingresos_mes: 4900 },
  { usuarios: 1, premium: 2, prueba: 9, estacionamientos: 8, pend_pagos: 3, ingresos_mes: 4900 }];
const ESPERA = '$4.900 Cobrado este mes|1 Cuentas|2 Pro|3 Pagos por revisar';
(async () => {
  const b = await chromium.launch(); let mal = 0; const ok = (c, m) => { if (!c) mal++; console.log((c ? '✓ ' : '✗ ') + m); };
  const src = leer('admin/apps.js'), i = src.indexOf('  const NOMBRES = {'), trozo = src.slice(i, src.indexOf('\n  }\n', src.indexOf('  function kpis(r, max)')) + 4);
  ok(/M\.kpis4\(e\.resumen\)/.test(leer('admin/admin.js')) && /kpis4/.test(trozo), 'Resumen usa los 4 fijos');
  for (const w of mal ? [] : [320, 384, 430]) {
    const p = await b.newPage({ viewport: { width: w, height: 1400 }, colorScheme: 'dark' });
    await p.setContent('<main><div class="emp-l"></div></main>');
    for (const c of ['shared/app.css', 'app/cm.css', 'shared/tema.css', 'shared/galaxia.css']) await p.addStyleTag({ content: leer(c) });
    const r = await p.evaluate(([t, D]) => {
      const f = new Function('esc', t + '; return kpis4;')(String), z = document.querySelector('.emp-l');
      z.innerHTML = D.map((d, n) => '<div class="card emp"><div class="fila"><h3 class="grow" style="margin:0">App ' + (n + 1) + '</h3></div>' + f(d) + '</div>').join('');
      return new Promise((s) => setTimeout(() => { const c = [...z.children], q = c.map((x) => x.getBoundingClientRect());
        s({ t: c.map((x) => [...x.querySelectorAll('.app-kpis>div')].map((k) => k.children[0].textContent + ' ' + k.children[1].textContent).join('|')),
          filas: c.map((x) => new Set([...x.querySelectorAll('.app-kpis>div')].map((k) => Math.round(k.getBoundingClientRect().y))).size), aire: q.slice(1).map((x, n) => Math.round(x.top - q[n].bottom)), alto: new Set(q.map((x) => Math.round(x.height))).size, vacio: f(null) }); }, 600));
    }, [trozo, DATOS]);
    ok(r.t.every((x) => x === ESPERA) && r.filas.every((x) => x === 2) && r.alto === 1 && r.aire.every((x) => x === r.aire[0] && x >= 8) && !/undefined|NaN/.test(r.vacio), w + ' px: 6 tarjetas iguales, 2x2, separadas ' + r.aire[0] + ' px' + (r.t.every((x) => x === ESPERA) ? '' : ' ' + JSON.stringify(r)));
    if (process.env.FOTO && w === 384) await p.screenshot({ path: process.env.FOTO });
    await p.close();
  }
  await b.close(); process.exit(mal ? 1 : 0);
})();
