// G226 3/6 · Código de Despega y Reservaki. Una verificación por error corregido, en el navegador: FALLAN con lo viejo.
// Lo lento o caído se simula cortando o demorando UNA función (frenar); lo demás va al Postgres local.
// Uso: node g226p3.js [grupo]   sin grupo corren todos, 4 a la vez, cada uno con su base (RAIZ=/carpeta/con/los/repos/viejos para comparar)
process.env.MOD = '1';  // todos los módulos encendidos
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS: PUL } = require('./pulido');
const H = (process.env.RAIZ || '/home/user') + '/', V = process.env.RAIZ ? 'v' : ''; let f = 0;
const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + (x instanceof Error ? x.stack : JSON.stringify(x === undefined ? null : x) || '').slice(0, 600))); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// Cada caso en lo suyo: si uno se cae, los demás siguen.
const caso = async (m, fn) => { try { const [c, x] = await fn(); ok(c, m, x); } catch (e) { ok(false, m, e); } };

async function preparar(repo, clave, grupo, opts) {
  const db = 'g226p3' + V + '_' + grupo; execSync(`${__dirname}/base.sh ${H}${repo} ${db}`, { stdio: 'ignore' });
  const t = await abrir(H + repo, db, opts); t.cuentas = await PUL[clave].cuentas(t); t.su = t.sim.su;
  // Una página con la sesión de esa cuenta (siempre el mismo equipo: así no salta el límite de equipos).
  t.entrar = async (mail, url, ms = 2500, antes, clave = 'clave123') => { const p = (await t.nuevo()).page; await p.addInitScript((e) => localStorage.setItem('cfx-equipo', e), 'equipo-de-prueba-' + mail.replace(/\W/g, '-')); await p.goto(t.base + '/legal.html'); await p.goto(t.base + '/'); await p.waitForFunction(() => window.CFX_NUBE_SB);
    await p.evaluate(async ([e, c]) => { const r = await window.CFX_NUBE_SB.auth.signInWithPassword({ email: e, password: c }); if (r.error) throw r.error; }, [mail, clave]); await p.goto(t.base + '/legal.html'); if (antes) await antes(p); await p.goto(t.base + url); await p.waitForTimeout(ms); await t.sinModales(p); return p; };
  t.sinRed = async (p) => { await p.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false })); await p.route(/supabase\.co/, (x) => x.abort('internetdisconnected')); };
  t.vencer = (p, k) => p.evaluate((c) => { const x = JSON.parse(localStorage.getItem(c)); x.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem(c, JSON.stringify(x)); }, k);
  t.uno = async (s, v) => Object.values((await t.su(s, v))[0] || {})[0];
  // frenar(página, 'función', 'corta' | 'falla' | ms): corta = sin conexión; falla = el servidor contesta con error; ms = llega tarde. Devuelve { n } con cuántas veces se llamó y .soltar().
  t.frenar = async (p, fn, que) => { const re = new RegExp('/rpc/' + fn + '(\\?|$)'), c = { n: 0, que };
    const h = async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); c.n++; const q = typeof c.que === 'function' ? c.que(c.n, r.request().postData() || '') : c.que;
      if (q === 'corta') return r.abort('internetdisconnected'); if (q === 'falla') return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"P0001","message":"Falla de prueba"}' }); if (q) await dormir(q); return r.fallback().catch(() => {}); };
    await p.route(re, h); c.soltar = () => p.unroute(re, h); return c; };
  return t;
}

// Lo que usan los grupos de Despega.
async function tienda(grupo) {
  const t = await preparar('despegapyme', 'despega', grupo), { su, uno } = t, n = await uno("select id from public.profiles where email = 'tienda@x.cl'");
  const pedido = async (est, min) => uno("insert into public.pedidos (negocio_id, invitado_nombre, invitado_tel, lineas, subtotal, total, entrega, estado, retenido_hasta, token) values ($1,'Ana','+56911112222','[{\"clave\":\"p2\",\"nombre\":\"Gorro\",\"cant\":1,\"precio\":9990,\"subtotal\":9990}]',9990,9990,'retiro',$2,now() + make_interval(mins => $3),left(replace(gen_random_uuid()::text,'-',''),24)) returning token", [n, est, min]);
  const toast = (p) => p.evaluate(() => { window.__avisos = []; const a = window.CFX_AVISO; window.CFX_AVISO = (m, ...r) => { window.__avisos.push(String(m)); return a && a(m, ...r); }; });
  return { t, su, uno, n, pedido, toast, entrar: t.entrar, abre: async () => (await t.nuevo()).page };
}
const fin = async (t) => { const E = t.errores.filter((m) => /\[página\]/.test(m)); ok(!E.length, '🧹 sin errores de código en las páginas', E); await t.cerrar(); };

async function publico() {
  const { t, su, n, uno, pedido, entrar, abre } = await tienda('publico');
  // ---------- Links públicos ----------
  await caso('🔗 /r/ sin señal: no dice "Pedido no encontrado" y se carga solo al volver', async () => {
    const p = await abre(), c = await t.frenar(p, 'ver_pedido', 'corta'), tk = await pedido('recibido', 30); await p.goto(t.base + '/r/?t=' + tk); await p.waitForTimeout(2500);
    const mal = await p.isVisible('#noExiste'); c.que = 0; await p.waitForTimeout(6000); const b = await p.isVisible('#ped'); await p.close(); return [!mal && b, { mal, b }]; });
  await caso('🔗 /r/ con el tiempo en 0: no consulta sin parar', async () => {
    const p = await abre(), c = await t.frenar(p, 'ver_pedido', 0), tk = await pedido('pagando', -1); await p.goto(t.base + '/r/?t=' + tk); await p.waitForTimeout(6000); const k = c.n; await p.close(); return [k <= 3, k]; });
  await caso('🛍️ /t/ sin señal: no dice "Tienda no encontrada" y se carga sola', async () => {
    const p = await abre(), c = await t.frenar(p, 'tienda_publica', 'corta'); await p.goto(t.base + '/t/?s=ana'); await p.waitForTimeout(2500);
    const mal = await p.isVisible('#noExiste'); c.que = 0; await p.waitForTimeout(6500); const b = await p.isVisible('#tienda'); await p.close(); return [!mal && b, { mal, b }]; });
  await caso('🛒 /t/ si los productos no llegan, el carrito guardado no se borra', async () => {
    const p = await abre(); await p.goto(t.base + '/t/?s=ana'); await p.waitForSelector('[data-add=p2]'); await p.click('[data-add=p2]'); await p.waitForTimeout(400);
    const c = await t.frenar(p, 'catalogo_publico', 'corta'); await p.goto(t.base + '/t/?s=ana'); await p.waitForTimeout(3000);
    const g = await p.evaluate(() => localStorage.getItem('pub:ana:carro')); c.que = 0; await p.waitForTimeout(6000); const v = await p.isVisible('[data-add=p2]'); await p.close(); return [/p2/.test(g) && v, { g, v }]; });

  await fin(t);
}

async function caja() {
  const { t, su, uno, n, toast, entrar } = await tienda('caja');
  const P = async (k) => (await su('select nombre, stock, precio::int from public.catalog_items where owner_id = $1 and client_key = $2', [n, k]))[0];
  let p = await entrar('tienda@x.cl', '/apps/caja/'); await toast(p);
  const tab = (v) => p.evaluate((x) => document.querySelector('nav.tabs button[data-v="' + x + '"]').click(), v);
  const avisos = () => p.evaluate(() => window.__avisos.join(' | '));
  const editar = async (k) => { await p.evaluate((x) => { document.querySelector('[data-a=edit][data-id="' + x + '"]') || document.querySelectorAll('[data-a=grupo]').forEach((g) => g.click()); }, k); await p.waitForTimeout(300); await p.evaluate((x) => document.querySelector('[data-a=edit][data-id="' + x + '"]').click(), k); await p.waitForTimeout(700); };
  const guardar = (veces = 1) => p.evaluate((v) => { for (let i = 0; i < v; i++) document.getElementById('bGuardarProd').click(); }, veces);
  await tab('productos'); await p.waitForTimeout(500);
  await caso('📦 Guardar producto con dos toques: se crea una vez', async () => {
    await p.evaluate(() => { document.getElementById('p-nombre').value = 'Bufanda doble'; document.getElementById('p-precio').value = '5000'; }); await guardar(2); await p.waitForTimeout(2500);
    const k = await uno("select count(*)::int from public.catalog_items where nombre = 'Bufanda doble'"); return [k === 1, k]; });
  await caso('📦 editar el nombre no pisa el stock que se vendió mientras tanto', async () => {
    await su("update public.catalog_items set stock = 5 where owner_id = $1 and client_key = 'p2'", [n]); await p.reload(); await p.waitForTimeout(3000); await t.sinModales(p); await toast(p); await tab('productos'); await p.waitForTimeout(400);
    await editar('p2'); await su("update public.catalog_items set stock = 3 where owner_id = $1 and client_key = 'p2'", [n]); await p.fill('#p-nombre', 'Gorro nuevo'); await guardar(); await p.waitForTimeout(2500);
    const x = await P('p2'); await editar('p2'); await p.fill('#p-stock', '9'); await guardar(); await p.waitForTimeout(2500); const y = await P('p2'); return [x.stock === 3 && x.nombre === 'Gorro nuevo' && y.stock === 9, [x, y]]; });
  await caso('📦 sin señal al guardar: avisa que la tienda no se actualizó', async () => {
    const c = await t.frenar(p, 'catalog_upsert', 'corta'); await editar('p2'); await p.fill('#p-precio', '7000'); await p.evaluate(() => { window.__avisos = []; }); await guardar(); await p.waitForTimeout(1500);
    const a = await avisos(); await c.soltar(); await guardar(); await p.waitForTimeout(2000); const x = await P('p2'); return [/no se actualizó/.test(a) && !/Producto guardado/.test(a) && x.precio === 7000, [a, x]]; });
  await caso('📦 sin señal al borrar: no desaparece de la Caja si sigue en la tienda', async () => {
    const c = await t.frenar(p, 'catalog_delete', 'corta'); await p.evaluate(() => { document.querySelector('[data-a=edit][data-id=p2]') || document.querySelectorAll('[data-a=grupo]').forEach((g) => g.click()); }); await p.evaluate(() => document.querySelector('[data-a=del][data-id=p2]').click()); await p.waitForTimeout(1200);
    const esta = await p.evaluate(() => Object.keys(localStorage).some((k) => /:productos$/.test(k) && /"id":"p2"/.test(localStorage.getItem(k)))); await c.soltar(); return [esta && !!(await P('p2')), esta]; });
  await caso('📦 "Publicar todos" sube también el stock', async () => {
    await p.evaluate(() => { document.getElementById('bCancelarProd').click(); document.getElementById('p-nombre').value = 'Guantes con stock'; document.getElementById('p-precio').value = '4000'; document.getElementById('p-stock').value = '6'; document.getElementById('p-pub').checked = false; }); await guardar(); await p.waitForTimeout(1200);
    await p.evaluate(() => document.getElementById('bPublicarTodos').click()); await p.waitForTimeout(2000); const s = await uno("select stock from public.catalog_items where nombre = 'Guantes con stock'"); return [s === 6, s]; });
  await caso('🎁 Cobrar dos veces con gift card: descuenta el saldo una vez', async () => {
    await su("insert into public.cfx_giftcards (negocio, codigo, monto, saldo, vence) values ($1, 'GCAA112233', 50000, 50000, current_date + 90)", [n]); await p.evaluate(() => { window.CFX_DIALOGO.pedir = async () => 'GCAA112233'; });
    await tab('vender'); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('oNombre') && (document.getElementById('oNombre').value = 'Venta GC')); await p.evaluate(() => { document.getElementById('oPrecio').value = '10000'; document.getElementById('bOtroAgregar').click(); }); await p.waitForTimeout(300);
    await t.frenar(p, 'giftcard_canjear', 300); await p.evaluate(() => { document.querySelector('#pago [data-m=giftcard]').click(); const b = document.getElementById('bCobrar'); b.click(); b.click(); }); await p.waitForTimeout(2500);
    const s = await uno("select saldo::int from public.cfx_giftcards where codigo = 'GCAA112233'"); return [s === 40000, s]; });
  await caso('📅 reporte del día en que cambia la hora: cuenta la venta de las 23:30', async () => {
    const r = await p.evaluate(async () => { const k = Object.keys(localStorage).find((x) => /^caja:.*:ventas$/.test(x)); const v = JSON.parse(localStorage.getItem(k)); v.unshift({ id: 'dst1', t: new Date(2026, 3, 5).getTime() - 18e5, medio: 'efectivo', items: [{ id: 'x', nombre: 'De noche', precio: 777, cant: 1 }] });
      localStorage.setItem(k, JSON.stringify(v)); return new Date(2026, 3, 5).getTime() - new Date(2026, 3, 4).getTime(); });
    await p.reload(); await p.waitForTimeout(3000); await t.sinModales(p); await tab('reporte'); await p.waitForTimeout(500);
    // el día de 25 horas en Chile es el sábado 4 de abril de 2026 (a las 24:00 vuelve a las 23:00)
    const x = await p.evaluate(() => { const d = document.getElementById('r-dia'), v = []; const k = Object.keys(localStorage).find((y) => /^caja:.*:ventas$/.test(y)); d.value = '2026-04-04'; d.onchange(); v.push(document.getElementById('r-lista').innerText); return v; });
    return [r === 25 * 36e5 && /De noche/.test(x[0]), [r / 36e5, x]]; });
  await p.close();

  await fin(t);
}

async function gestion() {
  const { t, su, uno, n, pedido, entrar } = await tienda('gestion');
  await caso('🏬 Mover a una sucursal con dos toques: se mueve una vez', async () => {
    await su("update public.catalog_items set stock = 10 where owner_id = $1 and client_key = 'p4'", [n]); const bo = await uno("insert into public.bodegas (negocio_id, nombre) values ($1, 'Centro') returning id", [n]); await su("insert into public.bodegas (negocio_id, nombre, principal) values ($1, 'Matriz', true)", [n]);
    const q = await entrar('tienda@x.cl', '/#sucursales'); await q.waitForSelector('#gxMp', { state: 'attached', timeout: 8000 });
    await q.evaluate((b) => { document.getElementById('gxMp').value = 'p4'; document.getElementById('gxMa').value = b; document.getElementById('gxMc').value = '2'; const x = document.querySelector('[data-gx=mover]'); x.click(); x.click(); }, bo); await q.waitForTimeout(2500);
    const s = await uno("select sum(cant)::int from public.stock_bodega where clave = 'p4'"); await q.close(); return [s === 2, s]; });

  // ---------- Pedidos ----------
  await caso('🧾 Pedidos: la respuesta atrasada de otra bandeja no se pinta en esta', async () => {
    await pedido('recibido', 30); const q = await entrar('tienda@x.cl', '/apps/pedidos/'); await t.frenar(q, 'pedidos_tienda', (k, d) => (/historial/.test(d) ? 1500 : 0));
    await q.evaluate(() => { document.querySelector('#filtros [data-f=historial]').click(); setTimeout(() => document.querySelector('#filtros [data-f=activos]').click(), 200); }); await q.waitForTimeout(3500);
    const k = await q.locator('#lista [data-ped]').count(); await q.close(); return [k >= 1, k]; });
  await caso('💬 Pedidos: lo que escribes en el chat no se borra al refrescarse la lista', async () => {
    const q = await entrar('tienda@x.cl', '/apps/pedidos/'); await q.click('#filtros [data-f=activos]'); await q.waitForTimeout(1500); await q.locator('[data-hilo]').first().click(); await q.waitForSelector('[data-hilo-de] textarea');
    await q.fill('[data-hilo-de] textarea', 'Hola, tu pedido'); await q.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await q.waitForTimeout(2000);
    const v = await q.evaluate(() => { const x = document.querySelector('[data-hilo-de]:not(.hidden) textarea'); return x && x.value; }); await q.close(); return [v === 'Hola, tu pedido', v]; });
  await caso('🎟️ guardar la tarjeta de sellos no devuelve los datos de pago viejos', async () => {
    await su("update public.profiles set datos_pago = 'Banco Viejo' where id = $1", [n]); const q = await entrar('tienda@x.cl', '/apps/pedidos/?v=cupones'); await q.waitForTimeout(1000); await su("update public.profiles set datos_pago = 'Banco Nuevo' where id = $1", [n]);
    await q.evaluate(() => { document.getElementById('tSellos').value = '8'; document.getElementById('bSellos').click(); }); await q.waitForTimeout(1800); const r = (await su('select datos_pago, (select meta from public.cfx_sellos_cfg where owner_id = id) as sellos_meta from public.profiles where id = $1', [n]))[0]; await q.close(); return [r.datos_pago === 'Banco Nuevo' && r.sellos_meta === 8, r]; });
  await caso('🏪 guardar Mi tienda no devuelve la tarjeta de sellos vieja', async () => {
    const q = await entrar('tienda@x.cl', '/#tienda'); await q.waitForTimeout(800); await su('insert into public.cfx_sellos_cfg (owner_id, meta) values ($1, 5) on conflict (owner_id) do update set meta = 5', [n]); await q.evaluate(() => { document.getElementById('tPago').value = 'Banco Guardado'; document.getElementById('bTienda').click(); }); await q.waitForTimeout(3000);
    const r = await uno('select meta from public.cfx_sellos_cfg where owner_id = $1', [n]), g = await uno('select datos_pago from public.profiles where id = $1', [n]); await q.close(); return [r === 5 && /Guardado/.test(g), [r, g]]; });

  // ---------- Mensajes ----------
  await caso('💬 Mensajes: abrir otro chat rápido no muestra los mensajes del anterior', async () => {
    const c1 = await uno("select id from public.profiles where email = 'cli@x.cl'"); await su("insert into public.user_invites (email, nombre, role, negocio_id) values ('cli2@x.cl','Segundo','client',$1)", [n]); const c2 = (await t.sim.crearUsuario('cli2@x.cl', 'clave123')).id; await su('update public.profiles set terms_at = now()');
    for (const [c, x] of [[c1, 'Soy el primero'], [c2, 'Soy el segundo']]) await su("select public.cfx_msg_enviar($2, $3) from (select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', json_build_object('sub', $1::text, 'role', 'authenticated')::text, true)) z", [c, n, x]);
    const q = await entrar('tienda@x.cl', '/apps/mensajes/'); await t.frenar(q, 'cfx_msg_hilo', (k, d) => (d.includes(c1) ? 1500 : 0));
    await q.evaluate(([a, b]) => { document.querySelector('.conv[data-id="' + a + '"]').click(); setTimeout(() => document.querySelector('.conv[data-id="' + b + '"]').click(), 200); }, [c1, c2]); await q.waitForTimeout(3000);
    const m = await q.innerText('#msgs'); await q.close(); return [/segundo/.test(m) && !/primero/.test(m), m]; });

  // ---------- Diseños ----------
  await caso('📣 sin señal, una campaña programada no se borra solo del celular (se enviaría igual)', async () => {
    const q = await entrar('tienda@x.cl', '/apps/fichas/'); await q.evaluate((id) => { const k = 'fichas:' + id + ':'; const g = Object.keys(localStorage).find((x) => /:fichas$/.test(x)) || k + 'fichas'; localStorage.setItem(g.replace(/fichas$/, 'campanas'), JSON.stringify([{ id: 'k1', nombre: 'Navidad', fichaId: 'f1', tag: '', msg: 'x', fecha: Date.now() + 864e5, enviados: [], canales: ['push'], notifId: '00000000-0000-0000-0000-000000000001' }])); localStorage.setItem(g, JSON.stringify([{ id: 'f1', titulo: 'Oferta', plantilla: 'oferta', precio: '1000', pubAt: Date.now() + 1e6, fecha: 1, thumb: 'x' }])); }, n);
    await q.reload(); await q.waitForTimeout(3000); await t.sinModales(q); await t.frenar(q, 'cancel_notification', 'corta'); await q.evaluate(() => document.querySelector('nav.tabs button[data-v=campanas]').click()); await q.waitForTimeout(600); const h = await q.evaluate(() => { const b = document.querySelector('#campanas [data-a=del]'); if (b) b.click(); return !!b; }); await q.waitForTimeout(1200);
    const s = await q.evaluate(() => Object.keys(localStorage).some((k) => /:campanas$/.test(k) && /k1/.test(localStorage.getItem(k)))); await q.close(); return [h && s, { h, s }]; });

  // ---------- Sesión ----------
  await caso('📴 sin internet y con la sesión de más de 1 hora: la app abre y dice que no hay conexión', async () => {
    const q = await entrar('tienda@x.cl', '/apps/pedidos/'); await t.vencer(q, 'cfx-auth'); await t.sinRed(q); await q.reload(); await q.waitForTimeout(3000);
    const r = await q.evaluate(() => [location.pathname, /Sin conexión con el servidor/.test(document.getElementById('lista').innerText), !!localStorage.getItem('cfx:cuenta')]); await q.close(); return [r[0] === '/apps/pedidos/' && r[1] && r[2], r]; });
  await caso('💎 cambiar el nombre en el perfil y quedar sin internet: la cuenta PRO sigue PRO', async () => {
    await su("update public.profiles set plan = 'pro', pro_until = now() + interval '30 days' where id = $1", [n]); const q = await entrar('tienda@x.cl', '/apps/pedidos/'); const a = await q.evaluate(() => Cuenta.account.is_pro); await q.evaluate(() => CFX_PERFIL_APP.guardar({ nombre: 'Ana Tienda', icono: '' }));
    await t.sinRed(q); await q.reload(); await q.waitForTimeout(2500); const r = await q.evaluate(() => Cuenta.account && Cuenta.account.is_pro); await q.close(); return [a && r, [a, r]]; });
  await fin(t);
}

// ---------- Reservaki ----------
async function reservas(grupo) {
  const t = await preparar('reservaki', 'reservaki', grupo), { su, uno } = t; const id = (m) => uno('select id from public.profiles where email = $1', [m]);
  await su("insert into public.servicios (barberia_id, nombre, precio, duracion) select id, 'Corte', 10000, 30 from public.barberias where not exists (select 1 from public.servicios)");
  const bar = (await su('select id, owner_id from public.barberias limit 1'))[0], serv = await uno("select id from public.servicios where nombre = 'Corte' limit 1"), barbero = await id('barbero@x.cl');
  // Una hora para dentro de d días a las h, esperando el abono (vence en s segundos).
  const hora = (d, h, s, cli) => su(`insert into public.reservas (barberia_id, barbero_id, cliente_id, cliente_nombre, cliente_tel, inicio, fin, servicios, total, abono, estado, expira_at, token)
    values ($1, $2, $3, 'Inés Invitada', '+56955556666', (current_date + $4::int + $5::int * interval '1 hour') at time zone 'America/Santiago', (current_date + $4::int + $5::int * interval '1 hour' + interval '30 min') at time zone 'America/Santiago',
    '[{"nombre":"Corte","precio":10000,"duracion":30}]', 10000, 4000, 'esperando_abono', now() + make_interval(secs => $6), replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) returning id, token`, [bar.id, barbero, cli || null, d, h, s]).then((x) => x[0]);
  const avisos = (p) => p.evaluate(() => { window.__avisos = []; const a = window.CFX_AVISO; window.CFX_AVISO = (m, ...r) => { window.__avisos.push(String(m)); return a && a(m, ...r); }; });
  const dijo = (p) => p.evaluate(() => window.__avisos.join(' | '));
  return { t, su, uno, id, bar, serv, barbero, hora, avisos, dijo, entrar: t.entrar, abre: async (cada20) => { const p = (await t.nuevo()).page; if (cada20) await p.addInitScript((n) => { const S = window.setInterval; window.setInterval = (f, m, ...a) => S(f, m === 20000 ? n : m, ...a); }, cada20); return p; } };
}
const FOTO = { name: 'c.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };

async function links() {
  const { t, hora, abre } = await reservas('links');
  await caso('🔗 /b/ sin señal: avisa y se carga sola al volver', async () => {
    const p = await abre(), c = await t.frenar(p, 'vista_publica', 'corta'); await p.goto(t.base + '/b/?b=hermanos'); await p.waitForTimeout(2000); c.que = 0; await p.waitForTimeout(6500); const b = await p.locator('.serv').count(); await p.close(); return [b > 0, b]; });
  await caso('📅 /b/ si no llegan las horas tomadas, no las muestra como libres; al volver salen solas', async () => {
    const p = await abre(), c = await t.frenar(p, 'ocupacion_publica', 'corta'); await p.goto(t.base + '/b/?b=hermanos'); await p.waitForSelector('#slots'); await p.waitForTimeout(800); await p.evaluate(() => { const d = document.querySelectorAll('#tira .dia')[2]; if (d) d.click(); }); await p.waitForTimeout(300);
    const antes = await p.locator('.slot.libre').count(); c.que = 0; await p.waitForTimeout(6000); await p.evaluate(() => document.querySelectorAll('#tira .dia')[2].click()); await p.waitForTimeout(300); const d = await p.locator('.slot.libre').count(); await p.close(); return [antes === 0 && d > 0, [antes, d]]; });
  await caso('🔗 /r/ sin señal: avisa y la reserva se carga sola al volver', async () => {
    const r = await hora(3, 11, 3000), p = await abre(), c = await t.frenar(p, 'reserva_mp_revisar', 'corta'); await p.goto(t.base + '/r/?t=' + r.token); await p.waitForTimeout(2000); c.que = 0; await p.waitForTimeout(6500); const b = await p.locator('[data-foto]').count(); await p.close(); return [b === 1, b]; });
  await caso('🏦 /r/ los datos de transferencia no se cierran solos al actualizarse', async () => {
    const r = await hora(3, 12, 3000), p = await abre(1500), c = await t.frenar(p, 'reserva_mp_revisar', 0); await p.goto(t.base + '/r/?t=' + r.token); await p.click('[data-tr]'); const n = c.n; await p.waitForTimeout(4000);
    const v = await p.isVisible('[data-trd]'); await p.close(); return [v && c.n > n, [v, n, c.n]]; });
  await caso('🧾 /r/ si se corta al enviar el comprobante, la foto elegida sigue ahí y se puede reenviar', async () => {
    const r = await hora(3, 13, 3000), p = await abre(1500), c = await t.frenar(p, 'reserva_comprobante', 'corta'); await p.goto(t.base + '/r/?t=' + r.token); await p.waitForSelector('[data-foto]');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-foto]')]); await fc.setFiles(FOTO); await p.waitForSelector('[data-enviar]:not([disabled])'); const m = await t.frenar(p, 'reserva_mp_revisar', 'corta');
    await p.click('[data-enviar]'); await p.waitForTimeout(3500); const v = await p.isVisible('[data-prev]'); c.que = m.que = 0; if (v) await p.click('[data-enviar]'); await p.waitForTimeout(1800); const e = await t.uno('select estado from public.reservas where id = $1', [r.id]); await p.close(); return [v && e !== 'esperando_abono', [v, e]]; });
  await fin(t);
}

async function clientes() {
  const { t, su, uno, id, hora, serv, barbero, bar, avisos, dijo, entrar } = await reservas('clientes'), cli = await id('cli@x.cl');
  await caso('📴 app del cliente: si no llegan sus horas, no dice que no tiene', async () => {
    const p = await entrar('cli@x.cl', '/cliente/#horas', 2500, (q) => t.frenar(q, 'mis_horas', 'corta')); const x = await p.innerText('#v-horas'); await p.close(); return [!/No tienes horas/.test(x) && /No pudimos/.test(x), x]; });
  await caso('📴 app del cliente: si el negocio no cargó al abrir, Agendar lo vuelve a pedir', async () => {
    const p = await entrar('cli@x.cl', '/cliente/', 2500, (q) => t.frenar(q, 'ver_barberia', (n) => (n === 1 ? 'corta' : 0))); await p.evaluate(() => { location.hash = 'agendar'; }); await p.waitForTimeout(1800); const k = await p.locator('#v-agendar .serv').count(); await p.close(); return [k > 0, k]; });
  await caso('💳 la hora quedó reservada y la agenda no refresca: igual se abre el pago del abono', async () => {
    const p = await entrar('cli@x.cl', '/cliente/#agendar'), c = await t.frenar(p, 'ocupacion', 0); await p.evaluate((x) => document.querySelector('.serv[data-s="' + x + '"]') ? document.querySelector('.serv[data-s="' + x + '"]').click() : document.querySelector('.serv').click(), serv); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelectorAll('#tira .dia')[1].click()); await p.waitForTimeout(300); await p.locator('.slot.libre').first().click(); await p.waitForSelector('.sheet [data-ok]'); c.que = 'falla'; await p.click('.sheet [data-ok]'); await p.waitForTimeout(2500);
    const v = await p.locator('.sheet [data-listo]').count(), n = await uno('select count(*)::int from public.reservas where cliente_id = $1', [cli]); await p.close(); await su('delete from public.reservas where cliente_id = $1', [cli]); return [v === 1 && n === 1, [v, n]]; });
  await caso('💬 al vencer una hora sin abonar no se borra el mensaje que estás escribiendo', async () => {
    await hora(4, 11, 7, cli); const p = await entrar('cli@x.cl', '/cliente/#inicio', 1500); await p.evaluate((b) => { location.hash = 'chat?con=' + b; }, barbero); await p.waitForSelector('[data-txt]'); await p.fill('[data-txt]', 'Hola, quería preguntar'); await p.waitForTimeout(9500);
    const v = await p.evaluate(() => { const x = document.querySelector('[data-txt]'); return x && x.value; }); await p.close(); return [v === 'Hola, quería preguntar', v]; });
  await caso('🚫 bloquear un contacto y que falle: lo dice', async () => {
    const p = await entrar('cli@x.cl', '/cliente/#chat?con=' + barbero); await avisos(p); await t.frenar(p, '(cfx_op|bloquear_contacto)', 'falla'); await p.click('[data-menu]'); await p.click('.sheet [data-b]'); await p.waitForTimeout(1200); const a = await dijo(p); await p.close(); return [/Falla de prueba/.test(a) && !/Bloqueado/.test(a), a]; });
  await caso('💬 chat del equipo: abrir otro chat rápido no muestra los mensajes del anterior', async () => {
    await su("select public.preparar_invitacion($1, 'cli2@x.cl', 'Segundo', 'client', '+56944444444', null)", [bar.owner_id]); const c2 = (await t.sim.crearUsuario('cli2@x.cl', 'clave123')).id; await su('update public.profiles set terms_at = now()').catch(() => {});
    for (const [c, x] of [[cli, 'Soy el primero'], [c2, 'Soy el segundo']]) await su("select public.enviar_mensaje($2, $3) from (select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', json_build_object('sub', $1::text, 'role', 'authenticated')::text, true)) z", [c, bar.owner_id, x]);
    const p = await entrar('dueno@x.cl', '/equipo/#chat'); await t.frenar(p, 'chat_mensajes', (n, d) => (d.includes(cli) ? 1500 : 0)); await p.evaluate(([a, b]) => { Chat.abrir(a, { nombre: 'A' }); setTimeout(() => Chat.abrir(b, { nombre: 'B' }), 200); }, [cli, c2]); await p.waitForTimeout(3000);
    const m = await p.innerText('[data-msgs]'); await p.close(); return [/segundo/.test(m) && !/primero/.test(m), m]; });
  await fin(t);
}

async function equipo() {
  const { t, su, uno, bar, avisos, dijo, entrar } = await reservas('equipo');
  await caso('📴 sin internet y con la sesión de más de 1 hora: la app abre con lo guardado', async () => {
    const p = await entrar('dueno@x.cl', '/equipo/'); await t.vencer(p, 'barb-auth'); await t.sinRed(p); await p.reload(); await p.waitForTimeout(3500); const x = await p.evaluate(() => document.body.innerText); await p.close(); return [/Hola, /.test(x), x.slice(0, 200)]; });
  await caso('🔒 con la sesión anulada de verdad (con internet) sí pide entrar de nuevo', async () => {
    const p = await entrar('dueno@x.cl', '/equipo/'); await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('barb-auth')); x.refresh_token = 'no-sirve'; x.expires_at = 1; localStorage.setItem('barb-auth', JSON.stringify(x)); }); await p.route(/auth\/v1\/token/, (r) => r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"error_code":"refresh_token_not_found","msg":"Invalid Refresh Token"}' }));
    await p.reload(); await p.waitForTimeout(3500); const u = new URL(p.url()).pathname, c = await p.evaluate(() => localStorage.getItem('barb:cuenta')); await p.close(); return [u === '/' && (!c || c === 'null'), [u, c]]; });
  await su("insert into public.caja (barberia_id, barbero_id, servicio, monto) values ($1, $2, 'Corte de prueba', 10000)", [bar.id, bar.owner_id]);
  const movimiento = async (p) => { await p.locator('#cajaZona [data-k]').first().click(); await p.waitForSelector('.sheet [data-del]'); };
  await caso('🧾 Boleta SII desde un movimiento de la caja: sale', async () => {
    const p = await entrar('dueno@x.cl', '/equipo/#caja', 3500); await p.evaluate(() => { window.__b = 0; window.CFX_BOLETA = { estado: () => new Promise((si) => setTimeout(() => si({ conectado: true }), 60)), emitir: async () => { window.__b++; return { ok: true, folio: 77 }; } }; }); await movimiento(p); await p.click('.sheet [data-bolsii]'); await p.waitForTimeout(800);
    const r = await p.evaluate(() => [window.__b, document.querySelector('.sheet [data-bolsii]').innerText, document.querySelector('.sheet [data-bolsii]').disabled]); await p.close(); return [r[0] === 1 && /77/.test(r[1]) && !r[2], r]; });
  await caso('🗑️ borrar un movimiento y que falle: lo dice', async () => {
    const p = await entrar('dueno@x.cl', '/equipo/#caja', 3500); await avisos(p); await t.frenar(p, '(cfx_op|borrar_corte)', 'falla'); await movimiento(p); await p.click('.sheet [data-del]'); await p.click('.sheet [data-si]'); await p.waitForTimeout(1200); const a = await dijo(p); await p.close(); return [/Falla de prueba/.test(a), a]; });
  await caso('🔎 abrir una hora y que falle la conexión: dice por qué (no "No se encontró la hora")', async () => {
    const p = await entrar('dueno@x.cl', '/equipo/'); await avisos(p); await t.frenar(p, 'ocupacion', (n, d) => (/p_desde/.test(d) ? 'falla' : 0)); await p.evaluate(() => { location.hash = 'agenda?r=00000000-0000-0000-0000-000000000009'; }); await p.waitForTimeout(1800); const a = await dijo(p); await p.close(); return [/Falla de prueba/.test(a) && !/No se encontró/.test(a), a]; });
  await caso('🛍️ editar un producto no pisa el stock que se vendió mientras tanto', async () => {
    const x = await uno("insert into public.bar_productos (barberia_id, nombre, precio, stock) values ($1, 'Pomada', 5000, 8) returning id", [bar.id]); const p = await entrar('dueno@x.cl', '/equipo/#productos', 3500); await p.evaluate((i) => document.querySelector('#prZona [data-e="' + i + '"]').click(), x); await p.waitForSelector('.sheet [data-p]');
    await su('update public.bar_productos set stock = 5 where id = $1', [x]); await p.fill('.sheet [data-p]', '6000'); await p.click('.sheet [data-ok]'); await p.waitForTimeout(1500); const a = (await su('select precio, stock from public.bar_productos where id = $1', [x]))[0];
    await p.evaluate((i) => document.querySelector('#prZona [data-e="' + i + '"]').click(), x); await p.waitForSelector('.sheet [data-s]'); await p.fill('.sheet [data-s]', '20'); await p.click('.sheet [data-ok]'); await p.waitForTimeout(1500); const b = await uno('select stock from public.bar_productos where id = $1', [x]); await p.close(); return [a.stock === 5 && a.precio === 6000 && b === 20, [a, b]]; });
  await caso('🛡️ panel del socio: suspender una cuenta y que falle: lo dice', async () => {
    await su("select public.preparar_invitacion($1, 'socio@x.cl', 'Socio', 'client', '+56933333333', null)", [bar.owner_id]); const so = (await t.sim.crearUsuario('socio@x.cl', 'clave123')).id;
    await su("update public.profiles set role = 'socio', barberia_id = null, permisos = '{\"cuentas\":true}' where id = $1", [so]); const p = await entrar('socio@x.cl', '/admin/#usuarios', 3000); await avisos(p); await p.waitForSelector('[data-u]', { state: 'attached' }); await p.evaluate(() => document.querySelector('[data-u]').click()); await p.waitForSelector('.sheet [data-sus]');
    await t.frenar(p, 'admin_suspender', 'falla'); await p.click('.sheet [data-sus]'); await p.waitForTimeout(1200); const d = await dijo(p); await p.close(); return [/Falla de prueba/.test(d), d]; });
  await fin(t);
}

const APPS = { publico, caja, gestion, links, clientes, equipo };
(async () => {
  const g = process.argv[2];
  if (g) { console.log('— ' + g); try { await APPS[g](); } catch (e) { ok(false, g, e); } }
  else { const cola = Object.keys(APPS), uno = () => new Promise((fin) => { const x = cola.shift(); if (!x) return fin(); require('child_process').execFile(process.execPath, [__filename, x], { maxBuffer: 1e8 }, (e, o) => { if (e) f++; process.stdout.write(o); fin(uno()); }); }); await Promise.all([uno(), uno(), uno(), uno()]); }
  console.log(f ? '❌ ' + (g ? f + ' fallas' : 'hay fallas') : '✅ G226 p3'); process.exit(f ? 1 : 0);
})();
