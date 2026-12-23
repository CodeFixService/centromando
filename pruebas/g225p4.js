// 🎯 G225 4/6 · Flujos de Billetera, Estaciona y Centro de Mando (320 px, oscuro). FALLA con lo viejo en 1, 2 y 3.
//   1) Billetera: ingreso y gasto creando una categoría nueva SIN perder el monto (falla #21; en ingresos no se podía crear) · fiado y abono · abrir y cerrar caja cuadra.
//   2) Estaciona: publicar → reservar → subir comprobante → aprobar → finalizar · salir rápido de una ficha con mapa no da error.
//   3) CM: dos conexiones a la vez piden la misma llave sin chocar · aprobar un pago, cupón, módulo, mensaje y salud desde el CM llegan a la app.
// Uso: node g225p4.js [1|2|3]
process.env.ANCHO = process.env.ANCHO || '320';
const { execFile } = require('child_process'), fs = require('fs'), { abrir } = require('./h'), { crear } = require('./sim'), { ADM } = require('./celular');
const H = process.env.RAIZ || '/home/user', solo = process.argv[2]; let fallas = 0;
const base = (r, d) => new Promise((ok, mal) => execFile(__dirname + '/base.sh', [H + '/' + r, d], (e) => (e ? mal(e) : ok())));
const espera = (p, ms) => p.waitForTimeout(ms);
const hasta = async (f, ms = 9000) => { const fin = Date.now() + ms; let v; while (Date.now() < fin) { try { v = await f(); if (v) return v; } catch (e) { /* aún no */ } await new Promise((r) => setTimeout(r, 200)); } return v; };
const errores = (t, mal) => { const e = t.errores.filter((x) => !/TUNNEL|ERR_|Failed to load resource/.test(x)); if (e.length) mal.push('errores: ' + e.slice(0, 3).join(' | ').slice(0, 400)); };

async function billetera(mal) {
  await base('billetera', 'g225p4_b'); const t = await abrir(H + '/billetera', 'g225p4_b', { dialogosApp: true }), p = t.page, su = t.sim.su, ok = (c, m) => { if (!c) mal.push(m); };
  try {
    p.setDefaultTimeout(8000); await p.emulateMedia({ colorScheme: 'dark' });
    const u = await t.sim.crearUsuario('dueno@x.cl', 'clave123'), c = await t.sim.pool.connect(); await c.query("select set_config('request.jwt.claim.sub', $1, false)", [u.id]); await c.query('select public.aceptar_terminos()');
    const neg = (await c.query("select public.crear_negocio('Almacén Ana','almacen',true) ->> 'id' as id")).rows[0].id; await c.query("select public.crear_cliente('Mario', '', null, null, null, null, '1234', 0, true, true)"); c.release();
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'cierre_caja'"); await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ($1, 'cierre_caja', now() + interval '9 days', 'pago') on conflict do nothing", [u.id]);
    const caja = async (cat) => (await su('select tipo, monto from public.caja where negocio = $1 and categoria = $2 and anulado_at is null', [neg, cat]))[0], cli = (await su('select id from public.clientes where negocio = $1', [neg]))[0].id;
    await p.goto(t.base + '/#ingresar'); await espera(p, 900); await p.fill('input[type=email]:visible', 'dueno@x.cl'); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForURL(/\/app\//); await espera(p, 1500); await t.sinModales(p);
    const ir = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await espera(p, 1100); await t.sinModales(p); };
    await ir('cierre'); await p.fill('#cjIni', '10000'); await p.click('[data-cj=abrir]'); await p.waitForSelector('[data-cj=abierta]'); await espera(p, 600);
    // ingreso con categoría nueva: el monto ya escrito se queda
    await ir('anotar/ingreso'); if (!await p.locator('[data-vt-on]').isVisible()) await p.click('[data-vt-otro]'); ok((await p.locator('[data-vt-op]').boundingBox()).width >= 90, 'casilla Precio muy angosta a 320 px'); await p.fill('[data-vt-on]', 'Flete al centro'); await p.fill('[data-vt-op]', '7500'); await p.click('[data-vt-oa]');
    await p.evaluate(() => { document.querySelectorAll('.cfx-vt-mas').forEach((d) => { d.open = true; }); });
    const nueva = await p.locator('[data-vt-cat] option[value="+"]').count(); ok(nueva, 'ingreso: no se puede crear una categoría');
    if (nueva) { await p.selectOption('[data-vt-cat]', '+'); await p.fill('.velo input[maxlength="24"]', 'Fletes'); await p.locator('.velo .botones button', { hasText: 'Agregar' }).click(); await espera(p, 1500);
      ok(await p.locator('[data-vt-cat]').inputValue() === 'Fletes', 'ingreso: la categoría nueva no quedó elegida'); ok(/7\.500/.test(await p.locator('[data-vt-ok]').textContent()), 'ingreso: se borró el monto (#21)'); ok(await t.anchoOk(p), 'ingreso: se sale del ancho'); }
    await p.locator('[data-vt-ok]').click(); const ig = await hasta(() => caja(nueva ? 'Fletes' : 'Ventas')); ok(ig && ig.tipo === 'ingreso' && ig.monto === 7500, 'ingreso guardado: ' + JSON.stringify(ig)); await espera(p, 800);
    // gasto con categoría nueva
    await ir('anotar/gasto'); for (const k of ['3', '0', '0', '0']) await p.locator('.teclado button', { hasText: new RegExp('^' + k + '$') }).click();
    await p.locator('button.chip', { hasText: /nueva|➕|＋|crear/i }).first().click(); await p.fill('.velo input[maxlength="24"]', 'Bencina'); await p.locator('.velo .botones button', { hasText: 'Agregar' }).click(); await espera(p, 1500);
    ok(/3\.000/.test(await p.locator('.pantalla-monto').textContent()), 'gasto: se borró el monto (#21)'); await p.locator('button.primario', { hasText: /guardar/i }).last().click();
    const ga = await hasta(() => caja('Bencina')); ok(ga && ga.tipo === 'gasto' && ga.monto === 3000, 'gasto guardado: ' + JSON.stringify(ga)); await espera(p, 800);
    // fiado 5.000 y abono 2.000
    for (const [tp, n] of [['fiado', '5'], ['abono', '2']]) { await ir('anotar/' + cli + '/' + tp); for (const k of [n, '0', '0', '0']) await p.locator('.teclado button', { hasText: new RegExp('^' + k + '$') }).click(); await p.locator('button.primario', { hasText: /^Guardar$/ }).click(); await espera(p, 1800); }
    const mv = await su('select tipo, monto from public.movimientos where cliente = $1 and anulado_at is null order by creado_at', [cli]); ok(JSON.stringify(mv) === '[{"tipo":"cargo","monto":5000},{"tipo":"abono","monto":2000}]', 'fiado y abono: ' + JSON.stringify(mv));
    // cierre: 10.000 + 7.500 − 3.000 + 2.000 = 16.500
    await ir('cierre'); await p.waitForSelector('[data-cj=abierta]'); await p.fill('#cjCont', '16500'); await espera(p, 400); ok(/[Cc]uadra/.test(await p.locator('#cjDif').textContent()), 'cierre no cuadra: ' + await p.locator('#cjDif').textContent());
    await p.click('[data-cj=cerrar]'); await espera(p, 700); const si = p.locator('dialog[open] button, .cfx-dlg button', { hasText: /cerrar|sí/i }).last(); if (await si.count()) await si.click().catch(() => {}); ok(await hasta(() => p.locator('[data-cj=cerrada]').count()), 'la caja no se cerró');
    errores(t, mal);
  } catch (e) { mal.push(e.message.split('\n').slice(0, 4).join(' ')); await t.foto('g225p4-error'); } finally { await t.cerrar(); }
}

async function estaciona(mal) {
  await base('estacionamiento', 'g225p4_e'); const t = await abrir(H + '/estacionamiento', 'g225p4_e', { dialogosApp: true }), su = t.sim.su, ok = (c, m) => { if (!c) mal.push(m); };
  try {
    for (const e of ['dueno@x.cl', 'conductor@x.cl']) await t.sim.crearUsuario(e, 'clave123');
    await su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Beto Prueba'");
    const entrar = async (mail) => { const { page: p } = await t.nuevo(); p.setDefaultTimeout(8000); await p.emulateMedia({ colorScheme: 'dark' }); await p.goto(t.base + '/#/mas'); await espera(p, 1200); await p.click('button[data-t=in]'); await p.fill('#lEmail', mail); await p.fill('#lClave', 'clave123'); await p.press('#lClave', 'Enter'); await espera(p, 2200); await t.sinModales(p); return p; };
    const ir = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await espera(p, 1500); await t.sinModales(p); };
    const [d, c] = await Promise.all(['dueno@x.cl', 'conductor@x.cl'].map(entrar));
    await ir(d, '#/publicar'); await d.setInputFiles('#pFile', __dirname + '/comprobante.png'); await d.fill('#pTit', 'Patio techado'); await d.locator('#pMapa').scrollIntoViewIfNeeded(); await d.locator('#pMapa').click({ position: { x: 60, y: 60 } }); await espera(d, 500);
    await d.fill('#pDir', 'Calle Uno 123'); await d.fill('#pCom', 'Santiago'); await d.fill('#pPh', '1000'); await d.check('#pDecl'); await d.click('#pOk');
    const est = await hasta(async () => (await su('select id, titulo, precio_hora from public.estacionamientos'))[0]); ok(est && est.precio_hora === 1000, 'publicar: ' + JSON.stringify(est)); if (!est) return;
    await ir(c, '#/e/' + est.id); await c.locator('#vista button', { hasText: /reservar|arrendar/i }).first().click(); await c.waitForSelector('#rOk'); await c.fill('#rCant', '2'); await espera(c, 300); ok(/2\.000/.test(await c.locator('#rTot').textContent()), 'total de 2 horas: ' + await c.locator('#rTot').textContent());
    await c.click('#rOk'); const r = await hasta(async () => (await su('select id, estado, total from public.arriendos'))[0]); ok(r && r.estado === 'por_pagar' && r.total === 2000, 'reserva: ' + JSON.stringify(r)); if (!r) return;
    const ver = async () => (await su('select estado, pago_estado from public.arriendos where id = $1', [r.id]))[0];
    await ir(c, '#/reservas'); await ir(c, '#/r/' + r.id); await c.setInputFiles('#rComp', __dirname + '/comprobante.png'); await c.click('#rSubir'); ok(await hasta(async () => (await ver()).estado === 'en_revision'), 'comprobante: ' + JSON.stringify(await ver()));
    await ir(d, '#/r/' + r.id); await d.click('#rAprobar'); ok(await hasta(async () => (await ver()).estado === 'aceptado' && (await ver()).pago_estado === 'pagado'), 'aprobar: ' + JSON.stringify(await ver())); await espera(d, 800);
    ok(await t.anchoOk(d) && await t.anchoOk(c), 'se sale del ancho');
    // entrar y salir al tiro de fichas con mapa
    await c.evaluate(async (h) => { for (let i = 0; i < 4; i++) { location.hash = h; for (let k = 0; k < 300 && !document.querySelector('#vista .leaflet-container'); k++) await new Promise((r) => setTimeout(r, 10)); location.hash = '#/reservas'; await new Promise((r) => setTimeout(r, 400)); } }, '#/e/' + est.id); await espera(c, 1200);
    errores(t, mal);
  } catch (e) { mal.push(e.message.split('\n').slice(0, 4).join(' ')); } finally { await t.cerrar(); }
}

async function mando(mal) {
  await Promise.all([base('centromando', 'g225p4_c'), base('billetera', 'g225p4_cb')]);
  const t = await abrir(H + '/centromando', 'g225p4_c', { dialogosApp: true }), p = t.page, ok = (c, m) => { if (!c) mal.push(m); }, b = crear({ db: 'g225p4_cb', funciones: { enviar: () => ({ ok: true }) }, log: (m) => t.errores.push('[billetera] ' + m) });
  try {
    await t.ctx.route(/raw\.githubusercontent\.com\/CodeFixService\//, (r) => { const [, , repo, , ...ruta] = new URL(r.request().url()).pathname.split('/'), f = H + '/' + repo.toLowerCase() + '/' + ruta.join('/'); return fs.existsSync(f) ? r.fulfill({ status: 200, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
    await b.conectar(t.ctx, /https:\/\/zbgfvxsqajtixjzxoxeu\.supabase\.co\//); await p.emulateMedia({ colorScheme: 'dark' });
    const adm = await t.sim.crearUsuario(ADM, 'admin123'); await b.crearUsuario(ADM, 'admin123'); await b.su('select privado.fijar_admin()');
    // dos teléfonos conectan la misma app a la vez
    const pedir = () => t.sim.rpc('public', 'cm_puente_secreto', { p_app: 'reservaki' }, { sub: adm.id, email: ADM }), L = await Promise.allSettled(Array.from({ length: 8 }, pedir)); const v = L.map((x) => (x.status === 'fulfilled' ? JSON.stringify(x.value) : 'ERROR ' + (x.reason.message || x.reason)));
    ok(new Set(v).size === 1 && !/ERROR/.test(v[0]), 'llave a la vez: ' + [...new Set(v)].filter((x) => /ERROR/.test(x)).join(' ').slice(0, 160));
    const u = await b.crearUsuario('dueno@x.cl', 'clave123'), como = (f, a) => b.rpc('public', f, a, { sub: u.id, email: 'dueno@x.cl' }); await como('aceptar_terminos', {}); await como('crear_negocio', { p_nombre: 'Almacén Ana', p_rubro: 'almacen', p_acepta: true }).catch(async () => { const c = await b.pool.connect(); await c.query("select set_config('request.jwt.claim.sub', $1, false)", [u.id]); await c.query("select public.crear_negocio('Almacén Ana','almacen',true)"); c.release(); });
    await b.su("insert into public.cfx_pagos (cuenta, email, nombre, rol, periodo, monto, medio) values ($1, 'dueno@x.cl', 'Almacén Ana', 'negocio', 'mensual', 4900, 'transferencia')", [u.id]); await como('cfx_chat_enviar', { p_texto: 'Hola, ¿cómo cambio mi logo?' });
    await p.goto(t.base + '/'); await p.fill('input[type=email]', ADM); await p.fill('input[type=password]', 'admin123'); await p.press('input[type=password]', 'Enter'); await p.waitForURL(/admin/); await espera(p, 800); await p.goto(t.base + '/admin/#apps'); await espera(p, 2000); await t.sinModales(p);
    const con = await p.evaluate(async (a) => { await MisApps.preparar(); const r = await MisApps.cliente(MisApps.APPS.find((x) => x.id === 'billetera')).auth.signInWithPassword({ email: a, password: 'admin123' }); return r.error ? r.error.message : ''; }, ADM); ok(!con, 'conectar Billetera: ' + con);
    const ver = async (h) => { await p.goto('about:blank'); await p.goto(t.base + '/admin/#' + h); await espera(p, 2200); await t.sinModales(p); }, secc = async (s) => { await p.evaluate((k) => ControlApps.ir('billetera', k), s); await espera(p, 1500); };
    await ver('pagos'); await p.locator('[data-ok]').first().click(); await p.waitForSelector('#pd'); await p.locator('dialog[open] button', { hasText: /aprobar/i }).last().click(); ok(await hasta(async () => (await b.su('select estado from public.cfx_pagos'))[0].estado === 'aprobado'), 'aprobar pago');
    await ver('mensajes'); ok(/logo/.test(await p.locator('body').innerText()), 'el mensaje no se ve en Mensajes');
    await ver('control'); await secc('cupones'); await p.fill('#cC', 'PRUEBA25'); await p.fill('#cP', '25'); await p.click('#cG'); ok(await hasta(async () => (await b.su("select pct from public.cfx_cupones where codigo = 'PRUEBA25'"))[0].pct === 25), 'cupón');
    await secc('modulos'); ok(await p.locator('#ctlCuerpo [data-on], #ctlCuerpo button', { hasText: /Prender|Apagar/ }).count(), 'módulos sin botones'); await secc('salud'); ok(/Salud de Billetera/.test(await p.locator('#ctlCuerpo').innerText()), 'salud'); ok(await t.anchoOk(p), 'CM se sale del ancho');
    ok(!/7 apps/.test(await p.locator('body').innerText()), 'dice "7 apps" (son 6)');
    errores(t, mal);
  } catch (e) { mal.push(e.message.split('\n').slice(0, 4).join(' ')); await t.foto('g225p4-error'); } finally { await t.cerrar(); await b.cerrar().catch(() => {}); }
}

(async () => {
  const P = [['1', '1) Billetera: ingreso y gasto con categoría nueva · fiado y abono · caja cuadra', billetera], ['2', '2) Estaciona: publicar → reservar → pagar → aprobar · mapa sin error al salir rápido', estaciona], ['3', '3) CM: llave sin choque · pago, mensaje, cupón, módulos y salud', mando]].filter((x) => !solo || x[0] === solo);
  const R = await Promise.all(P.map(async (x) => { const mal = []; await x[2](mal).catch((e) => mal.push(String(e && e.message || e))); return mal; }));
  P.forEach((x, i) => { console.log((R[i].length ? '✗ ' : '✓ ') + x[1] + (R[i].length ? '\n    ' + R[i].join('\n    ') : '')); if (R[i].length) fallas++; });
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g225p4 OK'); process.exit(fallas ? 1 : 0);
})();
