// G240 · 💰 Billetera, Caja → Por mes: movimientos plegados por día, chips de días, buscador/filtros, anulados, y que los días cuadren con el balance.
// FALLA con el código viejo (sin #cjRango ni .dia-mov). Uso: NODE_PATH=$(npm root -g) node g240.js   (siempre a 320 px; fotos claro y oscuro en capturas/emprendedor/g240-*)
process.env.ANCHO = '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const REPO = '/home/user/emprendedor', DB = 'p_g240';
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(REPO, DB), p = t.page, su = t.sim.su;
  const num = (s) => { const m = s.replace(/[−–]/g, '-').match(/-?\s*\$?\s*-?[\d.]+/); return m ? Number(m[0].replace(/[^\d-]/g, '')) : NaN; };
  const dias = () => p.locator('#cjMovs .dia-mov').evaluateAll((l) => l.map((d) => ({ dia: d.dataset.dia, abierto: d.open, total: d.querySelector('summary .monto').textContent, n: d.querySelector('summary .sub').textContent })));
  const ver = async (h) => { await p.goto(t.base + '/app/#inicio'); await p.evaluate(() => sessionStorage.removeItem('cfx-fx:bil-caja')); await p.goto(t.base + '/app/#caja/' + h); await p.reload(); await p.waitForTimeout(2000); await t.sinModales(p); };
  const chip = (r) => p.locator('#cjRango [data-rango="' + r + '"]');
  const activo = () => p.locator('#cjRango .activo').getAttribute('data-rango');
  // Foto de la pantalla desde los chips de días (o desde sel), en claro y en oscuro.
  const fotos = async (nombre, sel = '#cjRango') => { for (const c of ['light', 'dark']) { await p.emulateMedia({ colorScheme: c }); await p.locator(sel).first().evaluate((x) => { x.scrollIntoView(); scrollBy(0, -110); }); await p.waitForTimeout(120); await t.foto('g240-' + nombre + (c === 'dark' ? '-oscuro' : '')); } await p.emulateMedia({ colorScheme: 'light' }); };
  try {
    const [url, correo] = await APPS.billetera[2](t);
    const neg = (await su('select id from public.negocios'))[0].id;
    const hoy = (await su("select (now() at time zone 'America/Santiago')::date::text d"))[0].d;
    const ant = (await su("select to_char(date_trunc('month', $1::date) - interval '1 day', 'YYYY-MM') m", [hoy]))[0].m, D = (n) => ant + '-' + n;
    const caja = (dia, h, tipo, monto, cat, desc, medio, anul) => su("insert into public.caja (id, negocio, tipo, monto, categoria, descripcion, medio, fecha, anulado_at) values (gen_random_uuid(), $1, $2, $3, $4, $5, $6, ($7::date + $8::time) at time zone 'America/Santiago', case when $9 then now() end)", [neg, tipo, monto, cat, desc, medio, dia, h, !!anul]);
    // Mes anterior: 25 (con cobro y 2 anulados), 15 (en contra, montos grandes) y 3 (solo un anulado).
    await caja(D('25'), '11:00', 'ingreso', 30000, 'Ventas', 'Pan amasado y empanadas de la feria', 'efectivo'); await caja(D('25'), '09:00', 'gasto', 5000, 'Mercadería', 'Harina', 'efectivo');
    await caja(D('25'), '12:00', 'ingreso', 900, 'Ventas', 'Repetida', 'efectivo', true); await caja(D('25'), '12:05', 'gasto', 800, 'Insumos', null, 'otro', true);
    await caja(D('15'), '10:00', 'gasto', 12345678, 'Arriendo', 'Local del centro', 'transferencia'); await caja(D('15'), '18:00', 'ingreso', 45000, 'Ventas', null, 'tarjeta');
    await caja(D('03'), '10:00', 'gasto', 7000, 'Insumos', 'Bolsas', 'efectivo', true);
    const cli = (await su("insert into public.clientes (negocio, nombre, nombre_norm, link_codigo) values ($1, 'María', 'maria', 'g240maria') returning id", [neg]))[0].id;
    await su("insert into public.movimientos (id, negocio, cliente, tipo, signo, monto, medio, fecha) values (gen_random_uuid(), $1, $2, 'abono', -1, 4000, 'efectivo', ($3::date + time '13:00') at time zone 'America/Santiago')", [neg, cli, D('25')]);
    await su("insert into public.cfx_caja_turnos (negocio, cerrada, esperado, contado, diferencia) values ($1, ($2::date + time '20:00') at time zone 'America/Santiago', 0, 0, 0), ($1, ($3::date + time '20:00') at time zone 'America/Santiago', 0, 0, 0)", [neg, D('25'), D('15')]);
    // Mes actual: hoy, y (si cabe en el mes) hace 10 días.
    await caja(hoy, '00:01', 'ingreso', 12000, 'Ventas', null, 'transferencia');
    const viejo = (await su("select ($1::date - 10)::text d", [hoy]))[0].d, cabe = viejo.slice(0, 7) === hoy.slice(0, 7);
    if (cabe) await caja(viejo, '10:00', 'gasto', 2000, 'Insumos', 'Bolsas', 'efectivo');
    await entrar(p, t.base, url, correo, 'clave123'); await t.sinModales(p);

    // 1) Días plegados y cuadre
    await ver(ant); let d = await dias();
    ok(d.map((x) => x.dia).join() === [D('25'), D('15'), D('03')].join(), 'una fila por día, del más reciente al más antiguo');
    ok(d.map((x) => x.abierto).join() === 'true,false,false', 'solo el más reciente parte abierto');
    ok(d.map((x) => num(x.total)).join() === '29000,-12300678,0', 'totales por día sin anulados: ' + d.map((x) => x.total).join(' · '));
    ok(/^3 /.test(d[0].n) && /^0 /.test(d[2].n), 'cantidad de movimientos sin anulados: ' + d.map((x) => x.n).join(' · '));
    const bal = num(await p.locator('.kpi.hero .grande').innerText()); ok(d.reduce((a, x) => a + num(x.total), 0) === bal, 'los días suman el balance del mes (' + bal + ')');
    ok(await p.locator('[data-dia="' + D('25') + '"] .tag[title="Día cerrado"]').count() === 1 && !(await p.locator('#cjDias').count()), '🔒 en el día cerrado, sin la tarjeta "Día por día"');
    ok(await activo() === 'mes' && !(await chip('7').count()), 'mes anterior parte en "Todo el mes", sin "7 días"');
    ok(await t.anchoOk(p), 'ancho ok a 320'); await fotos('mes');
    // 2) Anulados al final, plegados
    const an = p.locator('[data-dia="' + D('25') + '"] .dia-anul'); ok(/Anulados \(2\)/.test(await an.innerText()) && !(await an.evaluate((x) => x.open)), 'anulados plegados: "Anulados (2)"');
    await an.locator('summary').click(); await p.click('[data-dia="' + D('15') + '"] > summary'); await p.waitForTimeout(300);
    ok(await an.locator('.cuerpo .item').count() === 2 && await p.locator('[data-dia="' + D('15') + '"] > .cuerpo > .item').count() === 2, 'al tocar se abren el día y los anulados'); await fotos('abiertos', '#cjMovs');
    // 3) Elegir día
    await chip('dia').click(); await p.fill('#cjElige', D('15')); await p.waitForTimeout(300); d = await dias();
    ok(d.length === 1 && d[0].dia === D('15') && d[0].abierto, '"Elegir día" muestra solo ese, abierto'); await fotos('dia');
    await p.fill('#cjElige', D('10')); await p.waitForTimeout(300); ok(/Sin movimientos este día/.test(await p.locator('#cjSinRango').innerText()), 'día vacío lo dice y ofrece todo el mes'); await fotos('vacio');
    // 4) Buscador y filtros: todo el mes, días abiertos; al limpiar vuelve el chip
    await p.fill('.cfx-fx-q', 'ventas'); await p.waitForTimeout(500); d = await dias();
    ok(d.length === 2 && d.every((x) => x.abierto) && await activo() === 'mes' && await chip('dia').isDisabled(), 'buscar mira todo el mes y abre los días que coinciden'); await fotos('buscar');
    await p.click('.cfx-fx-lim'); await p.waitForTimeout(300); ok(await activo() === 'dia' && !(await dias()).length, 'al limpiar vuelve el chip elegido');
    await chip('mes').click(); await p.click('.cfx-fx-btn'); await p.click('.cfx-fx-chip:has-text("Gasto")'); await p.waitForTimeout(300); d = await dias();
    ok(d.map((x) => num(x.total)).join() === '-5000,-12345678,0' && d.every((x) => x.abierto), 'filtro Gasto: totales solo de lo que coincide'); await fotos('filtro');
    await p.click('.cfx-fx-lim'); await p.click('.cfx-fx-btn[aria-expanded=false]').catch(() => {}); 
    const orden = async (n) => { if (!(await p.locator('.cfx-fx-chip:has-text("' + n + '")').isVisible())) await p.click('.cfx-fx-btn'); await p.click('.cfx-fx-chip:has-text("' + n + '")'); await p.waitForTimeout(300); };
    await orden('Antiguos'); ok((await dias())[0].dia === D('03'), '"Antiguos" invierte los días');
    await orden('Mayor monto'); ok(!(await dias()).length && /12\.345\.678/.test(await p.locator('#cjMovs > .item').first().innerText()), '"Mayor monto": lista plana'); await p.click('.cfx-fx-btn'); await fotos('monto');
    // 5) Mes actual: parte en 7 días
    await ver(hoy.slice(0, 7)); d = await dias(); ok(await activo() === '7' && d.length === 1 && d[0].dia === hoy, 'mes actual parte en "7 días"'); await fotos('7dias');
    if (cabe) { await chip('mes').click(); await p.waitForTimeout(300); ok((await dias()).length === 2, '"Todo el mes" trae el de hace 10 días'); }
    await p.click('.dia-mov a:has-text("Ver día")'); await p.waitForTimeout(1200); ok(p.url().endsWith('#caja/' + hoy) && await p.locator('#cjDiaBal').count() === 1, '"Ver día" abre la vista por día');
    const err = t.errores.filter((e) => !/net::|fonts|Failed to load|favicon/.test(e)); ok(!err.length, 'sin errores de consola ' + err.slice(0, 2).join(' | '));
  } catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')); }
  await t.cerrar(); console.log(f ? '✗ ' + f + ' falla(s)' : '✓ G240 bien'); process.exit(f ? 1 : 0);
})();
