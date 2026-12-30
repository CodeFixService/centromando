// G239 · 👛 Varias billeteras (Billetera): crear, cambiar toda la app, aislar datos, plan heredado, sin internet y borrado. FALLA con el código viejo.
// Uso: NODE_PATH=$(npm root -g) node g239.js
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const REPO = '/home/user/emprendedor', DB = 'p_g239';
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(REPO, DB, { dialogosApp: true }), p = t.page, su = t.sim.su;
  const texto = () => p.locator('#vista').innerText(), titulo = () => p.locator('#titulo').innerText();
  const ir = async (h) => { await p.goto(t.base + '/app/#' + h); await p.reload(); await p.waitForTimeout(2200); await t.sinModales(p); };
  // Llama como la app: con o sin la cabecera de una billetera.
  const como = async (uid, bill, sql, vals) => { const c = await t.sim.pool.connect(); try { await c.query('begin');
    await c.query("select set_config('request.jwt.claim.sub', $1, true), set_config('request.headers', $2, true)", [uid, JSON.stringify(bill ? { 'x-billetera': bill } : { accept: '*/*' })]);
    await c.query('set local role authenticated'); const r = (await c.query(sql, vals)).rows; await c.query('commit'); return r; } catch (e) { await c.query('rollback'); return e.message; } finally { c.release(); } };
  try {
    const [url, correo] = await APPS.billetera[2](t);
    const uid = (await su("select id from auth.users where email = 'dueno@x.cl'"))[0].id, prin = (await su('select id from public.negocios'))[0].id;
    // Módulo apagado: nada cambia en la app
    await su("update public.cfx_modulos_registro set prendido = false where clave = 'billeteras'");
    await su("update public.cfx_config set valor = jsonb_set(valor, '{billeteras}', 'false') where clave = 'modulos'");
    await como(uid, null, "select public.registrar_caja(gen_random_uuid(), 'ingreso', 11000, 'Ventas', null, 'efectivo', now(), true)");
    await entrar(p, t.base, url, correo, 'clave123'); await t.sinModales(p); await ir('inicio');
    const apagado = (await como(uid, null, "select public.cfx_modulo_mio('billeteras') m"))[0].m;
    ok(!apagado && !(await p.locator('#btnBilletera').count()), 'módulo apagado: título normal, sin selector (' + apagado + ')');
    ok(/Activa el módulo/.test(await como(uid, null, "select public.billetera_crear('X1','otro')")), 'sin el módulo la base no deja crear');
    // Se regala el módulo → aparece
    await su("update public.cfx_modulos_registro set prendido = true, gratis_todos = true where clave = 'billeteras'");
    await su("update public.cfx_config set valor = valor || '{\"billeteras\": true}' where clave = 'modulos'");
    await ir('billeteras'); await t.foto('g239-lista-1');
    await p.click('#billNueva'); await p.click('.dialogo .chip:has-text("Feria")'); await t.foto('g239-nueva');
    await p.click('.dialogo button:has-text("Crear y abrir")'); await p.waitForTimeout(3500); await t.sinModales(p);
    ok(/Feria/.test(await titulo()), 'crear abre la nueva: ' + (await titulo()).trim()); await t.foto('g239-inicio-feria');
    const feria = (await su('select id from public.negocios where de = $1', [prin]))[0].id;
    await ir('caja'); ok(!/11\.000/.test(await texto()), 'la caja de Feria parte vacía');
    // Anotar desde la pantalla queda en Feria
    await p.evaluate(async () => { await CFX_COLA.poner('registrar_caja', { p_id: crypto.randomUUID(), p_tipo: 'ingreso', p_monto: 7000, p_categoria: 'Ventas', p_descripcion: null, p_medio: 'efectivo', p_fecha: new Date().toISOString(), p_confirmar_dup: true }, {}); });
    ok((await su('select negocio from public.caja where monto = 7000'))[0].negocio === feria, 'lo anotado en Feria queda en Feria');
    // Sin internet en Feria → se cambia a la principal → al reintentar sube a Feria
    await p.context().setOffline(true); await p.evaluate(() => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }));
    await p.evaluate(async () => { window.__op = (await CFX_COLA.poner('registrar_caja', { p_id: crypto.randomUUID(), p_tipo: 'gasto', p_monto: 3000, p_categoria: 'Compras', p_descripcion: null, p_medio: 'efectivo', p_fecha: new Date().toISOString(), p_confirmar_dup: true }, {})).op_id; localStorage.setItem('op', window.__op); });
    await p.context().setOffline(false); await p.evaluate((u) => localStorage.removeItem('lc-billetera-' + u), uid);
    await p.reload(); await p.waitForTimeout(3000); await t.sinModales(p);
    ok(/Almac/.test(await titulo()) && !(await su('select 1 from public.caja where monto = 3000')).length, 'con la principal abierta, lo de Feria espera');
    await p.evaluate(() => CFX_COLA.reintentar(localStorage.getItem('op')));
    ok(((await su('select negocio from public.caja where monto = 3000'))[0] || {}).negocio === feria, 'al reintentar sube a Feria, no a la abierta');
    // Cambiar desde el título
    await p.click('#btnBilletera'); await p.waitForTimeout(700); await t.foto('g239-elegir'); ok(await t.anchoOk(p), 'ancho ok');
    await p.click('[data-bill="' + feria + '"] .fila-bill'); await p.waitForTimeout(3500); await t.sinModales(p);
    await ir('caja'); await t.foto('g239-caja'); ok(/Feria/.test(await titulo()) && /7\.000/.test(await texto()) && !/11\.000/.test(await texto()), 'cambiar de billetera cambia toda la app');
    for (const h of ['mas', 'cuenta', 'ajustes', 'clientes', 'reportes', 'plan', 'recurrentes', 'billeteras']) { t.errores.length = 0; await ir(h); const e = t.errores.filter((x) => !/net::|fonts|Failed to load/.test(x)); ok(!e.length && (await texto()).length > 20, '#' + h + ' en Feria' + (e.length ? ' ' + e[0] : '')); if (/mas|recurr|billet/.test(h)) await t.foto('g239-' + h); }
    // Base: plan heredado, aislamiento, otra cuenta, cuenta del CM = 1
    await su('update public.negocios set premium_hasta = now() + interval \'30 days\' where id = $1', [prin]);
    ok((await su('select privado.es_premium($1) p', [feria]))[0].p, 'el Pro de la principal vale en Feria');
    const b = await t.sim.crearUsuario('otro@x.cl', 'clave123'); await como(b.id, null, 'select public.aceptar_terminos()'); await como(b.id, null, "select public.crear_negocio('Otra','otro',true)");
    ok((await como(b.id, feria, 'select * from public.caja')).length === 0 && /No tienes una billetera/.test(await como(b.id, feria, "select public.registrar_caja(gen_random_uuid(), 'ingreso', 5, 'Ventas', null, 'efectivo', now(), true)")), '🔒 otra cuenta con la cabecera ajena no lee ni escribe');
    ok(/no encontrada/.test(await como(b.id, null, 'select public.billetera_archivar($1, true)', [feria])), '🔒 ni la archiva');
    ok((await su("select jsonb_array_length(public.cfx_cuentas_app('negocio','')) n"))[0].n === 2, 'en el CM cada cuenta sale 1 vez');
    // Archivar y volver
    await como(uid, null, 'select public.billetera_archivar($1, true)', [feria]);
    await p.goto(t.base + '/app/#caja'); await p.reload(); await p.waitForTimeout(4500); await t.sinModales(p);
    ok(/Almac/.test(await titulo()), 'archivada desde otro teléfono → vuelve a la principal');
    await como(uid, null, 'select public.billetera_archivar($1, false)', [feria]);
    ok((await como(uid, feria, 'select * from public.caja')).length === 2, 'al recuperarla están sus datos');
    // Borrar la cuenta se lleva todas; recuperar las devuelve
    await como(uid, null, "select public.borrar_mi_cuenta('Almacén Ana')");
    ok((await su("select count(*)::int n from public.negocios where dueno = $1 and estado = 'eliminado'", [uid]))[0].n === 2, 'borrar la cuenta marca todas');
    await como(uid, null, 'select public.recuperar_mi_cuenta()'); ok((await su("select count(*)::int n from public.negocios where dueno = $1 and estado = 'activo'", [uid]))[0].n === 2, 'recuperarla las devuelve');
  } catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' ')); }
  console.log(t.errores.slice(-5)); await t.cerrar(); console.log(f ? '✗ ' + f + ' falla(s)' : '✓ G239 bien'); process.exit(f ? 1 : 0);
})();
