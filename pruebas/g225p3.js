// G225 3/6 · 🎯 Pulido de Despega, Reservaki y BiciTaller: 3 verificaciones, FALLAN con lo viejo:
//   1) Reservaki, camino real (reservar → cupón → mover → anular): el abono nunca queda mayor que el total; con y sin cuenta, y el servicio "a consultar" ($0) no cambia;
//      lo pagado de más con saldo a favor vuelve; al mover se libera la hora de antes y al anular vuelve el saldo justo;
//   2) el ☰ Más de cada cuenta a 320 px: el cliente no ve el Asistente del negocio; el trabajador no ve "Pasar a PRO" ni lo que no puede abrir (mecánico: Clientes)
//      y el vendedor de Despega tiene su ☰ Más en la barra;
//   3) nada escrito a medias ni salido de su lugar a 320 px: Guía de tallas sin "null", pestañas de la tienda dentro de su botón, rubro propio que no se pierde.
// Las pantallas, una por una: pulido.js. Uso: node g225p3.js   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
process.env.ANCHO = '320';
const { exec } = require('child_process'), { abrir } = require('./h'), H = (process.env.RAIZ || '/home/user') + '/';
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + JSON.stringify(x).slice(0, 1500))); };
const base = (repo, db) => new Promise((si, no) => exec(__dirname + '/base.sh ' + H + repo + ' ' + db, { maxBuffer: 1 << 28 }, (e, a, b) => (e ? no(new Error(b.slice(-300))) : si())));
const CEL = require('./celular').APPS, mal = { cupon: [], menu: [], texto: [] };
const probar = async (repo, fn) => { const db = 'g225p3_' + repo; await base(repo, db); const t = await abrir(H + repo, db, { dialogosApp: true }); try { await fn(t, t.sim.su); } catch (e) { Object.values(mal)[repo === 'reservaki' ? 0 : 1].push(repo + ': ' + e.message.slice(0, 300)); } await t.cerrar(); };
const entrar = async (t, mail) => {
  const { page: p } = await t.nuevo(); await p.goto(t.base + '/'); await p.waitForTimeout(1200);
  await p.fill('input[type=email]:visible', mail); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500); await t.sinModales(p); return p;
};
// Las opciones del ☰ Más, tocando el último botón de la barra (el que se llama Más).
const menu = async (t, p) => {
  const b = p.locator('nav.cfx-barra > :not(.cfx-oculto)').filter({ hasText: /Más\s*$/ }).last(); if (!(await b.count())) return null;
  await b.evaluate((x) => x.click()); await p.waitForTimeout(2500); await t.sinModales(p);
  return p.evaluate(() => [...document.querySelectorAll('.cfx-aj-w .cfx-fila')].map((x) => (x.querySelector('.cfx-fila-t b') || x).textContent.trim()));
};
const revisa = (quien, L, no) => { if (!L || !L.length) return mal.menu.push(quien + ': sin ☰ Más'); const x = L.filter((o) => no.test(o)); if (x.length) mal.menu.push(quien + ' ve ' + x.join(' y ')); };

const reservaki = (t, su) => CEL.barberia.cuentas(t).then(async () => {
  const id = async (m) => (await su('select id from public.profiles where email = $1', [m]))[0].id, cli = await id('cli@x.cl'), bar = await id('barbero@x.cl'), due = await id('dueno@x.cl');
  await su("update public.barberias set abono = 6000"); await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ($1, 'cupones', now() + interval '9 days', 'pago') on conflict do nothing", [due]);
  await su("insert into public.cfx_descuentos (owner_id, codigo, porcentaje) values ($1, 'OCHENTA', 80)", [due]);
  const s = (await su('update public.servicios set precio = 10000 where id = (select id from public.servicios order by nombre limit 1) returning id'))[0].id;
  const como = async (u, q, v) => (await su('select ' + q + ' r from (select set_config(\'request.jwt.claim.sub\', $1, true)) z', [u].concat(v || [])))[0].r;
  // Martes a las 12:00 de Chile de la semana que viene (y las horas que siguen).
  const h = async (n) => (await su("select ((date_trunc('week', now() at time zone 'America/Santiago') + interval '8 days 12 hours' + make_interval(hours => $1)) at time zone 'America/Santiago')::text t", [n]))[0].t;
  const saldo = async () => +(await su('select saldo from public.profiles where id = $1', [cli]))[0].saldo, C = (q, v, x) => { if (JSON.stringify(v) !== JSON.stringify(x)) mal.cupon.push(q + ': ' + JSON.stringify(v)); };
  const reservar = async (n) => { const r = await como(cli, 'public.reservar($2, $3, $4::uuid[])', [bar, await h(n), [s]]); return (await su('select id, token from public.reservas where id = $1', [r.id]))[0]; };
  const ver = async (x) => { const r = (await su('select * from public.reservas where id = $1', [x]))[0]; return [r.estado, r.total, r.abono]; };
  // con cuenta, 80 %: total 2.000 y abono 2.000 (antes seguía pidiendo 6.000)
  const a = await reservar(0); C('parte esperando el abono', await ver(a.id), ['esperando_abono', 10000, 6000]);
  await como(cli, 'public.reserva_cupon($2, $3)', [a.token, 'OCHENTA']); C('80 %', await ver(a.id), ['esperando_abono', 2000, 2000]);
  await su("update public.reservas set estado = 'agendada', confirmada_at = now(), pagado_con = 'transferencia', expira_at = null where id = $1", [a.id]);
  // mover: la hora de antes queda libre
  await como(cli, 'to_jsonb(public.reagendar_mia($2, $3))', [a.id, await h(3)]); C('movida', new Date((await su('select inicio from public.reservas where id = $1', [a.id]))[0].inicio).getTime(), new Date(await h(3)).getTime());
  await su("update public.reservas set estado = 'atendida' where id = $1", [a.id]);  // el cliente gratis tiene 1 hora activa a la vez
  // con saldo a favor: 6.000 pagados con saldo, cupón de 80 % → vuelven 4.000; al anular a tiempo vuelve el resto
  await su('update public.profiles set saldo = 6000 where id = $1', [cli]); const b = await reservar(0);  // la misma hora que se liberó al mover
  C('pagó con saldo', await saldo(), 0); await como(cli, 'public.reserva_cupon($2, $3)', [b.token, 'OCHENTA']); C('saldo de vuelta', [await saldo()].concat((await ver(b.id)).slice(1)), [4000, 2000, 2000]);
  await como(cli, 'public.anular_mia($2)', [b.id]); const rz = (await su('select estado, abono_destino from public.reservas where id = $1', [b.id]))[0]; C('anulada', [rz.estado, rz.abono_destino === 'saldo' ? await saldo() : 6000], ['anulada', 6000]);
  // sin cuenta: igual; y un servicio "a consultar" (total $0) sigue pidiendo su abono
  const sin = async (n, tel) => { const g = await como('', "public.reservar_invitado('hermanos', $2, $3, $4::uuid[], 'Luis Soto', $5)", [bar, await h(n), [s], tel]); const r = (await su('select id from public.reservas where token = $1', [g.token]))[0]; return { id: r.id, token: g.token }; };
  const g = await sin(1, '+56987654321'); await como('', 'public.reserva_cupon($2, $3)', [g.token, 'OCHENTA']); C('sin cuenta', await ver(g.id), ['esperando_abono', 2000, 2000]);
  const z = await sin(4, '+56912312312'); await su('update public.reservas set total = 0 where id = $1', [z.id]); await como('', 'public.reserva_cupon($2, $3)', [z.token, 'OCHENTA']); C('a consultar', await ver(z.id), ['esperando_abono', 0, 6000]);
  revisa('barbero', await menu(t, await entrar(t, 'barbero@x.cl')), /Pasar a PRO/); revisa('cliente de Reservaki', await menu(t, await entrar(t, 'cli@x.cl')), /Asistente/);
});

const despega = (t, su) => CEL.Aplicaciones.cuentas(t).then(async () => {
  const u = (await su("select id from public.profiles where email = 'tienda@x.cl'"))[0].id; await su("update public.cfx_config set valor = valor || '{\"activo\": true}' where clave = 'modulos_venta'");
  await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '9 days', 'pago' from public.cfx_modulos_registro on conflict do nothing", [u]);
  await su("insert into public.user_invites (email, nombre, role, negocio_id) values ('equipo@x.cl', 'Marta', 'equipo', $1)", [u]); await t.sim.crearUsuario('equipo@x.cl', 'clave123');
  await su("update public.profiles set terms_at = now()"); await su("update public.profiles set rubro = 'Lanas y telares' where id = $1", [u]);
  await Promise.all([
    (async () => { revisa('vendedor', await menu(t, await entrar(t, 'equipo@x.cl')), /Pasar a PRO|Mi plan/); })(),
    (async () => { const p = await entrar(t, 'cli@x.cl'); revisa('cliente de Despega', await menu(t, p), /Asistente/); await p.goto(t.base + '/apps/catalogo/'); await p.waitForTimeout(2500);
      const x = await p.evaluate(() => [...document.querySelectorAll('.seg [role=tab]')].filter((b) => { const r = document.createRange(), q = b.getBoundingClientRect(); r.selectNodeContents(b); const z = r.getBoundingClientRect(); return z.left < q.left - 1 || z.right > q.right + 1; }).map((b) => b.textContent.trim())); if (x.length) mal.texto.push('pestaña salida: ' + x); })(),
    (async () => { const p = await entrar(t, 'tienda@x.cl'); await p.evaluate(() => { location.hash = '#tienda'; }); await p.waitForTimeout(2500); const v = await p.evaluate(() => [...document.querySelectorAll('select')].map((s) => s.value).includes('Lanas y telares')); if (!v) mal.texto.push('rubro propio en blanco');
      const z = await p.evaluate(async () => { const d = document.createElement('div'); document.body.appendChild(d); await CFX_TALLAS.publico(d, { llave: 'x', rpc: async () => ({ guias: ['ropa', 'bici'], tablas: {}, nota: '' }) }); d.querySelector('details').open = true; await new Promise((r) => setTimeout(r, 400)); return d.innerText; }).catch((e) => 'error ' + e.message); if (/null|^error/.test(z) || !z) mal.texto.push('tallas: ' + z.slice(-80)); })()
  ]);
});

const bicitaller = async (t, su) => {
  await t.sim.crearUsuario('taller@x.cl', 'clave123', { rol: 'taller', taller_nombre: 'Taller Sur', nombre: 'Ana' }); const a = (await su('select id, owner_id from public.talleres limit 1'))[0];
  for (const [m, r] of [['mecanico@x.cl', 'equipo'], ['ciclista@x.cl', 'cliente']]) { await su('insert into public.invitaciones (email, nombre, rol, taller_id) values ($1, $2, $3, $4)', [m, 'Max', r, a.id]); await t.sim.crearUsuario(m, 'clave123'); }
  await su("update public.perfiles set puesto = 'mecanico' where email = 'mecanico@x.cl'"); await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ($1, 'ia', now() + interval '9 days', 'pago') on conflict do nothing", [a.owner_id]);
  await su("update public.cfx_config set valor = valor || '{\"activo\": true}' where clave = 'modulos_venta'"); await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'");
  revisa('mecánico', await menu(t, await entrar(t, 'mecanico@x.cl')), /^Clientes$|Pasar a PRO/); revisa('ciclista', await menu(t, await entrar(t, 'ciclista@x.cl')), /Asistente/);
};
(async () => {
  await Promise.all([probar('reservaki', reservaki), probar('despegapyme', despega), probar('bicitaller', bicitaller)]);
  ok(!mal.cupon.length, '1) Reservaki: cupón → abono justo (con y sin cuenta) · saldo de vuelta · mover y anular', mal.cupon);
  ok(!mal.menu.length, '2) ☰ Más por cuenta: cada uno ve solo lo suyo (cliente, vendedor, barbero, mecánico)', mal.menu);
  ok(!mal.texto.length, '3) 320 px: tallas sin "null", pestañas en su lugar, rubro propio visible', mal.texto);
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g225p3 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
