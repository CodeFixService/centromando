/* G234 🛸 Centro de Mando práctico. Frases de "Anotar" (sin navegador): node g234.js
   La parte 6 suma aquí sus 3 pruebas generales. "Ahora" = martes 29/12/2026, 09:00 (salvo donde se indica). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const pad = (n) => String(n).padStart(2, '0'), iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fechaDe = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const App = { iso, fechaDe, sumarDias: (s, n) => { const d = fechaDe(s); d.setDate(d.getDate() + n); return iso(d); }, hoy: () => iso(new Date()), esc: String, toast() {}, modal() {} };
const w = { App, CM: { items: [] }, document: { addEventListener() {} } }; w.window = w;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app/anotar.js'), 'utf8'), w);
const CM = w.CM, AHORA = '2026-12-29T09:00';
// [frase, 'tipo|fecha|hora|título' + '|rep' o '|mN', ahora]
const FRASES = [
  ['hoy en la mañana llamar a Juan', 'tarea|2026-12-29||Llamar a Juan'],
  ['hoy en la mañana llamar a Juan', 'tarea|2026-12-29|09:00|Llamar a Juan', '2026-12-29T07:00'],
  ['en la mañana llamar a Juan', 'tarea|2026-12-30|09:00|Llamar a Juan', '2026-12-29T20:00'],
  ['mañana en la mañana llamar a Juan', 'tarea|2026-12-30|09:00|Llamar a Juan'],
  ['mañana, llamar a Juan', 'tarea|2026-12-30||Llamar a Juan'],
  ['mañana a las 10:30 llamar a Maya', 'tarea|2026-12-30|10:30|Llamar a Maya'],
  ['pasado mañana en la tarde ir al banco', 'tarea|2026-12-31|16:00|Ir al banco'],
  ['pagar el arriendo el 15 de enero', 'tarea|2027-01-15||Pagar el arriendo'],
  ['El 15/1 pagar la luz', 'tarea|2027-01-15||Pagar la luz'],
  ['pagar el 5', 'tarea|2027-01-05||Pagar'],
  ['reunión el lunes 4 a las 5 y media', 'tarea|2027-01-04|17:30|Reunión'],
  ['el 3 de marzo de 2028 renovar permiso', 'tarea|2028-03-03||Renovar permiso'],
  ['el primero de mayo cerrar el local', 'tarea|2027-05-01||Cerrar el local'],
  ['en 2 horas sacar la ropa', 'tarea|2026-12-29|11:00|Sacar la ropa'],
  ['en media hora llamar a Ana', 'tarea|2026-12-29|09:30|Llamar a Ana'],
  ['en una hora y media salir', 'tarea|2026-12-29|10:30|Salir'],
  ['en 3 días revisar el pedido', 'tarea|2027-01-01||Revisar el pedido'],
  ['en 2 horas cerrar', 'tarea|2026-12-30|01:00|Cerrar', '2026-12-29T23:00'],
  ['hoy en la noche escribir a Pedro', 'tarea|2026-12-29|20:00|Escribir a Pedro'],
  ['esta tarde llamar a Ana', 'tarea|2026-12-29|16:00|Llamar a Ana'],
  ['a las 5 llamar a Ana', 'tarea|2026-12-29|17:00|Llamar a Ana'],
  ['mañana a las 5 de la mañana viajar', 'tarea|2026-12-30|05:00|Viajar'],
  ['mañana a las 8 de la noche cena con Ana', 'tarea|2026-12-30|20:00|Cena con Ana'],
  ['mañana a las 7 am ir a la feria', 'tarea|2026-12-30|07:00|Ir a la feria'],
  ['mañana despertar a las 6', 'tarea|2026-12-30|06:00|Despertar'],
  ['hoy a las 9 llamar a Ana', 'tarea|2026-12-29|21:00|Llamar a Ana', '2026-12-29T15:00'],
  ['a las 10:30 llamar a Ana', 'tarea|2026-12-30|10:30|Llamar a Ana', '2026-12-29T15:00'],
  ['mañana al mediodía almuerzo con Ana', 'tarea|2026-12-30|12:00|Almuerzo con Ana'],
  ['mañana cuarto para las 5 buscar a Leo', 'tarea|2026-12-30|16:45|Buscar a Leo'],
  ['mañana llamar por lo del viernes', 'tarea|2026-12-30||Llamar por lo del viernes'],
  ['comprar tinta para el viernes', 'tarea|2027-01-01||Comprar tinta'],
  ['recuérdame pagar la patente mañana', 'tarea|2026-12-30|09:00|Pagar la patente'],
  ['recuérdame llamar a Juan', 'tarea|2026-12-29|10:00|Llamar a Juan'],
  ['todos los lunes y jueves regar las plantas', 'tarea|2026-12-31||Regar las plantas|1,4'],
  ['todos los días a las 8 abrir el local', 'tarea|2026-12-30|08:00|Abrir el local|1,2,3,4,5,6,7'],
  ['pagar el arriendo el 5 de cada mes', 'tarea|2027-01-05||Pagar el arriendo|m5'],
  ['cada mes pagar internet el 31', 'tarea|2026-12-31||Pagar internet|m31'],
  ['comprar tinta, papel y clips', 'tarea|||Comprar tinta, papel y clips'],
  ['comprar 2 manteles y 1/2 kilo de pan', 'tarea|||Comprar 2 manteles y 1/2 kilo de pan'],
  ['curso de 3 horas', '|||Curso de 3 horas'],
  ['atención 24/7', '|||Atención 24/7'],
  ['clave del wifi del local', '|||Clave del wifi del local'],
  ['Carlos quiere una torta', '|||Carlos quiere una torta'],
  ['idea: vender packs el viernes', 'nota|||Vender packs el viernes'],
  ['nota: el portón se cierra a las 8', 'nota|||El portón se cierra a las 8'],
  ['pedido de Ana para el viernes', 'pedido|2027-01-01||Ana'],
  ['reunión de 10:00 a 12:00 mañana', 'tarea|2026-12-30|10:00|Reunión de 10:00 a 12:00']
];
// [frase, ¿se separa sola?, títulos]. Ante la duda NO se separa sola: queda el botón.
const VARIAS = [
  ['mañana llamar a Juan, el viernes entregar el pedido de Ana, comprar tinta', true, ['Llamar a Juan 2026-12-30', 'Entregar el pedido de Ana 2027-01-01', 'Comprar tinta ']],
  ['comprar tinta, papel y clips', false, ['Comprar tinta ', 'Comprar papel ', 'Comprar clips ']],
  ['comprar tinta, papel y clips, llamar a Juan', true, ['Comprar tinta, papel y clips ', 'Llamar a Juan ']],
  ['mañana llamar a Juan y el viernes entregar el pedido', true, ['Llamar a Juan 2026-12-30', 'Entregar el pedido 2027-01-01']],
  ['llamar a Juan, mañana a las 10', false, []],
  ['mañana, llamar a Juan', false, []],
  ['llamar a Juan y a Ana', false, ['Llamar a Juan ', 'Llamar a Ana ']],
  ['pasar a buscar y entregar el pedido', false, ['Pasar a buscar ', 'Entregar el pedido ']],
  ['mañana dentista, el viernes reunión con Ana', true, ['Dentista 2026-12-30', 'Reunión con Ana 2027-01-01']],
  ['pagar la luz\npagar el agua\nllamar a Leo', true, ['Pagar la luz ', 'Pagar el agua ', 'Llamar a Leo ']],
  ['pedido de Ana para mañana, comprar cajas', true, ['Ana 2026-12-30', 'Comprar cajas ']],
  ['si puedo, llamar a Ana', false, null]
];
function frases() {
  const mal = [];
  FRASES.forEach(([f, x, a]) => { const r = CM.entender(f, a || AHORA), v = [r.tipo, r.fecha || '', r.hora || '', r.titulo].join('|') + (r.mes ? '|m' + r.mes : r.rep ? '|' + r.rep : ''); if (v !== x) mal.push(f + '\n   debía ' + x + '\n   salió ' + v); });
  VARIAS.forEach(([f, s, L]) => { const r = CM.separar(f, AHORA), v = r.forzada.map((e) => e.titulo + ' ' + (e.fecha || '')); if (r.seguro !== s || (L && (s || L.length) && v.join('§') !== L.join('§'))) mal.push('[varias] ' + f + '\n   debía ' + s + ' ' + JSON.stringify(L) + '\n   salió ' + r.seguro + ' ' + JSON.stringify(v)); });
  return mal;
}
module.exports = { FRASES, VARIAS, frases, CM };
/* 3 pruebas generales: node g234.js · solo las frases: node g234.js frases (sin base ni navegador) */
async function generales(ok) {
  const { execSync } = require('child_process'), { abrir } = require('./h'), { entrar } = require('./apps6');
  const REPO = path.join(__dirname, '..'), DB = 'p_g234'; process.env.ANCHO = '320';
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  // Lo mismo que hace la función "servidor" (crearCuenta): preparar_cuenta en la base y después la cuenta.
  const servidor = async (b, user, { su, crearUsuario }) => {
    if (b.accion !== 'crear_cuenta') return { ok: true };
    const r = Object.values((await su('select public.preparar_cuenta($1, $2, $3, $4, $5)', [user.sub, b.email, b.nombre || '', b.telefono || '', b.rol === 'socio' ? 'socio' : 'usuario']))[0])[0];
    if (!r.ok) return r;
    return { ok: true, id: (await crearUsuario(b.email, b.password, { nombre: b.nombre })).id };
  };
  const t = await abrir(REPO, DB, { funciones: { servidor } }), su = t.sim.su, uno = async (q, a) => Object.values((await su(q, a))[0] || {})[0];
  const espera = async (f) => { for (let i = 0; i < 25; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
  const falla = async (f) => { try { await f(); return ''; } catch (e) { return e.message; } };
  const ruido = (e) => /fonts\.g|cdn\.jsdelivr|unpkg|raw\.githubusercontent|net::ERR_|favicon|Failed to load resource/i.test(e);
  const graves = () => [...new Set(t.errores.filter((e) => !ruido(e)))];
  // Lo de la primera vez (guía y avisos) se cierra antes de tocar.
  const sinGuia = async (q) => { await t.sinModales(q); await q.evaluate(() => document.querySelectorAll('.cfx-tour').forEach((x) => x.remove())); };
  try {
    /* 1) Acceso */
    const ADM = await uno('select public.admin_email()'), adm = await t.sim.crearUsuario(ADM, 'admin123');
    const extrano = await falla(() => t.sim.crearUsuario('intruso@x.cl', 'clave123'));
    t.errores.length = 0;
    const llamar = (p, b) => p.evaluate(async (x) => { const r = await App.sb.functions.invoke('servidor', { body: x }); return r.data; }, b);
    const A = await t.nuevo(); await entrar(A.page, t.base, '/', ADM, 'admin123');
    const c1 = await llamar(A.page, { accion: 'crear_cuenta', rol: 'usuario', nombre: 'Ana', email: 'ana@x.cl', password: 'clave123' });
    const c2 = await llamar(A.page, { accion: 'crear_cuenta', rol: 'socio', nombre: 'Leo', email: 'leo@x.cl', password: 'clave123' });
    await su('update public.perfiles set terminos_at = now()').catch(() => {}); await su('update public.profiles set terms_at = now()').catch(() => {});
    const U = await t.nuevo(), p = U.page; p.setDefaultTimeout(5000); await entrar(p, t.base, '/', 'ana@x.cl', 'clave123'); await sinGuia(p);
    ok(/administrador/.test(extrano) && c1.ok && c2.ok && /\/app\//.test(p.url()), '1a) Correo sin invitación: "' + extrano + '" · la cuenta creada desde el Panel entra a ' + new URL(p.url()).pathname);
    const S = await t.nuevo(); await entrar(S.page, t.base, '/', 'leo@x.cl', 'clave123'); await S.page.goto(t.base + '/admin/'); await S.page.waitForTimeout(2000);
    const pide = await S.page.evaluate(async () => { const o = {}; for (const [f, a] of [['admin_usuarios', {}], ['cfx_pagos_lista', {}], ['cfx_chat_bandeja', {}], ['cfx_socios_lista', {}]]) { const r = await App.sb.rpc(f, a); o[f] = r.error ? 'no' : 'LEE ' + JSON.stringify(r.data).slice(0, 80); } const q = await App.sb.from('perfiles').select('email'); o.perfiles = (q.data || []).length === 1 ? 'no' : 'LEE ' + (q.data || []).length; return o; });
    const c3 = await llamar(S.page, { accion: 'crear_cuenta', rol: 'usuario', nombre: 'X', email: 'x@x.cl', password: 'clave123' });
    const ve = await S.page.evaluate(() => ({ nuevo: !!document.querySelector('#soN'), tabs: document.querySelectorAll('nav.tabs button, .cfx-barra button').length }));
    ok(Object.values(pide).every((x) => x === 'no') && !c3.ok && ve.nuevo && !ve.tabs, '1b) Socio: no lee ' + JSON.stringify(pide) + ' · no crea cuentas del CM (' + c3.error + ') · solo ve ＋ Nuevo negocio');
    await S.ctx.close();

    /* 2) Un día completo */
    const mal = frases(); ok(!mal.length, '2a) Frases: ' + (FRASES.length + VARIAS.length) + (mal.length ? '\n' + mal.join('\n') : ''));
    t.errores.length = 0;
    const uid = await uno("select id from auth.users where email = 'ana@x.cl'"), ir = async (v) => { await p.evaluate((x) => { location.hash = x; }, v); await p.waitForTimeout(700); }, texto = (s) => p.locator(s).innerText();
    const fila = (x) => p.locator('.view.on .p-f', { hasText: x }).first(), hay = (q) => espera(async () => Number(await uno('select count(*) from public.items where owner = $1 and ' + q, [uid])) === 1);
    await ir('hoy'); await sinGuia(p); await p.locator('#v-hoy [data-anota]').first().click();
    await p.fill('#aTxt', 'hoy llamar a Juan, mañana ir al banco, comprar tinta'); await p.click('#aOk'); await p.waitForTimeout(300);
    const tres = await p.locator('.a-it').count(); await p.click('#aOk'); await p.waitForTimeout(1200);
    const h = await texto('#v-hoy'); await ir('pendientes'); const pe = await texto('#v-pendientes');
    ok(tres === 3 && /Llamar a Juan/.test(h) && /Mañana · 1/.test(h) && /Ir al banco/.test(h) && !/Comprar tinta/.test(h) && /Comprar tinta/.test(pe), '2b) 3 cosas de una: Juan en Hoy, banco en Mañana, tinta en Pendientes sin fecha');
    // Atrasada → Mañana · Juan → Listo · pedido de hoy → entregado · rutina con pasos → queda la próxima, sin marcar
    const HOY = "(now() at time zone 'America/Santiago')::date";
    await su(`insert into public.items (owner, tipo, titulo, fecha, datos) values ($1, 'tarea', 'Pagar la luz', ${HOY} - 2, '{}'), ($1, 'pedido', 'Maya', ${HOY}, '{"items":[{"que":"Torta","cant":1}]}'), ($1, 'tarea', 'Abrir el local', ${HOY}, '{"rep":[1,2,3,4,5,6,7],"p":["Luces","Caja"],"ok":[0]}'), ($1, 'tarea', 'En revisión', ${HOY}, '{}')`, [uid]);
    await su("update public.items set estado = 'revision' where titulo = 'En revisión'");
    await p.goto(t.base + '/app/#hoy'); await p.reload(); await p.waitForTimeout(2500); await sinGuia(p);
    const veRev = await fila('En revisión').count();
    await fila('Pagar la luz').getByRole('button', { name: 'Mañana' }).click(); const m1 = await hay(`titulo = 'Pagar la luz' and fecha = ${HOY} + 1`);
    await fila('Llamar a Juan').locator('.chk').click(); const m2 = await hay("titulo = 'Llamar a Juan' and estado = 'hecho'");
    await fila('pedido de Maya').locator('.chk').click(); const m3 = await hay("titulo = 'Maya' and estado = 'hecho'");
    await fila('Abrir el local').locator('.chk').click(); const m4 = await hay(`titulo = 'Abrir el local' and estado <> 'hecho' and fecha = ${HOY} + 1 and datos -> 'p' = '["Luces","Caja"]' and not datos ? 'ok'`);
    ok(veRev && m1 && m2 && m3 && m4, '2c) Atrasada a mañana ' + m1 + ' · Listo ' + m2 + ' · pedido entregado ' + m3 + ' · rutina: la próxima sin marcar ' + m4 + ' · "En revisión" se ve ' + !!veRev);
    // Los dos avisos del día y el botón "Pasar a mañana"
    const avisa = (hora) => su(`select public.tareas_periodicas(((${HOY} + time '${hora}') at time zone 'America/Santiago'))`);
    for (const x of ['08:01', '13:01', '20:31', '20:36', '21:01']) await avisa(x);
    const N = await su('select id, titulo, url from public.notificaciones where para = $1 order by created_at', [uid]), noche = N.find((x) => /manana$/.test(x.url || ''));
    ok(N.length === 2 && /^Hoy tienes/.test(N[0].titulo) && noche && /^Qued/.test(noche.titulo), '2d) Avisos del día: ' + N.map((x) => x.titulo).join(' · '));
    ok(!graves().length, '2e) Sin errores' + (graves().length ? ': ' + graves().slice(0, 4).join(' | ') : ''));

    /* 3) Recorrido a 320 px, oscuro */
    const mira = async (q, que) => { await q.waitForTimeout(900); const e = graves(), ancho = await t.anchoOk(q), n = await q.evaluate(() => (document.querySelector('.view.on') || document.body).innerText.trim().length); t.errores.length = 0; return e.length || !ancho || n < 20 ? [que + (ancho ? '' : ' se sale del ancho') + (n < 20 ? ' vacía' : '') + (e.length ? ' ' + e.slice(0, 2).join(' | ') : '')] : []; };
    let F = []; await p.emulateMedia({ colorScheme: 'dark' }); t.errores.length = 0;
    const V = ['hoy', 'pedidos', 'pendientes', 'mas', 'tablero', 'metas', 'cerebro', 'diario', 'panel'];
    for (const v of V) { await ir(v); await sinGuia(p); F = F.concat(await mira(p, v)); }
    for (const v of ['notas', 'check']) { await ir('pendientes'); await p.click('[data-tv="' + v + '"]'); F = F.concat(await mira(p, v)); }
    await p.screenshot({ path: path.join(__dirname, 'capturas', 'g234-pendientes.png') }); await ir('hoy'); await p.screenshot({ path: path.join(__dirname, 'capturas', 'g234-hoy.png') });
    const q = A.page; await q.emulateMedia({ colorScheme: 'dark' });
    await q.goto(t.base + '/app/#hoy'); await q.waitForTimeout(2500); await sinGuia(q); F = F.concat(await mira(q, 'admin: hoy'));
    await q.evaluate(() => { location.hash = 'estudio'; }); F = F.concat(await mira(q, 'admin: estudio'));
    await q.goto(t.base + '/admin/'); await q.waitForTimeout(2500);
    const P = await q.locator('nav.tabs button[data-v], nav.cfx-barra button[data-v]').evaluateAll((L) => [...new Set(L.map((b) => b.dataset.v))]);
    for (const v of P) { await sinGuia(q); await q.evaluate((x) => document.querySelector('nav button[data-v="' + x + '"]').click(), v); F = F.concat(await mira(q, 'Panel: ' + v)); }
    ok(!F.length && P.length >= 7, '3) Recorrido: ' + V.length + ' direcciones de /app/, notas, checklists, estudio y Panel (' + P.join(', ') + ')' + (F.length ? '\n   ' + F.join('\n   ') : ' sin errores'));
  } catch (e) { await Promise.all(t.browser.contexts().map((c, i) => c.pages()[0] && c.pages()[0].screenshot({ path: path.join(__dirname, 'capturas', 'g234-falla' + i + '.png') }).catch(() => {}))); throw e; } finally { await t.cerrar(); }
}
if (require.main === module) (async () => {
  let n = 0; const ok = (c, m) => { if (!c) n++; console.log((c ? '✓ ' : '✗ ') + m); };
  if (process.argv[2] === 'frases') { const mal = frases(); ok(!mal.length, 'frases: ' + (FRASES.length + VARIAS.length) + (mal.length ? '\n' + mal.join('\n') : '')); }
  else await generales(ok).catch((e) => ok(false, 'se cayó: ' + e.stack.split('\n').slice(0, 4).join(' ')));
  console.log(n ? '❌ ' + n + ' falla(s)' : '✅ G234 OK'); process.exit(n ? 1 : 0);
})();
