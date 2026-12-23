// G226 5/6 · Código de Estaciona, Centro de Mando, núcleo, sw.js y funciones Edge. Una verificación por error corregido: FALLAN con lo viejo.
// Lo lento o caído se simula cortando o demorando UNA función (frenar); lo demás va al Postgres local.
// Uso: node g226p5.js [grupo]   sin grupo corren todos, 4 a la vez, cada uno con su base (RAIZ=/carpeta/con/los/repos/viejos para comparar)
process.env.MOD = '1';  // todos los módulos encendidos
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS: PUL } = require('./pulido');
const H = (process.env.RAIZ || '/home/user') + '/', V = process.env.RAIZ ? 'v' : ''; let f = 0;
const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + (x instanceof Error ? x.stack : JSON.stringify(x === undefined ? null : x) || '').slice(0, 600))); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// Cada caso en lo suyo: si uno se cae, los demás siguen. SOLO=texto corre solo los que lo contienen.
const caso = async (m, fn) => { if (process.env.SOLO && !m.includes(process.env.SOLO)) return; try { const [c, x] = await fn(); ok(c, m, x); } catch (e) { ok(false, m, e); } };

async function preparar(repo, clave, grupo, opts) {
  const db = 'g226p5' + V + '_' + grupo; execSync(`${__dirname}/base.sh ${H}${repo} ${db}`, { stdio: 'ignore' });
  const t = await abrir(H + repo, db, opts); t.cuentas = await PUL[clave].cuentas(t); t.su = t.sim.su;
  // Una página con la sesión de esa cuenta (siempre el mismo equipo: así no salta el límite de equipos).
  t.entrar = async (mail, url, ms = 2500, antes, pass = 'clave123') => {
    const p = (await t.nuevo()).page; p.setDefaultTimeout(9000); await p.addInitScript((e) => localStorage.setItem('cfx-equipo', e), 'equipo-de-prueba-' + mail.replace(/\W/g, '-')); await p.goto(t.base + '/'); await p.waitForFunction(() => window.Api || (window.App && window.App.sb));
    await p.evaluate(async ([e, c]) => { const r = await (window.Api || App).sb.auth.signInWithPassword({ email: e, password: c }); if (r.error) throw r.error; if (window.Api) await Api.refrescar(); }, [mail, pass]);
    await p.goto(t.base + '/manifest.webmanifest'); if (antes) await antes(p); await p.goto(t.base + url); await p.waitForTimeout(ms); await t.sinModales(p); return p; };
  t.sinRed = async (p) => { await p.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false })); await p.route(/supabase\.co/, (x) => x.abort('internetdisconnected')); };
  t.vencer = (p, k) => p.evaluate((c) => { const x = JSON.parse(localStorage.getItem(c)); x.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem(c, JSON.stringify(x)); }, k);
  t.uno = async (s, v) => Object.values((await t.su(s, v))[0] || {})[0];
  // frenar(página, 'función' | /regex/, 'corta' | 'falla' | ms): corta = sin conexión; falla = el servidor contesta con error; ms = llega tarde. Devuelve { n } con cuántas veces se llamó y .soltar().
  t.frenar = async (p, fn, que) => { const re = fn instanceof RegExp ? fn : new RegExp('/rpc/' + fn + '(\\?|$)'), c = { n: 0, que };
    const h = async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); c.n++; const q = typeof c.que === 'function' ? c.que(c.n, r.request().postData() || '', r.request()) : c.que;
      if (q === 'corta') return r.abort('internetdisconnected'); if (q === 'falla') return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"P0001","message":"Falla de prueba"}' }); if (q) await dormir(q); return r.fallback().catch(() => {}); };
    await p.route(re, h); c.soltar = () => p.unroute(re, h); return c; };
  return t;
}
const fin = async (t) => { const E = t.errores.filter((m) => /\[página\]/.test(m)); ok(!E.length, '🧹 sin errores de código en las páginas', E); await t.cerrar(); };
// Se queda sin señal sin recargar la página (y vuelve con false).
const corte = async (p, si) => { await p.evaluate((x) => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !x }); }, si); if (si) await p.route(/supabase\.co/, (x) => x.abort('internetdisconnected')); else { await p.unroute(/supabase\.co/); await p.evaluate(() => { window.dispatchEvent(new Event('online')); }); } };
const ir = async (p, h, ms = 1500) => { await p.evaluate((x) => { location.hash = x; }, h); if (ms) await p.waitForTimeout(ms); };
const texto = (p, s = '#vista') => p.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText : ''; }, s);

// ---------- Estaciona ----------
async function estaciona(grupo) {
  const t = await preparar('estacionamiento', 'estaciona', grupo), { su, uno } = t;
  await su("delete from public.arriendos where estado = 'finalizado'");
  const arr = async (est, mod = 'hora', ini = '1 hour', hasta = '2 hours') => { const c = await uno("select id from public.perfiles where nombre = 'Carla Conductora'"), l = await uno("select id from public.estacionamientos where titulo = 'Subterráneo'");
    return uno("insert into public.arriendos (estacionamiento, dueno, arrendatario, modalidad, estado, pago_estado, cantidad, total, monto_pagar, inicio, fin, expira_at) values ($1,$2,$3,$4,$5,'sin_pago',1,5000,5000,now() + $6::interval,now() + $7::interval, now() + interval '20 minutes') returning id", [l, t.dueno, c, mod, est, ini, hasta]); };
  return { t, su, uno, arr, dueno: (u, ...x) => t.entrar('dueno@x.cl', u, ...x), cond: (u, ...x) => t.entrar('conductor@x.cl', u, ...x) };
}

async function es_sesion() {
  const { t, dueno } = await estaciona('es_sesion');
  await caso('📴 sin señal y con la sesión de más de 1 hora: sigue dentro y ve sus reservas guardadas', async () => {
    const p = await dueno('/#/reservas/revisar', 3500); await t.vencer(p, 'est-auth'); await t.sinRed(p); await p.reload(); await p.waitForTimeout(3500); const r = await p.evaluate(() => [!!Api.cuenta, !!localStorage.getItem('est-auth')]), x = await texto(p); await p.close(); return [r[0] && r[1] && /Patio/.test(x), [r, x]]; });
  await caso('🧯 si el servidor falla al abrir, no saca de la cuenta', async () => {
    const p = await dueno('/', 2500); await t.frenar(p, 'mi_cuenta', 'falla'); await p.reload(); await p.waitForTimeout(2500); const r = await p.evaluate(() => !!Api.cuenta); await p.close(); return [r, r]; });
  await caso('🚪 cerrar sesión sin internet: al volver no entra sola', async () => {
    const p = await dueno('/', 2500); await corte(p, true); await p.evaluate(() => { Api.salir(); }); await p.waitForTimeout(2500); const k = await p.evaluate(() => localStorage.getItem('est-auth')); await p.close(); return [!k, !!k]; });
  await caso('🔔 quien entra con la app ya abierta también recibe sus avisos (cada 30 s)', async () => {
    const p = (await t.nuevo()).page; await p.addInitScript(() => { const S = window.setInterval; window.setInterval = (fn, ms, ...a) => S(fn, ms === 30000 && /contadores|Api\.rpc/.test(String(fn)) ? 1500 : ms, ...a); }); await p.goto(t.base + '/'); await p.waitForTimeout(2000);
    await p.evaluate(async () => { await Api.ingresar('conductor@x.cl', 'clave123'); }); await p.waitForTimeout(500); const c = await t.frenar(p, 'contadores', 0); await p.waitForTimeout(4000); const n = c.n; await p.close(); return [n >= 1, n]; });
  await caso('🧩 un corte al pedir los módulos no deja lo pagado como "no está activo"', async () => {
    const p = await dueno('/', 2500); const c = await t.frenar(p, 'mis_modulos', 'falla'); await ir(p, '#/mas/tarifas', 4000); await c.soltar(); await ir(p, '#/', 700); await t.sinModales(p); await ir(p, '#/mas/tarifas', 3500);
    const x = await p.evaluate(() => document.body.innerText); await p.close(); return [/% fin de semana/i.test(x) && !/aún no está activo/.test(x), x.slice(-500)]; });
  await fin(t);
}

async function es_pantallas() {
  const { t, su, dueno, cond } = await estaciona('es_pantallas');
  const p = await dueno('/', 2500);
  // Abre A con la respuesta lenta y se va a Términos: al final se ven Términos.
  const pisa = (m, fn, a) => caso('🪟 ' + m + ' que llega tarde no tapa la pantalla a la que se fue', async () => { const c = await t.frenar(p, fn, 1800); await ir(p, a, 250); await ir(p, '#/legal', 3200); const x = await texto(p); await c.soltar(); await ir(p, '#/', 200); return [c.n > 0 && /Términos y privacidad/.test(x), [c.n, x.slice(0, 200)]]; });
  await pisa('la ficha', 'estacionamiento_detalle', '#/e/' + t.est);
  await pisa('la reserva', 'mis_arriendos', '#/r/' + t.r1);
  await pisa('el perfil', 'perfil_publico', '#/u/' + t.dueno);
  await pisa('el chat', 'leer_mensajes', '#/chat/' + t.conv);
  await pisa('Publicar', 'mi_cuenta', '#/editar/' + t.est);
  await caso('🗺️ mapa: la respuesta atrasada de otra zona no tapa la de ahora', async () => {
    await ir(p, '#/', 2000); let k = 0; const re = /\/rpc\/mapa(\?|$)/, h = async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); const i = ++k; if (i === 1) await dormir(1800); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: i === 1 ? '[]' : JSON.stringify([{ id: t.est, t: 1, la: -33.44, lo: -70.65, ph: 1000 }]) }).catch(() => {}); };
    await p.route(re, h); await p.evaluate(() => { Mapa.recargar(); setTimeout(() => Mapa.recargar(), 200); }); await p.waitForTimeout(3000); const x = await p.innerText('#mapaInfo'); await p.unroute(re, h); return [k === 2 && /disponible/.test(x), [k, x]]; });
  await caso('✍️ verificar identidad: lo ya escrito no se borra cuando termina de cargar la cuenta', async () => {
    const q = await t.entrar('nuevo@x.cl', '/#/legal', 1500); await t.frenar(q, 'mi_cuenta', 2500); await q.goto(t.base + '/?x=1#/verificar'); await q.waitForSelector('#vSerie'); await q.fill('#vSerie', '123456789'); await q.waitForTimeout(4000); const v = await q.evaluate(() => (document.getElementById('vSerie') || {}).value); await q.close(); return [v === '123456789', v]; });
  await caso('🔁 si el estado no se guarda, la lista vuelve al que tiene de verdad', async () => {
    const c = await t.frenar(p, 'estado_estacionamiento', 'falla'); await ir(p, '#/e/' + t.est, 1500); await p.selectOption('#dEstado', 'pausado'); await p.waitForTimeout(900); const v = await p.evaluate(() => document.getElementById('dEstado').value); await c.soltar(); return [c.n === 1 && v === 'disponible', v]; });
  await caso('💬 chat: la revisión de cada 5 s junto con el envío no muestra el mensaje dos veces', async () => {
    const q = await cond('/#/chat/' + t.conv, 2500), c = await t.frenar(q, 'leer_mensajes', (n) => (n === 1 ? 900 : 0)); await su("insert into public.mensajes (conv, autor, texto) values ($1,$2,'Llego en cinco minutos')", [t.conv, t.dueno]);
    // La respuesta de la revisión se demora DESPUÉS de leer la base: trae el mismo mensaje que la lectura del envío.
    await c.soltar(); let n = 0; const h = async (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); const i = ++n; if (i !== 1) return r.fallback(); const b = JSON.parse(r.request().postData()); await dormir(1500); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(await t.uno("select jsonb_build_object('bloqueado', false, 'me_bloqueo', false, 'visto_hasta', null, 'mensajes', (select jsonb_agg(jsonb_build_object('id', id, 'mio', false, 'texto', texto, 'fecha', creado, 'visto', true) order by id) from public.mensajes where conv = $1 and id > $2 and texto like 'Llego%'))", [t.conv, b.p_desde])) }); };
    await q.route(/\/rpc\/leer_mensajes/, h); while (!n) await dormir(100); await q.fill('#cTxt', 'Ya, espero abajo'); await q.evaluate(() => document.getElementById('cForm').requestSubmit()); await q.waitForTimeout(3000);
    const x = await q.evaluate(() => [...document.querySelectorAll('.burbuja')].map((b) => b.firstChild.textContent)); await q.close(); return [x.filter((y) => /cinco minutos/.test(y)).length === 1 && x.filter((y) => /espero abajo/.test(y)).length === 1, x]; });
  await caso('💬 chat: enviar con dos Enter manda un solo mensaje', async () => {
    const q = await dueno('/#/chat/' + t.conv, 2500), c = await t.frenar(q, 'enviar_mensaje', 500); await q.fill('#cTxt', 'Te abro'); await q.evaluate(() => { const g = document.getElementById('cForm'); g.requestSubmit(); g.requestSubmit(); }); await q.waitForTimeout(2000); await q.close(); return [c.n === 1, c.n]; });
  await p.close(); await fin(t);
}

async function es_reserva() {
  const { t, su, uno, arr, dueno, cond } = await estaciona('es_reserva');
  await caso('📅 reservar 1 mes desde el 31 de enero: dice hasta el 28 de febrero (como el servidor)', async () => {
    const l = await uno("update public.estacionamientos set precio_hora = null, precio_dia = null, precio_mes = 90000 where id = $1 returning id", [t.est]), p = await t.entrar('nuevo@x.cl', '/#/e/' + l, 2500); await p.click('#dSol'); await p.waitForSelector('#rIni'); await p.evaluate(() => { const i = document.getElementById('rIni'); i.min = ''; i.value = '2027-01-31T10:00'; i.dispatchEvent(new Event('input')); }); const x = await p.innerText('#rHasta'); await p.close(); return [/28 feb/i.test(x), x]; });
  await caso('⏳ reserva con el plazo en 0 (reloj del teléfono adelantado): no consulta sin parar', async () => {
    const r = await arr('por_pagar'), p = await cond('/#/legal', 1500); await p.addInitScript(() => { const D = Date.now.bind(Date); Date.now = () => D() + 25 * 6e4; }); await p.goto(t.base + '/?x=1#/legal'); await p.waitForTimeout(2500); const c = await t.frenar(p, 'mis_arriendos', 0); await ir(p, '#/r/' + r, 8000); const n = c.n; await p.close(); return [n >= 1 && n <= 3, n]; });
  await caso('✅ aprobar con dos toques: el servidor recibe uno', async () => {
    const r = await arr('en_revision', 'dia', '30 days', '31 days'), p = await dueno('/#/r/' + r, 2500); let k = 0; await t.frenar(p, 'cfx_op', (n, b) => (/responder_arriendo/.test(b) ? (k++, 400) : 0)); await p.evaluate(() => { const b = document.getElementById('rAprobar'); b.click(); b.click(); }); await p.waitForTimeout(2500); await p.close(); return [k === 1 && await uno('select estado from public.arriendos where id = $1', [r]) === 'aceptado', k]; });
  await caso('⭐ calificar con dos toques manda una sola', async () => {
    const r = await arr('finalizado', 'hora', '-3 hours', '-2 hours'), p = await cond('/#/r/' + r, 2500); let k = 0; await t.frenar(p, 'cfx_op', (n, b) => (/"calificar"/.test(b) ? (k++, 400) : 0)); await p.evaluate(() => { document.getElementById('rCalif').click(); const b = document.getElementById('cOk'); b.click(); b.click(); }); await p.waitForTimeout(2000); await p.close(); return [k === 1, k]; });
  await caso('🔄 lo aprobado sin internet se ve aprobado apenas se sube (sin recargar)', async () => {
    const r = await arr('en_revision', 'dia', '40 days', '41 days'), p = await dueno('/#/r/' + r, 2500); await corte(p, true); await p.click('#rAprobar'); await p.waitForTimeout(1200); await corte(p, false); await p.evaluate(() => CFX_COLA.enviar()); await p.waitForTimeout(3000); const x = await texto(p), b = await p.locator('#rAprobar').count(); await p.close(); return [/Confirmada/.test(x) && !b, [b, x.slice(0, 200)]]; });
  await caso('🔑 el pase que llega tarde no se pega en otra reserva', async () => {
    await su("update public.arriendos set estado = 'aceptado', fin = now() + interval '2 days' where id = $1", [t.r2]); const p = await cond('/', 2500), c = await t.frenar(p, 'cfx_op', (n, b) => (b.includes('pase_arriendo') && b.includes(t.r1) ? 1800 : b.includes('pase_arriendo') ? 'falla' : 0)); await ir(p, '#/r/' + t.r1, 900); await ir(p, '#/r/' + t.r2, 3000); const n = await p.locator('#rPase').count(), x = await texto(p); await p.close(); return [c.n >= 2 && n === 0 && /Patio/.test(x), [n, c.n, x.slice(0, 150)]]; });
  await caso('🖼️ perfil: si falla al guardar, la foto nueva no se pierde al reintentar', async () => {
    const p = await dueno('/', 2500); let k = 0; await t.frenar(p, 'cfx_op', (n, b) => (/guardar_perfil/.test(b) && !k++ ? 'falla' : 0)); const r = await p.evaluate(async () => { const A = CFX_PERFIL_APP, c = document.createElement('canvas'); c.width = c.height = 40; c.getContext('2d').fillRect(0, 0, 40, 40); const b = await new Promise((s) => c.toBlob(s)); await A.guardarFoto(new File([b], 'a.png', { type: 'image/png' })); const d = { nombre: 'Maximiliano Fuenzalida', comuna: '', bio: '', whatsapp: '' }; let e = ''; try { await A.guardar(d); } catch (x) { e = x.message; } await A.guardar(d); return [e, Api.cuenta.avatar]; }); await p.close(); return [!!r[0] && !!r[1], r]; });
  await fin(t);
}

async function es_admin() {
  const { t, su } = await estaciona('es_admin');
  // Un socio: el dueño del sistema se va al Centro de Mando; el socio administra aquí.
  const s = await t.sim.crearUsuario('socio@x.cl', 'clave123'); await su("update public.perfiles set acepto_terminos = now(), nombre = 'Sofía', es_admin = true where id = $1", [s.id]); await su("insert into public.cfx_socios (email) values ('socio@x.cl')");
  const p = await t.entrar('socio@x.cl', '/#/admin/ajustes', 2500);
  await caso('📊 admin: el Resumen atrasado no se pinta encima de Denuncias', async () => {
    const c = await t.frenar(p, 'admin_resumen', 1800); await ir(p, '#/admin/resumen', 250); await ir(p, '#/admin/denuncias', 3000); const x = await texto(p); await c.soltar(); return [/Abiertas/.test(x) && !/Registros últimos/.test(x), x.slice(0, 200)]; });
  await caso('🔎 admin: la búsqueda atrasada no reemplaza a la última', async () => {
    await ir(p, '#/admin/usuarios', 1800); const c = await t.frenar(p, 'admin_usuarios', (n, b) => (/"p_q":"Carla"/.test(b) ? 2500 : 0)), q = p.locator('#uFx input[type=search]'); await q.fill('Carla'); await p.waitForTimeout(900); await q.fill('Nico'); await p.waitForTimeout(3500); const x = await p.innerText('#uL'); await c.soltar(); return [c.n >= 2 && /Nico/.test(x) && !/Carla/.test(x), [c.n, x]]; });
  await caso('🪪 admin: aprobar una identidad con dos toques manda una sola', async () => {
    await su("insert into public.verificaciones (usuario, rut, serie, frente, reverso, selfie, estado) select id, '222222222', '987654321', 'a/f.webp', 'a/r.webp', 'a/s.webp', 'pendiente' from auth.users where email = 'nuevo@x.cl'"); await ir(p, '#/admin/verificaciones', 2000); const c = await t.frenar(p, 'admin_resolver_verificacion', 500); await p.evaluate(() => { const b = document.querySelector('[data-ap="1"]'); b.click(); b.click(); }); await p.waitForTimeout(2000); return [c.n === 1, c.n]; });
  await p.close(); await fin(t);
}

// ---------- Centro de Mando (app personal) ----------
async function mando(grupo) {
  const t = await preparar('centromando', 'cm', grupo), { su, uno } = t, yo = await uno("select id from auth.users where email = 'socio@x.cl'");
  await su('delete from public.items where owner = $1', [yo]);
  const item = (tipo, titulo, mas = {}) => { const o = Object.assign({ owner: yo, tipo, titulo }, mas), k = Object.keys(o); return uno(`insert into public.items (${k}) values (${k.map((x, i) => '$' + (i + 1))}) returning id`, k.map((x) => (o[x] && typeof o[x] === 'object' ? JSON.stringify(o[x]) : o[x]))); };
  const cuantos = (titulo) => uno('select count(*)::int from public.items where owner = $1 and titulo = $2', [yo, titulo]);
  const app = async (h = 'hoy', ms = 3000) => { const p = await t.entrar('socio@x.cl', '/app/#' + h, ms); await p.evaluate(() => { window.__avisos = []; const a = window.CFX_AVISO; window.CFX_AVISO = (m, ...r) => { window.__avisos.push(String(m)); return a && a(m, ...r); }; }); return p; };
  const dijo = (p) => p.evaluate(() => window.__avisos.join(' | '));
  const items = (metodo, que) => (n, b, r) => (r.method() === metodo ? (typeof que === 'function' ? que(n, b, r) : que) : 0);
  return { t, su, uno, yo, item, cuantos, app, dijo, items, IT: /\/rest\/v1\/items/ };
}
const toca = (p, s, n = 1) => p.evaluate(([x, k]) => { const b = document.querySelector(x); for (let i = 0; i < k; i++) b.click(); }, [s, n]);

async function cm_datos() {
  const { t, su, yo, item, app, dijo, IT, items } = await mando('cm_datos');
  await caso('📴 Centro de Mando sin señal y con la sesión de más de 1 hora: sigue dentro', async () => {
    const p = await app(); await t.vencer(p, 'bt-auth'); await t.sinRed(p); await p.goto(t.base + '/manifest.webmanifest'); await p.goto(t.base + '/app/'); await p.waitForTimeout(3500); const r = await p.evaluate(() => [location.pathname + location.search, document.querySelectorAll('nav.tabs button').length]); await p.close(); return [r[0] === '/app/' && r[1] > 3, r]; });
  await caso('🚪 Centro de Mando: cerrar sesión sin internet no deja la sesión guardada', async () => {
    const p = await app(); await corte(p, true); await p.evaluate(() => { App.salir(); }); await p.waitForTimeout(3000); const k = await p.evaluate(() => localStorage.getItem('bt-auth')); await p.close(); return [!k, !!k]; });
  await caso('🏃 lo que se anota mientras se cargan los datos no desaparece', async () => {
    const p = await app(); let k = 0; const h = async (r) => { if (r.request().method() !== 'GET' || k++) return r.fallback(); const x = await t.uno("select coalesce(jsonb_agg(to_jsonb(i) order by created_at), '[]') from public.items i where owner = $1", [yo]); await dormir(1500); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(x) }); };
    await p.route(IT, h); await p.evaluate(() => { CM.cargar(); }); while (!k) await dormir(50); await dormir(300); await p.evaluate(() => CM.add('nota', { titulo: 'Recién anotada' })); await p.waitForTimeout(3500);
    const x = await p.evaluate(() => CM.items.filter((i) => i.titulo === 'Recién anotada').length); await p.close(); return [x === 1, x]; });
  await caso('🗓️ recordatorio de cada mes el 31: no salta al 3', async () => {
    const id = await item('recordatorio', 'Pagar arriendo', { aviso_at: '2026-01-31T15:00:00Z', repite: 'mensual' }), p = await app();
    const x = await p.evaluate(async (i) => { await CM.completar(CM.get(i)); return new Date(CM.get(i).aviso_at).getDate(); }, id); await p.close(); return [x >= 28, x]; });
  await caso('🗄️ archivar un espacio: si falla, lo dice', async () => {
    const p = await app('mas'); await p.evaluate(async () => { if (!CM.espacios.length) { await App.sb.from('espacios').insert({ nombre: 'Casa', color: '#3d63ff', modo: 'personal', horario: {} }); await CM.cargar(); } });
    const c = await t.frenar(p, /\/rest\/v1\/espacios/, items('PATCH', 'falla')); await p.evaluate(() => { const b = [...document.querySelectorAll('#menuMas button,#menuMas a')].find((x) => /Espacios/.test(x.textContent)); b.click(); }); await p.waitForTimeout(800); await toca(p, '[data-act=esp]'); await p.waitForSelector('#eb'); await toca(p, '#eb'); await p.waitForTimeout(1200);
    const x = await dijo(p), q = await p.locator('#eb').count(); await p.close(); return [c.n > 0 && x.length > 0 && q === 1, [x, q]]; });
  await caso('🧾 F29: lo aprobado el 31 en la noche es de ese mes, y si una app no contesta lo dice', async () => {
    const p = await app(); await p.evaluate(require('fs').readFileSync(H + 'centromando/admin/dinero.js', 'utf8'));
    const x = await p.evaluate(async () => { const h = new Date(), m = new Date(h.getFullYear(), h.getMonth(), 0, 22, 30), f = m.toISOString(); window.MisApps = { APPS: [{ id: 'a', nombre: 'Uno' }, { id: 'b', nombre: 'Dos' }], estado: { a: { conectado: true }, b: { conectado: true } }, preparar: async () => {}, cliente: (a) => a,
        rpcDe: async (a, r) => { if (r === 'cfx_dinero') return {}; if (a.id === 'b') throw new Error('sin respuesta'); return [{ estado: 'aprobado', monto: 11900, resuelto: f, boleta: '1' }]; } };
      const z = document.createElement('div'); document.body.appendChild(z); await DineroCM.montar(z); z.querySelector('[data-f29]').click(); await new Promise((ok) => setTimeout(ok, 500)); return document.querySelector('#f29R').innerText; }); await p.close(); return [/1 pago/.test(x) && /incompleto.*Dos/.test(x), x]; });
  await caso('⏰ panel de Billetera: en la noche, lo que vence mañana dice "mañana" y no "hoy"', async () => {
    const f = require('fs').readFileSync(H + 'centromando/admin/panel-billetera.js', 'utf8'), l = f.split('\n').filter((y) => /^\s*const (local|rel) = /.test(y)).join('\n'), p = (await t.nuevo()).page; await p.goto(t.base + '/manifest.webmanifest');
    const x = await p.evaluate((c) => { const D = Date, d0 = +new D('2027-01-21T01:30:00Z'); class F extends D { constructor(...a) { super(...(a.length ? a : [d0])); } } return new Function('Date', c + '\nreturn [rel("2027-01-21"), rel("2027-01-20"), rel("2027-01-21T01:00:00Z")].join();')(F); }, l); await p.close(); return [x === 'mañana,hoy,hoy', x]; });
  // El servidor de verdad entrega como máximo 1000 filas por pedido: aquí se imita.
  await caso('📚 con más de 1000 anotaciones, lo último se ve y va en el respaldo', async () => {
    await su("alter table public.items disable trigger user"); await su("insert into public.items (owner, tipo, titulo, created_at) select $1, 'nota', 'Nota ' || n, now() - interval '30 days' + n * interval '1 minute' from generate_series(1, 1150) n", [yo]); await su("insert into public.items (owner, tipo, titulo) values ($1, 'nota', 'La última de todas')", [yo]); await su("alter table public.items enable trigger user");
    const tope = (r) => { const q = r.request(), u = new URL(q.url()); if (q.method() !== 'GET') return r.fallback(); if (+(u.searchParams.get('limit') || 1e9) > 1000) u.searchParams.set('limit', '1000'); return r.fallback({ url: u.href }); };
    const p = (await app('mas', 500)); await p.route(IT, tope); await p.reload(); await p.waitForTimeout(4000); const a = await p.evaluate(() => CM.items.some((i) => i.titulo === 'La última de todas'));
    await p.evaluate(async () => { if (window.CFX_TARDE) await CFX_TARDE.traer('respaldo'); window.CFX_RESPALDO.json = (n, d) => { window.__r = d; }; const b = [...document.querySelectorAll('#menuMas button,#menuMas a')].find((x) => /Mis datos y espacio/.test(x.textContent)); b.click(); }); await p.waitForSelector('[data-act=bajar]'); await toca(p, '[data-act=bajar]'); await p.waitForSelector('[data-f=json]'); await toca(p, '[data-f=json]'); const n = await p.evaluate(() => [__r.items.length, __r.items.some((i) => i.titulo === 'La última de todas')]);
    await p.close(); return [a && n[0] > 1150 && n[1], [a, n]]; });
  await fin(t);
}

async function cm_tocar() {
  const { t, item, cuantos, app, dijo, IT, items } = await mando('cm_tocar');
  const lento = items('POST', 500);
  await caso('➕ anotar con dos toques guarda una sola vez', async () => {
    const p = await app(); await t.frenar(p, IT, lento); await p.evaluate(() => { CM.anotar(); }); await p.fill('#aTxt', 'comprar aceite'); await toca(p, '#aOk', 2); await p.waitForTimeout(2500); await p.close(); const n = await t.uno("select count(*)::int from public.items where titulo ilike '%comprar aceite%'"); return [n === 1, n]; });
  await caso('⚓ aterrizar: si se corta al guardar no se pierde lo escrito, y al reintentar no se repite', async () => {
    const p = await app(); let k = 0; const c = await t.frenar(p, IT, items('POST', () => (++k === 2 ? 'falla' : 0))); await p.evaluate(() => { CM.aterrizar(); }); await p.fill('#aTa', 'Llamar a Pedro\nTerminar el video\nPagar la luz'); await toca(p, '#aSig'); await toca(p, '.opt'); await toca(p, '#aFin'); await p.waitForTimeout(1500);
    const abierto = await p.locator('dialog.aterrizaje').count(), x = await dijo(p); if (abierto) { await toca(p, '#aFin'); await p.waitForTimeout(1500); } await p.close(); const n = [await cuantos('Llamar a Pedro'), await cuantos('Terminar el video'), await cuantos('Pagar la luz')]; await c.soltar().catch(() => {}); return [abierto === 1 && !/Una cosa a la vez/.test(x) && n.join() === '1,1,1', [abierto, x, n]]; });
  await caso('☑️ un paso que no se guarda lo dice', async () => {
    const id = await item('proyecto', 'Pintar la pieza'), p = await app(); await t.frenar(p, IT, items('POST', 'falla')); await p.evaluate((i) => { CM.ficha(i); }, id); await p.fill('#hNuevo', 'Comprar brocha'); await toca(p, '#hAdd'); await p.waitForTimeout(1200); const x = await dijo(p); await p.close(); return [x.length > 0, x]; });
  const foto = (p) => p.evaluate(async () => { const c = document.createElement('canvas'); c.width = c.height = 4; c.getContext('2d').fillRect(0, 0, 4, 4); return CM.fotos.guardar(await new Promise((ok) => c.toBlob(ok))); });
  const conFoto = async (p, id, titulo) => { const f = await foto(p); await p.evaluate(async ([i, y]) => { await CM.upd(i, { datos: { items: [{ que: 'Cadena', foto: y }, { que: 'Piñón' }] } }); }, [id, f]); return f; };
  await caso('🖼️ pedido: quitar algo y cancelar no borra su foto', async () => {
    const id = await item('pedido', 'Pedido de Ana', { datos: { items: [] } }), p = await app('pedidos'), f = await conFoto(p, id); await p.evaluate((i) => { CM.pedido(i); }, id); await p.waitForSelector('#pItems [data-x]'); await toca(p, '#pItems [data-x="0"]'); await p.waitForTimeout(300); await toca(p, 'dialog.hoja-pedido [data-cerrar]'); await p.waitForTimeout(400);
    const x = await p.evaluate(async (y) => !!(await CM.fotos.get(y)), f); await p.close(); return [x, x]; });
  await caso('🗑️ pedido que no se pudo borrar: no dice "eliminado" ni pierde las fotos', async () => {
    const id = await item('pedido', 'Pedido de Beto', { datos: { items: [] } }), p = await app('pedidos'), f = await conFoto(p, id); await t.frenar(p, IT, items('DELETE', 'falla')); await p.evaluate((i) => { App.confirmar = async () => true; CM.pedido(i); }, id); await p.waitForSelector('#pDel'); await toca(p, '#pDel'); await p.waitForTimeout(1500);
    const x = await p.evaluate(async (y) => !!(await CM.fotos.get(y)), f), y = await dijo(p); await p.close(); return [x && !/eliminado/.test(y) && y.length > 0, [x, y]]; });
  await caso('📃 lista antigua que no se pudo borrar: no dice "Lista borrada"', async () => {
    await item('falta', 'Tornillos', { datos: { lista: 'Ferretería' } }); const p = await app('pedidos'); await t.frenar(p, IT, items('DELETE', 'falla')); await p.evaluate(() => { App.confirmar = async () => true; }); await toca(p, '[data-act=aDel]'); await p.waitForTimeout(1500); const y = await dijo(p); await p.close(); return [y.length > 0 && !/Lista borrada/.test(y), y]; });
  await fin(t);
}

// ---------- BiciTaller ----------
async function bt_aviso() {
  const t = await preparar('bicitaller', 'bicitaller', 'bt_aviso');
  await caso('☁️ BiciTaller con internet: no dice "Se subió lo anotado sin internet"; sin señal sí', async () => {
    const c = { email: 'taller@x.cl' }, p = (await t.nuevo()).page; await p.goto(t.base + '/'); await p.waitForFunction(() => window.CFX_NUBE_SB || (window.LC && LC.sb)); await p.evaluate(async ([e, k]) => { const r = await (window.CFX_NUBE_SB || LC.sb).auth.signInWithPassword({ email: e, password: k }); if (r.error) throw r.error; }, [c.email, c.pass || 'clave123']);
    await p.goto(t.base + '/taller/'); await p.waitForTimeout(3500); await p.evaluate(() => { window.__avisos = []; window.CFX_AVISO = (m) => { __avisos.push(String(m)); }; }); await t.frenar(p, 'cfx_op', 400);
    const pon = () => p.evaluate(() => { CFX_COLA.poner('taller_stock_sumar', { p_id: '00000000-0000-0000-0000-000000000000', p_cant: 0 }, { etiqueta: 'x' }); }); await pon(); await p.waitForTimeout(1800); const a = await p.evaluate(() => __avisos.join('|'));
    await corte(p, true); await pon(); await p.waitForTimeout(600); await corte(p, false); await p.evaluate(() => CFX_COLA.enviar()); await p.waitForTimeout(1800); const b = await p.evaluate(() => __avisos.join('|')); await p.close(); return [!/Se subió/.test(a) && /Se subió/.test(b), [a, b, c.email && c.rol]]; });
  await fin(t);
}

// ---------- Función Edge "enviar" de Estaciona: corre de verdad en Node con una base de mentira (se corre sola con --experimental-strip-types) ----------
async function edge() {
  const fs = require('fs'), path = require('path'), d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'g226p5-')), S = globalThis.__g226 = {};
  const listo = () => Object.assign(S, { sale: [], falla: {}, T: { notificaciones: [{ id: 1, usuario: 'u', titulo: 'Hola', cuerpo: '', url: '', push_pendiente: true }], push_subs: [{ endpoint: 'e1', usuario: 'u', p256dh: 'p', auth: 'a' }],
    ajustes: [{ clave: 'vapid_public', valor: 'a' }, { clave: 'vapid_private', valor: 'b' }], por_borrar: [{ ruta: 'fotos/a.webp', creado: 1 }, { ruta: 'privado/b.webp', creado: 2 }] } });
  fs.writeFileSync(d + '/stub.mjs', `const S = globalThis.__g226;
    const de = (t) => { let op = 'ver', v, sel = true; const f = [], q = { select: () => { sel = true; return q; }, update: (x) => { op = 'update'; v = x; sel = false; return q; }, delete: () => { op = 'delete'; return q; }, insert: () => { op = 'x'; return q; }, upsert: () => { op = 'x'; return q; },
      eq: (c, x) => { f.push((r) => r[c] === x); return q; }, in: (c, x) => { f.push((r) => x.includes(r[c])); return q; }, order: () => q, limit: () => q, lt: () => q, single: () => q, maybeSingle: () => q,
      then: (ok, no) => new Promise((r) => setTimeout(r, 5)).then(() => { if (S.falla[t] && op === 'ver') return { data: null, error: { code: '57014', message: 'lento' } }; const T = S.T[t] || [], h = T.filter((r) => f.every((x) => x(r))), c = h.map((r) => ({ ...r })); if (op === 'update') h.forEach((r) => Object.assign(r, v)); if (op === 'delete') S.T[t] = T.filter((r) => !h.includes(r)); return { data: sel ? c : null, error: null }; }).then(ok, no) }; return q; };
    export const createClient = () => ({ from: de, rpc: async () => ({ data: null, error: null }), auth: { getUser: async () => ({ data: {} }), admin: {} }, storage: { from: (b) => ({ remove: async () => (S.falla['bucket-' + b] ? { error: { message: 'caído' } } : { data: [], error: null }), list: async () => ({ data: [] }) }) } });
    export default { setVapidDetails() {}, sendNotification: async (x) => { S.sale.push(x.endpoint); } };`);
  fs.writeFileSync(d + '/f.ts', fs.readFileSync(H + 'estacionamiento/supabase/functions/enviar/index.ts', 'utf8').replace(/from '(npm:|jsr:|https:|\.\/)[^']+'/g, "from './stub.mjs'").replace(/createClient, (type )?SupabaseClient/, 'createClient'));
  let h; globalThis.Deno = { env: { get: (k) => (k === 'SUPABASE_SERVICE_ROLE_KEY' ? 'srv' : k === 'SUPABASE_URL' ? 'http://x' : '') }, serve: (f) => { h = f; } }; await import(d + '/f.ts');
  const pedir = async () => (await h(new Request('http://x/', { method: 'POST', headers: { Authorization: 'Bearer srv' }, body: '{}' }))).text();
  await caso('📲 función enviar: dos llamadas juntas mandan cada aviso una sola vez', async () => { listo(); await Promise.all([pedir(), pedir()]); return [S.sale.length === 1, S.sale]; });
  await caso('📲 función enviar: si no puede leer los teléfonos, el aviso queda para la próxima', async () => { listo(); S.falla.push_subs = true; await pedir(); S.falla = {}; await pedir(); return [S.sale.length === 1, S.sale]; });
  await caso('🧽 función enviar: la foto que no se pudo borrar sigue en la lista; la otra sale', async () => { listo(); S.falla['bucket-privado'] = true; await pedir(); const x = S.T.por_borrar.map((r) => r.ruta).join(); return [x === 'privado/b.webp', x]; });
  fs.rmSync(d, { recursive: true });
}

// ---------- Núcleo ----------
async function nucleo() {
  const t = await preparar('estacionamiento', 'estaciona', 'nucleo'), { su, uno } = t;
  // Reloj del teléfono fijo: 22:30 en Chile del 20 de enero de 2027 (en UTC ya es 21).
  const p = (await t.nuevo()).page, reloj = (q, iso) => q.addInitScript((x) => { const D = Date, d0 = +new D(x) - D.now(); window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + d0])); } static now() { return D.now() + d0; } }; }, iso);
  await reloj(p, '2027-01-21T01:30:00Z'); await p.goto(t.base + '/'); await p.waitForTimeout(1500);
  const carga = (f) => p.addScriptTag({ url: t.base + '/js/' + f }).catch(() => {});
  await caso('🏷️ cupón que vence hoy: a las 22:30 todavía no dice "Venció"', async () => {
    await p.evaluate(require('fs').readFileSync(H + 'centromando/nucleo/cupones.js', 'utf8'));
    const x = await p.evaluate(async () => { const z = document.createElement('div'); document.body.appendChild(z); const o = { rpc: async () => [{ id: '1', codigo: 'VERANO', porcentaje: 10, hasta: '2027-01-20', usos: 0 }] }, C = window.CFX_CUPONES; await C.panel(z, o); await new Promise((r) => setTimeout(r, 400)); return [...document.querySelectorAll('#cuLista')].map((e) => e.textContent).join(); }); return [/VERANO/.test(x) && !/Venció el/.test(x), x.slice(-200)]; });
  await caso('🧠 Asistente: "el 31" dicho en febrero es el 31 de marzo', async () => {
    await p.evaluate(require('fs').readFileSync(H + 'centromando/nucleo/ia.js', 'utf8'));
    const x = await p.evaluate(() => CFX_IA.extraer('recuérdame pagar el arriendo el 31', new Date(2027, 1, 10, 12)).fecha); return [x === '2027-03-31', x]; });
  await p.close(); await fin(t);
}

// ---------- sw.js de Estaciona con un service worker de verdad ----------
async function es_version() {
  const t = await preparar('estacionamiento', 'estaciona', 'es_version'), ctx = await t.browser.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow', locale: 'es-CL', timezoneId: 'America/Santiago' }); await t.sim.conectar(ctx); await ctx.addInitScript(() => { window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; });
  const p = await ctx.newPage(), hasta = async (fn, ms = 15000) => { const f0 = Date.now() + ms; for (;;) { const r = await fn().catch(() => null); if (r || Date.now() > f0) return r; await dormir(250); } };
  await p.goto(t.base + '/index.html'); await hasta(() => p.evaluate(async () => !!navigator.serviceWorker.controller && document.readyState === 'complete'));
  const guardada = () => p.evaluate(async () => { const k = (await caches.keys()).find((x) => /^est-\d/.test(x)); const r = k && await (await caches.open(k)).match('js/config.js'); return r ? (/marca-vieja/.test(await r.text()) ? 'vieja' : 'nueva') : ''; });
  await caso('📦 si cambia sw.js, el teléfono conserva la versión que tenía hasta tocar "Actualizar"', async () => {
    await p.evaluate(async () => { const k = (await caches.keys()).find((x) => /^est-\d/.test(x)), c = await caches.open(k); await c.put('js/config.js', new Response((await (await c.match('js/config.js')).text()) + '\n/* marca-vieja */', { headers: { 'content-type': 'text/javascript' } })); });
    const est = await p.evaluate(async () => { const r = await navigator.serviceWorker.register('sw.js?otro=1'), w = r.installing || r.waiting; if (!w) return 'sin'; for (let i = 0; i < 60 && w.state === 'installing'; i++) await new Promise((ok) => setTimeout(ok, 200)); return w.state; }); const g = await guardada(); return [g === 'vieja' && !/redundant|installing/.test(est), [g, est]]; });
  await caso('🧱 un archivo que no llega no se reemplaza por la página de inicio', async () => {
    await ctx.setOffline(true); const x = await p.evaluate(() => fetch('js/no-existe.js').then((r) => r.status + ' ' + r.headers.get('content-type'), () => 'corte')); await ctx.setOffline(false); return [!/200/.test(x), x]; });
  await caso('⬆️ "Actualizar" pasa de la versión vieja a la nueva sin quedar pegado', async () => {
    await p.evaluate(() => { App.actualizarAhora(); }).catch(() => {}); await dormir(3500); const g = await hasta(async () => (await guardada()) === 'nueva' && 'nueva'); await p.reload(); const v = await hasta(() => p.evaluate(async () => !!document.querySelector('#nav') && !/marca-vieja/.test(await (await fetch('js/config.js')).text()))); return [g === 'nueva' && v, [g, v]]; });
  await ctx.close(); await fin(t);
}

const APPS = { es_sesion, es_pantallas, es_reserva, es_admin, cm_datos, cm_tocar, bt_aviso, edge, nucleo, es_version };
(async () => {
  const g = process.argv[2];
  if (g) { console.log('— ' + g); try { await APPS[g](); } catch (e) { ok(false, g, e); } }
  else { const cola = Object.keys(APPS), uno = () => new Promise((listo) => { const x = cola.shift(); if (!x) return listo(); require('child_process').execFile(process.execPath, ['--experimental-strip-types', '--no-warnings', __filename, x], { maxBuffer: 1e8 }, (e, o) => { if (e) f++; process.stdout.write(o); listo(uno()); }); }); await Promise.all([uno(), uno(), uno(), uno()]); }
  console.log(f ? '❌ ' + (g ? f + ' fallas' : 'hay fallas') : '✅ G226 p5'); process.exit(f ? 1 : 0);
})();
