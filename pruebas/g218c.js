// G218 c · 🧠 Despega: el asistente vende en la Caja (con opciones, stock del servidor y deshacer), y desde otra página lleva la frase a la Caja. Uso: node g218c.js
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const [repo, , prep] = APPS.despega, db = 'g218c_dp';
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page, su = (q, a) => t.sim.su(q, a);
  const di = async (x, ms) => { await p.fill('#cfxiaQ', x); await p.click('[data-ia=ir]'); await p.waitForTimeout(ms || 1500); };
  const tar = () => p.locator('#cfxiaR').innerText().catch(() => '');
  const si = async (ms) => { await p.click('[data-o=si]', { timeout: 3000 }); await p.waitForTimeout(ms || 2000); };
  const reg = (tipo) => su('select id, datos, borrado from public.caja_registros where tipo = $1 order by actualizado', [tipo]);
  try {
    const [url, email] = await prep(t); await su("update public.profiles set plan = 'pro', pro_until = now() + interval '1 year'");
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'");
    const id = (await su('select id from public.profiles where email = $1', [email]))[0].id, c = await t.sim.pool.connect();
    await c.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
    for (const [k, n, pr, ops] of [['k1', 'Taza', 4000, ''], ['k2', 'Polera', 9000, 'Rojo, Azul']]) await c.query('select public.catalog_upsert(p_key => $1, p_nombre => $2, p_precio => $3, p_premium => null, p_categoria => $4, p_vip => false, p_descripcion => $4, p_opciones => $5)', [k, n, pr, '', ops]);
    await c.query("select public.stock_sumar('k1', null, 10)"); await c.query("select public.variantes_guardar('k2', '[{\"nombre\":\"Rojo\",\"stock\":4},{\"nombre\":\"Azul\"}]')"); c.release();
    const st = async () => (await su("select stock from public.catalog_items where client_key = 'k1'"))[0].stock, sv = async () => ((await su("select stock from public.variantes where clave = 'k2' and nombre = 'Rojo'"))[0] || {}).stock;
    await entrar(p, t.base, url, email, 'clave123'); await p.goto(t.base + '/apps/caja/'); await p.waitForTimeout(3500); await t.sinModales(p);
    await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1500);
    await di('vendí 3 tazas con tarjeta'); ok((await reg('venta')).length === 0 && /10 → 7/.test(await tar()), '1) muestra 10 → 7 y no guarda antes del Sí'); await t.foto('g218c-venta');
    await p.evaluate(() => { const b = document.querySelector('[data-o=si]'); b.click(); b.click(); }); await p.waitForTimeout(2500); let v = await reg('venta');
    ok(v.length === 1 && v[0].datos.items[0].cant === 3 && v[0].datos.medio === 'tarjeta' && await st() === 7, '2) doble toque: 1 venta en el servidor y stock 7');
    await p.click('[data-o=deshacer]'); await p.waitForTimeout(2500); v = await reg('venta'); ok(v.every((x) => x.borrado) && await st() === 10, '3) deshacer: venta fuera y stock vuelve a 10');
    await di('vendí 2 poleras'); ok(await p.locator('[data-o=si]').isDisabled() && await p.locator('[data-o=prod]').count() === 3, '4) polera con colores: pregunta cuál'); await p.click('[data-o=prod]:has-text("Rojo")'); await si(2500);
    ok(await sv() === 2, '5) baja solo el Rojo (4 → ' + await sv() + ')'); await p.click('[data-o=deshacer]'); await p.waitForTimeout(2500); ok(await sv() === 4, '6) deshacer devuelve el Rojo a 4');
    await di('vendí 2 poleras azules'); const a7 = await tar(); ok(/Azul/.test(a7) && /18\.000/.test(a7), '7) "poleras azules" → Azul'); await di('no');
    await di('gasté 5 lucas en bolsas'); const g8 = await tar(); if (await p.locator('[data-o=si]').count()) await si(2200); const g = await reg('gasto'); ok(g.length === 1 && g[0].datos.monto === 5000 && g[0].datos.concepto === 'Bolsas', '8) gasto $5.000 · Bolsas ' + (g.length ? '' : g8 + ' / ' + (await p.locator('#cfxiaH').innerText()).slice(-120)));
    await di('fiado a Juan 5 lucas'); ok(/no lleva fiados/.test(await p.locator('#cfxiaH').innerText()), '9) fiado: dice claro que esta Caja no lo lleva');
    await di('vendí 1 taza'); await si(2500); await di('¿cuánto vendí hoy?', 2000); ok(/\$4\.000/.test(await tar()), '10) "¿cuánto vendí hoy?" cuenta la Caja al momento'); await t.foto('g218c-hoy');
    const s11 = await st(); await t.ctx.setOffline(true); await di('vendí 2 tazas', 2500); await si(2500); const t11 = await tar(); await t.ctx.setOffline(false); await p.waitForTimeout(5000); await p.evaluate(() => CFX_COLA.enviar()); await p.waitForTimeout(1500);
    ok(/sin internet/i.test(t11) && (await reg('venta')).filter((x) => !x.borrado).length === 2 && await st() === s11 - 2, '11) sin internet: sube una vez al volver y descuenta el stock');
    await p.goto(t.base + '/apps/pedidos/'); await p.waitForTimeout(3000); await t.sinModales(p); await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1500); const n12 = (await reg('venta')).length;
    await p.fill('#cfxiaQ', 'vendí 1 taza'); await p.click('[data-ia=ir]'); await p.waitForURL(/apps\/caja/, { timeout: 8000 }); await p.waitForTimeout(6000); const t12 = await tar(); await t.foto('g218c-desvio');
    ok(/Taza/.test(t12) && /Aún no se guarda/i.test(t12) && (await reg('venta')).length === n12, '12) desde Pedidos lleva a la Caja con la venta lista, sin guardar'); await si(2500); ok((await reg('venta')).length === n12 + 1, '13) y se guarda con el Sí');
    await p.reload(); await p.waitForTimeout(4000); ok(await p.locator('#cfxiaQ').count() === 0, '14) al recargar no se repite');
    const er = t.errores.filter((e) => !/favicon|404|net::|ERR_INTERNET|Failed to fetch/.test(e)); ok(!er.length, '15) sin errores de consola ' + er.slice(0, 3).join(' | '));
  } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')); await t.foto('g218c-error').catch(() => {}); }
  await t.cerrar(); console.log(f ? '❌ ' + f + ' fallas' : '✅ G218 c OK'); process.exit(f ? 1 : 0);
})();
