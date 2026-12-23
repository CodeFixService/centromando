// G226 4/6 · Código de BiciTaller y Billetera. Una verificación por error corregido, en el navegador: FALLAN con lo viejo.
// Lo lento o caído se simula cortando o demorando UNA función (frenar); lo demás va al Postgres local.
// Uso: node g226p4.js [grupo]   sin grupo corren todos, 4 a la vez, cada uno con su base (RAIZ=/carpeta/con/los/repos/viejos para comparar)
process.env.MOD = '1';  // todos los módulos encendidos
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS: PUL } = require('./pulido');
const H = (process.env.RAIZ || '/home/user') + '/', V = process.env.RAIZ ? 'v' : ''; let f = 0;
const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + (x instanceof Error ? x.stack : JSON.stringify(x === undefined ? null : x) || '').slice(0, 600))); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// Cada caso en lo suyo: si uno se cae, los demás siguen.
const caso = async (m, fn) => { try { const [c, x] = await fn(); ok(c, m, x); } catch (e) { ok(false, m, e); } };

async function preparar(repo, clave, grupo, opts) {
  const db = 'g226p4' + V + '_' + grupo; execSync(`${__dirname}/base.sh ${H}${repo} ${db}`, { stdio: 'ignore' });
  const t = await abrir(H + repo, db, opts); t.cuentas = await PUL[clave].cuentas(t); t.su = t.sim.su; t.page.context().setDefaultTimeout(9000);
  // Una página con la sesión de esa cuenta (siempre el mismo equipo: así no salta el límite de equipos).
  t.entrar = async (mail, url, ms = 2500, antes, clave = 'clave123') => { const p = (await t.nuevo()).page; await p.addInitScript((e) => localStorage.setItem('cfx-equipo', e), 'equipo-de-prueba-' + mail.replace(/\W/g, '-')); await p.goto(t.base + '/legal.html'); await p.goto(t.base + '/'); await p.waitForFunction(() => window.CFX_NUBE_SB || (window.LC && LC.sb));
    await p.evaluate(async ([e, c]) => { const r = await (window.CFX_NUBE_SB || LC.sb).auth.signInWithPassword({ email: e, password: c }); if (r.error) throw r.error; }, [mail, clave]); await p.goto(t.base + '/legal.html'); if (antes) await antes(p); await p.goto(t.base + url); await p.waitForTimeout(ms); await t.sinModales(p); return p; };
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

const fin = async (t) => { const E = t.errores.filter((m) => /\[página\]/.test(m)); ok(!E.length, '🧹 sin errores de código en las páginas', E); await t.cerrar(); };
const avisos = (p) => p.evaluate(() => { window.__avisos = []; const a = window.CFX_AVISO; window.CFX_AVISO = (m, ...r) => { window.__avisos.push(String(m)); return a && a(m, ...r); }; });
const dijo = (p) => p.evaluate(() => window.__avisos.join(' | '));
const FOTO = { name: 'c.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
// Se queda sin señal sin recargar la página (y vuelve con false).
const corte = async (p, si) => { await p.evaluate((x) => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !x }); }, si); if (si) await p.route(/supabase\.co/, (x) => x.abort('internetdisconnected')); else await p.unroute(/supabase\.co/); };

// ---------- BiciTaller ----------
async function taller(grupo) {
  const t = await preparar('bicitaller', 'bicitaller', grupo), { su, uno } = t;
  const T = await uno('select id from public.talleres limit 1'), dueno = await uno('select owner_id from public.talleres limit 1');
  await su("update public.cfx_modulos_registro set prendido = true").catch(() => {});
  await su("delete from public.links_pago where taller_id = $1", [T]); await su("insert into public.links_pago (taller_id, tipo, slot, monto, url, activo) values ($1, 'abono', 1, 5000, 'https://mpago.la/x', true)", [T]);
  const orden = async (nombre, estado = 'recibida', dias = 0, items = []) => (await su(`insert into public.reservas (taller_id, servicio_nombre, precio, fecha, hora, hora_fin, nombre, telefono, tel_norm, bici, origen, estado, abono_estado, items, total)
    values ($1, 'Mantención', 10000, (now() at time zone 'America/Santiago')::date + $4::int, '10:00', '11:00', $2, '+56911112222', '56911112222', 'Trek', 'taller', $3, 'sin_abono', $5, 0) returning id, token`, [T, nombre, estado, dias, JSON.stringify(items)]))[0];
  return { t, su, uno, T, dueno, orden, entrar: t.entrar, abre: async () => (await t.nuevo()).page };
}

async function bt_links() {
  const { t, su, uno, T, orden, abre } = await taller('bt_links');
  for (const [n, url, fn, listo] of [['/t/', '/t/?s=' + t.slug, 'taller_publico', '[data-s]'], ['/r/', '/r/?t=' + (await orden('Ana Links')).token, 'reserva_mp_revisar', '#cCalif, #orden:not(.hidden), main b'], ['/d/', '/d/', 'directorio', '#lista a, #lista .muted, #lista .empty']])
    await caso('🔗 ' + n + ' sin señal al abrir: avisa y se carga sola al volver', async () => {
      const p = await abre(), c = await t.frenar(p, fn, 'corta'); await p.goto(t.base + url); await p.waitForTimeout(2500); const k = c.n; c.que = 0; await p.waitForTimeout(6000);
      const b = await p.locator(listo).count(); const re = c.n > k; await p.close(); return [re && b > 0, { k, n: c.n, b }]; });
  const horas = (p, f) => p.route(/\/rpc\/horas_libres/, async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); const b = JSON.parse(r.request().postData()); const [ms, l] = f(b.p_fecha); await dormir(ms); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(l) }).catch(() => {}); });
  await caso('📅 /t/: las horas atrasadas de otro día no se muestran en el día elegido', async () => {
    const p = await abre(); await p.goto(t.base + '/t/?s=' + t.slug); await p.waitForSelector('[data-s=""]'); let primero = '';
    await horas(p, (f) => { primero = primero || f; return f === primero ? [1500, ['08:08']] : [0, ['09:09']]; });
    await p.click('[data-s=""]'); await p.waitForSelector('#dias button:not([disabled])'); await p.waitForTimeout(300); const d = p.locator('#dias button:not([disabled])'); await d.nth(1).click(); await p.waitForTimeout(150); await d.nth(2).click(); await p.waitForTimeout(2500);
    const x = await p.innerText('#horas'); await p.close(); return [/09:09/.test(x) && !/08:08/.test(x), x]; });
  await caso('🏠 /t/: si la dirección a domicilio no se guarda, lo dice y ofrece mandarla por WhatsApp', async () => {
    const p = await abre(); await p.route(/\/rpc\/domicilio_info/, (r) => (r.request().method() === 'OPTIONS' ? r.fallback() : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"precio":3000,"comunas":[],"zona":"Centro"}' })));
    await t.frenar(p, 'reserva_domicilio', 'corta'); await p.goto(t.base + '/t/?s=' + t.slug); await p.waitForSelector('[data-s=""]'); await p.click('[data-s=""]'); await p.waitForSelector('#dias button:not([disabled])'); await p.locator('#dias button:not([disabled])').nth(1).click(); await p.waitForSelector('#horas button'); await p.locator('#horas button').first().click(); await p.waitForTimeout(500);
    await p.fill('#fNom', 'Dora Domicilio'); await p.fill('#fTel', '+56 9 1234 5678'); await p.evaluate(() => { document.getElementById('fDomSi').checked = true; document.getElementById('fDomSi').onchange(); document.getElementById('fDir').value = 'Los Olmos 123'; document.getElementById('bReservar').click(); }); await p.waitForTimeout(3000);
    const x = await p.evaluate(() => { const d = [...document.querySelectorAll('dialog[open]')].map((e) => e.innerText + [...e.querySelectorAll('a')].map((a) => decodeURIComponent(a.href)).join(' ')).join(' '); return d + ' ERR ' + ((document.getElementById('fErr') || {}).textContent || ''); });
    const k = await uno("select count(*)::int from public.reservas where nombre = 'Dora Domicilio'"); await p.close(); return [k === 1 && /Falta tu dirección/.test(x) && /Los Olmos 123/.test(x), { k, x }]; });
  await caso('⏳ /r/ con el plazo para pagar en 0: no consulta sin parar', async () => {
    const o = await orden('Pago Vencido', 'por_pagar', 2); await su("update public.reservas set abono_estado = 'pendiente', abono_monto = 5000, expira_at = now() + interval '20 minutes' where id = $1", [o.id]);
    const p = await abre(); await p.addInitScript(() => { const D = Date.now.bind(Date); Date.now = () => D() + 25 * 6e4; }); const c = await t.frenar(p, 'reserva_mp_revisar', 0); await p.goto(t.base + '/r/?t=' + o.token); await p.waitForTimeout(7000); const k = c.n; await p.close(); return [k >= 1 && k <= 3, k]; });
  await caso('⭐ /r/: calificar con dos toques manda una sola calificación', async () => {
    const o = await orden('Cali Fica', 'completada', -1); await su("update public.reservas set completada_at = now() where id = $1", [o.id]); const p = await abre(), c = await t.frenar(p, 'reserva_calificar', 500); await p.goto(t.base + '/r/?t=' + o.token); await p.waitForSelector('#bCal');
    await p.evaluate(() => { document.querySelector('#est [data-n="5"]').click(); const b = document.getElementById('bCal'); b.click(); b.click(); }); await p.waitForTimeout(2000); const k = c.n; await p.close(); return [k === 1, k]; });
  await caso('🔎 /d/: la respuesta atrasada de otra búsqueda no se pinta en esta', async () => {
    const p = await abre(); await p.goto(t.base + '/d/'); await p.waitForTimeout(1500); let n = 0;
    await p.route(/\/rpc\/directorio/, async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); const q = JSON.parse(r.request().postData()).p_q; n++; if (/^her/.test(q || '')) await dormir(2000); return r.fallback().catch(() => {}); });
    await p.fill('#q', 'hermanos'); await p.waitForTimeout(700); await p.fill('#q', 'zzz'); await p.waitForTimeout(3500); const x = await p.innerText('#lista'); await p.close(); return [n >= 2 && /No encontramos/.test(x) && !/Hermanos/.test(x), [n, x]]; });
  await caso('🚲 cliente: registrar la bici con dos toques la crea una vez', async () => {
    const p = await t.entrar('ciclista@x.cl', '/cliente/', 3000); await p.waitForSelector('#bNuevaBici', { state: 'attached' }); await p.evaluate(() => document.getElementById('bNuevaBici').click()); await p.waitForSelector('#nbG');
    const c = await t.frenar(p, 'cfx_op', (n, b) => (/Bici Doble/.test(b) ? 300 : 0)); await p.evaluate(() => { const d = document.querySelector('dialog[open]'); d.querySelector('#nbB').value = 'Bici Doble'; const b = d.querySelector('#nbG'); b.click(); b.click(); });
    await p.waitForTimeout(2500); const k = (await su("select count(*)::int n from public.pasaportes p where p::text like '%Bici Doble%'"))[0].n; await p.close(); return [k === 1, { k, n: c.n }]; });
  await fin(t);
}

async function bt_orden() {
  const { t, su, uno, orden, entrar } = await taller('bt_orden');
  const o = await orden('Olga Orden', 'recibida', 0, []), it = (a) => [{ nombre: 'Cadena', cant: 1, precio: 12000, aprob: a }];
  const p = await entrar('taller@x.cl', '/taller/', 3500); await avisos(p);
  const tab = (v) => p.evaluate((x) => document.querySelector('nav [data-v="' + x + '"]').click(), v), seg = (f) => p.evaluate((x) => document.querySelector('#rSeg [data-f="' + x + '"]').click(), f);
  const abrirO = async (id) => { await tab('reservas'); await seg('taller'); await p.waitForSelector('#rLista [data-r="' + id + '"]'); await p.evaluate((x) => document.querySelector('#rLista [data-r="' + x + '"]').click(), id); await p.waitForSelector('#dDiag'); await p.waitForTimeout(600); };
  await caso('📝 cambiar el estado no borra el diagnóstico escrito y sin guardar', async () => {
    await abrirO(o.id); await p.fill('#dDiag', 'Cadena gastada'); await p.evaluate(() => document.querySelector('#v-detalle [data-e=en_reparacion]').click()); await p.waitForTimeout(2500);
    const r = (await su('select estado, diagnostico from public.reservas where id = $1', [o.id]))[0]; return [r.estado === 'en_reparacion' && r.diagnostico === 'Cadena gastada', r]; });
  await caso('✅ checklist: tres toques seguidos quedan los tres marcados', async () => {
    await abrirO(o.id); let nk = 0; await t.frenar(p, 'cfx_op', (n, b) => { if (!/taller_checklist/.test(b)) return 0; nk++; return nk === 1 ? 900 : nk === 2 ? 500 : 0; }); const ks = await p.evaluate(() => { const b = [...document.querySelectorAll('#dCheck [data-ck]')].slice(0, 3).map((x) => x.dataset.ck); b.forEach((k) => document.querySelector('#dCheck [data-ck="' + k + '"]').click()); return b; });
    await p.waitForTimeout(3500); const c = await uno('select checklist from public.reservas where id = $1', [o.id]), v = await p.evaluate((l) => l.map((k) => document.querySelector('#dCheck [data-ck="' + k + '"]').getAttribute('aria-pressed')), ks); return [ks.every((k) => c && c[k]) && v.every((x) => x === 'true'), { ks, c, v }]; });
  await caso('🧾 lo que el cliente aprobó con la orden abierta en el taller no vuelve a "pendiente"', async () => {
    await su('update public.reservas set items = $2 where id = $1', [o.id, JSON.stringify(it('pend'))]); await abrirO(o.id); await su('update public.reservas set items = $2 where id = $1', [o.id, JSON.stringify(it('si'))]);
    await p.fill('#dNotas', 'nota nueva'); await p.evaluate(() => document.querySelector('#v-detalle [data-e=esperando_repuesto]').click()); await p.waitForTimeout(2000); const r = (await su('select items, notas_internas from public.reservas where id = $1', [o.id]))[0]; return [r.items[0].aprob === 'si' && r.notas_internas === 'nota nueva', r]; });
  await caso('📋 si el teléfono no deja copiar el enlace, lo muestra para copiarlo a mano', async () => {
    await abrirO(o.id); await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } }); document.getElementById('dLink').click(); }); await p.waitForTimeout(700);
    const x = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.innerText).join(' ')); await t.sinModales(p); return [x.includes(o.token), x]; });
  await caso('🧾 Reservas: la respuesta atrasada de otra bandeja no se pinta en esta', async () => {
    await tab('reservas'); const c = await t.frenar(p, 'taller_reservas', (n, b) => (/"p_estados":null/.test(b) ? 1500 : 0)); await seg('historial'); await p.waitForTimeout(150); await seg('taller'); await p.waitForTimeout(3000); const k = await p.locator('#rLista [data-r]').count(); await c.soltar(); return [k >= 1, k]; });
  await caso('🏠 Hoy: si falla el tablero no dice "0 bicis en el taller"', async () => {
    await tab('hoy'); await p.waitForTimeout(1500); const a = await p.innerText('#kTaller'); await tab('clientes'); await su("select 1"); let n = 0; const c = await t.frenar(p, 'taller_reservas', () => (++n > 1 ? 'falla' : 0)); await tab('hoy'); await p.waitForTimeout(2000); const b = await p.innerText('#kTaller'); await c.soltar(); return [+a >= 1 && a === b, [a, b, n]]; });
  await p.close(); await fin(t);
}

async function bt_mas() {
  const { t, su, uno, T, entrar } = await taller('bt_mas');
  await su("insert into public.repuestos (taller_id, nombre, precio, stock) values ($1, 'Pastillas', 5000, 8)", [T]);
  const p = await entrar('taller@x.cl', '/taller/', 3500); await avisos(p);
  const ir = async (s) => { await p.evaluate((x) => { location.hash = ''; location.hash = '#mas/' + x; }, s); await p.waitForTimeout(1500); };
  const editar = async () => { await ir('stock'); await p.waitForSelector('[data-ed]', { state: 'attached' }); await p.evaluate(() => document.querySelector('[data-ed]').click()); await p.waitForSelector('#rG'); };
  await caso('📦 cambiar el precio de un repuesto no pisa el stock vendido mientras tanto; cambiar el stock sí', async () => {
    await editar(); await su('update public.repuestos set stock = 5'); await p.fill('#rP', '6000'); await p.click('#rG'); await p.waitForTimeout(1500); const a = (await su('select precio, stock from public.repuestos'))[0]; await editar(); await p.fill('#rS', '20'); await p.click('#rG'); await p.waitForTimeout(1500); const b = await uno('select stock from public.repuestos'); return [a.precio === 6000 && a.stock === 5 && b === 20, [a, b]]; });
  await caso('👆 guardar con dos toques: el servidor recibe uno solo', async () => {
    await editar(); let k = 0; const c = await t.frenar(p, 'cfx_op', (n, b) => (/taller_repuesto_guardar/.test(b) ? (k++, 400) : 0)); await p.evaluate(() => { const b = document.getElementById('rG'); b.click(); b.click(); }); await p.waitForTimeout(2500); await c.soltar(); return [k === 1, k]; });
  await caso('📴 guardar sin internet cierra la ventana (abierta se guardaba 2 veces) y se sube solo', async () => {
    await editar(); await p.fill('#rP', '7000'); await corte(p, true); await p.evaluate(() => document.getElementById('rG').click()); await p.waitForTimeout(1500); const ab = await p.locator('dialog[open] #rG').count(); await corte(p, false); await p.evaluate(() => { window.dispatchEvent(new Event('online')); return window.CFX_COLA.enviar(); }); await p.waitForTimeout(2500); const pr = await uno('select precio from public.repuestos'); return [ab === 0 && pr === 7000, [ab, pr]]; });
  await caso('🛒 venta de mostrador sin internet: se anota una vez y la venta se limpia', async () => {
    await ir('caja'); await p.waitForSelector('#kVender'); await p.evaluate(() => document.getElementById('kVender').click()); await p.waitForTimeout(1500);
    await p.evaluate(() => { const V = [...document.querySelectorAll('.cfx-vt')].pop(), q = (x) => V.querySelector(x), pon = (x, v) => { const i = q(x); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; q('.cj-btn').click(); q('[data-vt-otro]').click(); pon('[data-vt-on]', 'Ajuste'); pon('[data-vt-op]', '3000'); q('[data-vt-oa]').click(); }); await p.waitForTimeout(500);
    await corte(p, true); const cob = () => p.evaluate(() => { const V = [...document.querySelectorAll('.cfx-vt')].pop(); if (!V) return false; const b = [...V.querySelectorAll('button')].filter((x) => /Cobrar|Guardar venta/.test(x.textContent)).pop(); if (b && !b.disabled) b.click(); return !!b; }); const h = await cob(); await p.waitForTimeout(1500); await cob(); await p.waitForTimeout(1200);
    const k = await p.evaluate(async () => (await window.CFX_COLA.pendientes()).filter((o) => o.rpc === 'taller_caja_vender').length).catch((e) => e.message); await corte(p, false); return [h && k === 1, [h, k]]; });
  await caso('🚪 cerrar sesión sin internet: al volver no entra sola', async () => {
    await corte(p, true); await p.evaluate(() => { window.__fin = App.salir(); }).catch(() => {}); await p.waitForTimeout(2500); const k = await p.evaluate(() => localStorage.getItem('bt-auth')); return [!k, !!k]; });
  await caso('📴 sin internet y con la sesión de más de 1 hora: el taller abre con lo guardado', async () => {
    const q = await entrar('taller@x.cl', '/taller/', 3500); await t.vencer(q, 'bt-auth'); await t.sinRed(q); await q.reload(); await q.waitForTimeout(3500); const r = await q.evaluate(() => [location.pathname, !!document.querySelector('nav.tabs [data-v=hoy].on, #v-hoy.on, #v-hoy.active'), document.body.innerText.slice(0, 200)]); await q.close(); return [r[0] === '/taller/' && /Hermanos/.test(r[2]) && !/Ingresa/.test(r[2]), r]; });
  await p.close(); await fin(t);
}

// ---------- Billetera ----------
async function billetera(grupo) {
  const t = await preparar('billetera', 'billetera', grupo), { su, uno } = t; const N = await uno('select id from public.negocios limit 1');
  await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [N]);
  const c = async (n) => (await su('select id, link_codigo, saldo from public.clientes where nombre like $1', [n + '%']))[0];
  const como = async (sql, v) => { const k = await t.sim.pool.connect(); try { await k.query("select set_config('request.jwt.claim.sub', (select id::text from auth.users where email = 'dueno@x.cl'), false)"); return (await k.query(sql, v)).rows; } finally { await k.query('reset all').catch(() => {}); k.release(); } };
  const abre = async (url, antes) => { const p = (await t.nuevo()).page; if (antes) await antes(p); await p.goto(t.base + url); await p.waitForTimeout(2500); return p; };
  const pin = async (p, x = '1234') => { for (const k of x) await p.locator('.teclado button', { hasText: new RegExp('^' + k + '$') }).click(); await p.waitForTimeout(1800); };
  return { t, su, uno, N, c, como, abre, pin, entrar: (url, ms) => t.entrar('dueno@x.cl', url, ms || 3500) };
}
const boton = (p, txt) => p.evaluate((x) => { const v = [...document.querySelectorAll('.velo')].filter((e) => e.querySelector('.botones')).pop(); [...v.querySelectorAll('.botones button')].find((e) => e.textContent.includes(x)).click(); }, txt);

async function bi_portal() {
  const { t, su, uno, N, c, abre, pin } = await billetera('bi_portal'), max = await c('Maximiliano');
  await caso('🔗 link sin PIN y se corta la señal: dice qué pasó (no queda en blanco) y Reintentar funciona', async () => {
    await su('update public.negocios set pin_activo = false'); let q; const p = await abre('/c/#' + max.link_codigo, async (x) => { q = await t.frenar(x, 'portal_entrar', 'corta'); }); const a = await p.innerText('#portal'); q.que = 0; if (/Reintentar/.test(a)) await p.click('text=Reintentar'); await p.waitForTimeout(2000); const b = await p.innerText('#portal'); await p.close(); await su('update public.negocios set pin_activo = true'); return [/Reintentar/.test(a) && /Debes/.test(b), [a, b.slice(0, 80)]]; });
  await su("insert into public.acuerdos (negocio, cliente, monto, cuotas, primera, cada) values ($1, $2, 90000, 3, '2027-01-31', 'mes')", [N, max.id]);
  const p = await abre('/c/#' + max.link_codigo); await pin(p);
  await caso('📝 acuerdo que parte el 31: las cuotas caen el 31 ene, 28 feb y 31 mar', async () => {
    const x = await p.innerText('#acuerdo ol'); const d = x.split('\n').filter((l) => /\$/.test(l)); return [d.length === 3 && /28/.test(d[1]) && /feb/i.test(d[1]) && /31/.test(d[2]) && /mar/i.test(d[2]), d]; });
  await caso('✍️ volver del banco o de WhatsApp no borra el nombre que se estaba firmando', async () => {
    await p.fill('#acFirma', 'Maximiliano F'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1500); const v = await p.inputValue('#acFirma'); return [v === 'Maximiliano F', v]; });
  await caso('🔄 al volver, si nada cambió, la página no salta arriba; si cambió el saldo, se actualiza', async () => {
    await p.reload(); await p.waitForTimeout(2500); await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(200); const a = await p.evaluate(() => scrollY); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1500); const b = await p.evaluate(() => scrollY);
    await su('update public.clientes set saldo = 777 where id = $1', [max.id]); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1500); const s = await p.innerText('.saldo-gigante'); await su('update public.clientes set saldo = $2 where id = $1', [max.id, max.saldo]); return [a > 200 && Math.abs(a - b) < 5 && /777/.test(s), [a, b, s]]; });
  await caso('📤 enviar el comprobante con dos toques: llega uno', async () => {
    await p.reload(); await p.waitForTimeout(2500); await p.click('text=Ya pagué: enviar comprobante'); await p.waitForSelector('.velo input[type=file]'); await p.evaluate(() => { const a = LC.achicarImagen; LC.achicarImagen = async (...x) => { await new Promise((r) => setTimeout(r, 400)); return a(...x); }; });
    await p.setInputFiles('.velo input[type=file]', FOTO); await p.evaluate(() => { const b = [...document.querySelectorAll('.velo .botones button')].pop(); b.click(); setTimeout(() => b.click(), 100); }); await p.waitForTimeout(4000); const k = await uno('select count(*)::int from public.comprobantes'); return [k === 1, k]; });
  await p.close(); await fin(t);
}

async function bi_sesion() {
  const { t, su, uno, c, entrar } = await billetera('bi_sesion'), ana = await c('Ana');
  let p = await entrar('/app/#inicio');
  await caso('📴 Avisos y ficha del cliente sin señal: dicen que no hay conexión (no "Sin avisos" ni cargando eterno)', async () => {
    await avisos(p); await corte(p, true); await p.evaluate(() => { location.hash = 'avisos'; }); await p.waitForTimeout(1500); const a = await p.innerText('#vista'); const d = await dijo(p); await p.evaluate((i) => { location.hash = 'cliente/' + i; }, ana.id); await p.waitForTimeout(2000); const b = await p.innerText('#vista'), s = await p.locator('#vista .spinner').count(); await corte(p, false); return [!/Sin avisos/.test(a) && /Sin conexión/.test(d) && /Sin conexión/.test(b) && !s, [d, b.slice(-150), s]]; });
  await caso('📴 sin internet y con la sesión de más de 1 hora: la billetera abre altiro', async () => {
    await p.goto(t.base + '/app/#clientes'); await p.waitForTimeout(2500); await t.vencer(p, 'lc-auth'); const q = p; await t.sinRed(q); await q.reload(); await q.waitForTimeout(3500); const x = await q.evaluate(() => [location.pathname, document.getElementById('vista').innerText]); return [x[0] === '/app/' && /Pedro Soto/.test(x[1]), [x[0], x[1].slice(0, 120)]]; });
  await caso('🚪 cerrar sesión sin internet: al volver no entra sola', async () => {
    await p.evaluate(() => { location.hash = 'cuenta'; }); await p.waitForTimeout(800); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Cerrar sesión/.test(x.textContent) && x.closest('#vista, .cfx-hoja')); if (b) b.click(); }); await p.waitForTimeout(2500); const k = await p.evaluate(() => localStorage.getItem('lc-auth')).catch(() => 'x'); return [!k, !!k]; });
  await p.close();
  await caso('🔒 "Olvidé mi PIN" sin internet: cierra la sesión (antes quitaba el PIN y la billetera quedaba abierta)', async () => {
    p = await entrar('/app/#inicio'); await p.evaluate(() => { const u = JSON.parse(localStorage.getItem('lc-auth')).user.id; localStorage.setItem('lc-bloqueo-' + u, '"abc"'); }); await p.reload(); await p.waitForSelector('text=Olvidé mi PIN'); await corte(p, true); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Olvidé mi PIN/.test(x.textContent)).click()); await p.waitForTimeout(2500); const k = await p.evaluate(() => localStorage.getItem('lc-auth')); await p.close(); return [!k, !!k]; });
  await fin(t);
}

async function bi_app() {
  const { t, su, uno, N, c, entrar } = await billetera('bi_app'), pe = await c('Pedro'); const p = await entrar('/app/#inicio'); await avisos(p);
  const ir = async (h, ms = 1200) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(ms); }, vuelve = async () => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1800); };
  await caso('➕ Anotar: el monto escrito no se borra al salir y volver a la app', async () => {
    await ir('anotar/' + pe.id + '/fiado'); for (const k of '123') await p.locator('.teclado button', { hasText: new RegExp('^' + k + '$') }).click(); await vuelve(); const v = await p.innerText('.pantalla-monto'); return [v === '$123', v]; });
  await caso('⚙️ Más → Ajustes: al volver a la app no se dibuja el menú encima ni se borra lo escrito', async () => {
    await ir('mas'); await p.evaluate(() => [...document.querySelectorAll('#vista button, #vista a')].find((x) => /Ajustes del negocio/.test(x.textContent)).click()); await p.waitForTimeout(1200); const i = p.locator('input[maxlength="50"]').first(); await i.fill('Nombre a medio escribir'); await vuelve(); const v = await p.evaluate(() => [...document.querySelectorAll('input')].some((x) => x.value === 'Nombre a medio escribir')); return [v, v]; });
  await p.goto(t.base + '/app/?1#clientes'); await p.waitForTimeout(3000); await avisos(p);
  await caso('🏠 el inicio que llega tarde no se dibuja encima de Clientes', async () => {
    const q = await t.frenar(p, 'tablero', 1500); await ir('inicio', 200); await ir('clientes', 2500); const x = await p.innerText('#vista'); await q.soltar(); return [/Pedro Soto/.test(x) && !/Te deben en total/.test(x), x.slice(0, 80)]; });
  await caso('📒 Pasar mi cuaderno: si uno falla y se reintenta, los ya guardados salen de la lista y no molestan', async () => {
    const abrirC = () => p.evaluate(() => { const b = [...document.querySelectorAll('#vista button, #vista a')].find((x) => /uaderno/.test(x.textContent)); if (b) b.click(); return !!b; });
    let h = await abrirC(); if (!h) { await p.evaluate(() => localStorage.setItem('lc-bienvenida', 'true')); await ir('inicio', 2000); h = await abrirC(); } await p.waitForSelector('#autc');
    await p.evaluate(() => { const f = document.querySelectorAll('.velo .grid3'); const pon = (r, v) => [...r.children].forEach((i, k) => { i.value = v[k]; }); pon(f[0], ['Rosa Cuaderno', '', '1000']); pon(f[1], ['Tito Cuaderno', '12', '2000']); document.getElementById('autc').checked = true; }); await boton(p, 'Guardar todos'); await p.waitForTimeout(2500);
    await p.evaluate(() => { const r = [...document.querySelectorAll('.velo .grid3')].find((x) => /Tito/.test(x.children[0].value)); r.children[1].value = ''; }); await boton(p, 'Guardar todos'); await p.waitForTimeout(2500); const k = await su("select nombre, count(*)::int n from public.clientes where nombre like '%Cuaderno' group by 1 order by 1"), ab = await p.locator('.velo #autc').count(); await p.evaluate(() => { localStorage.removeItem('lc-bienvenida'); document.querySelectorAll('.velo').forEach((x) => x.remove()); }); return [k.length === 2 && k.every((x) => x.n === 1) && !ab, [k, ab]]; });
  await caso('👤 cliente guardado y se corta justo después: cierra y avisa que quedó (no muestra error)', async () => {
    await ir('clientes'); await p.evaluate(() => document.querySelector('[aria-label="Nuevo cliente"]').click()); await p.waitForSelector('.velo'); await p.locator('.velo input').first().fill('Nora Corte'); await p.evaluate(() => { const a = [...document.querySelectorAll('.velo input[type=checkbox]')].pop(); a.checked = true; });
    await p.route(/\/rest\/v1\/clientes/, (r) => r.abort('internetdisconnected')); await p.evaluate(() => [...document.querySelectorAll('.velo .botones button')].pop().click()); await p.waitForTimeout(2500); const v = await p.locator('.velo').count(), d = await dijo(p), k = await uno("select count(*)::int from public.clientes where nombre = 'Nora Corte'"); await p.unroute(/\/rest\/v1\/clientes/); await p.evaluate(() => document.querySelectorAll('.velo').forEach((x) => x.remove())); return [k === 1 && !v && /Cliente creado/.test(d), [k, v, d]]; });
  await caso('👥 con más de 1000 clientes se ven todos (el servidor entrega de a 1000)', async () => {
    await su("insert into public.clientes (negocio, nombre, nombre_norm, link_codigo) select $1, 'Zz Masivo ' || lpad(g::text, 4, '0'), 'zz masivo ' || lpad(g::text, 4, '0'), 'masivo' || g from generate_series(1, 1050) g", [N]);
    await p.route(/\/rest\/v1\/clientes\?/, (r) => { const u = new URL(r.request().url()); if (+(u.searchParams.get('limit') || 1e9) > 1000) u.searchParams.set('limit', '1000'); return r.fallback({ url: u.href }); });
    await p.goto(t.base + '/app/?2#clientes'); await p.waitForTimeout(4500); const g = await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^lc-clientes-/.test(x)); return JSON.parse(localStorage.getItem(k)).length; }); return [g > 1050, g]; });
  await p.close(); await fin(t);
}

async function bi_plata() {
  const { t, su, uno, N, entrar } = await billetera('bi_plata'); let p = await entrar('/app/#productos'); await avisos(p);
  const ir = async (h, ms = 1500) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(ms); };
  const editar = async () => { await p.evaluate(() => [...document.querySelectorAll('[data-pr]')].find((x) => /Bebida/.test(x.textContent)).querySelector('[aria-label=Editar]').click()); await p.waitForSelector('.velo'); await p.waitForTimeout(400); return p.locator('.velo input'); };
  const beb = async () => (await su("select precio, stock from public.productos where nombre like 'Bebida%'"))[0], limpiar = () => p.evaluate(() => document.querySelectorAll('.velo').forEach((x) => x.remove()));
  await caso('📦 cambiar el precio no pisa el stock vendido mientras tanto; cambiar el stock sí', async () => {
    let i = await editar(); await su("update public.productos set stock = 1 where nombre like 'Bebida%'"); await i.nth(1).fill('3100'); await boton(p, 'Guardar'); await p.waitForTimeout(1800); const a = await beb(); i = await editar(); await i.nth(3).fill('30'); await boton(p, 'Guardar'); await p.waitForTimeout(1800); const b = await beb(); return [a.precio === 3100 && a.stock === 1 && b.stock === 30, [a, b]]; });
  await caso('📦 producto rechazado por el servidor: dice por qué y no se pierde lo escrito', async () => {
    const i = await editar(); await i.nth(0).fill('Bebida cambiada'); await i.nth(1).fill('0'); await boton(p, 'Guardar'); await p.waitForTimeout(1500); const v = await p.evaluate(() => { const x = document.querySelector('.velo'); return x && x.querySelector('input').value + ' | ' + x.innerText; }); await limpiar(); return [/^Bebida cambiada/.test(v) && /precio debe ser/.test(v), v]; });
  await caso('📤 cuenta por pagar sin monto: dice por qué y no se pierde lo escrito', async () => {
    await ir('pagar'); await p.click('#cpNuevo'); await p.fill('#cpProv', 'Distribuidora Sur'); await boton(p, 'Guardar'); await p.waitForTimeout(1500); const v = await p.evaluate(() => { const x = document.getElementById('cpProv'); return x && x.value + ' | ' + x.closest('.velo').innerText; }); await limpiar(); return [/^Distribuidora Sur/.test(v) && /Monto/.test(v), v]; });
  await caso('📤 si no se pueden cargar las cuentas por pagar, no dice "Debes $0"', async () => {
    await ir('mas'); const q = await t.frenar(p, 'cpp_lista', 'falla'); await ir('pagar'); const n = await p.locator('#cpTotal').count(); await q.soltar(); return [n === 0, n]; });
  await caso('📆 el balance del día no sale sin los cobros si esa consulta falla', async () => {
    await ir('mas'); const dia = await uno("select to_char(now() at time zone 'America/Santiago', 'YYYY-MM-DD')"); await p.route(/\/rest\/v1\/movimientos/, (r) => (r.request().method() === 'OPTIONS' ? r.fallback() : r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"P0001","message":"Falla de prueba"}' }))); await ir('caja/' + dia); const n = await p.locator('#cjDiaBal').count(); await p.unroute(/\/rest\/v1\/movimientos/); return [n === 0, n]; });
  await caso('📅 mes con más de 500 movimientos: los primeros días muestran toda su plata', async () => {
    const mes = await uno("select to_char(date_trunc('month', now() at time zone 'America/Santiago') - interval '1 month', 'YYYY-MM')"); await su("insert into public.caja (id, negocio, tipo, monto, categoria, medio, fecha) select gen_random_uuid(), $1, 'ingreso', 100, 'Ventas', 'efectivo', (($2 || '-02 12:00')::timestamp + (g % 20) * interval '1 day') at time zone 'America/Santiago' from generate_series(0, 599) g", [N, mes]);
    await ir('caja/' + mes, 3500); const x = await p.evaluate((d) => { const e = document.querySelector('[data-dia="' + d + '"]'); return e && e.innerText; }, mes + '-02'); return [/\$3\.000/.test(x || ''), x]; });
  await caso('🏷️ Comprobantes: el buscador dice "comprobante"', async () => { await su("insert into public.comprobantes (negocio, cliente, monto, fecha) select $1, id, 1000 + g, current_date from public.clientes, generate_series(1, 3) g where negocio = $1 and saldo > 0", [N]); await ir('comprobantes'); const x = await p.evaluate(() => [...document.querySelectorAll('#vista input[type=search]')].map((i) => i.placeholder + i.getAttribute('aria-label')).join()); return [!/calificaci/.test(x), x]; });
  await p.close(); await fin(t);
}

const APPS = { bt_links, bt_orden, bt_mas, bi_portal, bi_sesion, bi_app, bi_plata };
(async () => {
  const g = process.argv[2];
  if (g) { console.log('— ' + g); try { await APPS[g](); } catch (e) { ok(false, g, e); } }
  else { const cola = Object.keys(APPS), uno = () => new Promise((fin) => { const x = cola.shift(); if (!x) return fin(); require('child_process').execFile(process.execPath, [__filename, x], { maxBuffer: 1e8 }, (e, o) => { if (e) f++; process.stdout.write(o); fin(uno()); }); }); await Promise.all([uno(), uno(), uno(), uno()]); }
  console.log(f ? '❌ ' + (g ? f + ' fallas' : 'hay fallas') : '✅ G226 p4'); process.exit(f ? 1 : 0);
})();
