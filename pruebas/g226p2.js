// G226 2/6 · Bases de datos: plata, stock, dos personas a la vez y fechas en hora de Chile. Una verificación por error corregido: FALLAN con lo viejo.
// "A la vez" es de verdad: 2 conexiones; la 1ª llama y no cierra, la 2ª llama, recién ahí cierra la 1ª.
// "De noche": se repite con el reloj de la conexión en UTC+14 y UTC−12 (uno de los dos siempre está en otro día que Chile).
// Uso: node g226p2.js [app]   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
process.env.MOD = '1';
const { execSync } = require('child_process'), { randomUUID: id } = require('crypto'), { crear } = require('./sim'), { APPS: PUL } = require('./pulido');
const H = (process.env.RAIZ || '/home/user') + '/', V = process.env.RAIZ ? 'v' : ''; let f = 0;
const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + (x instanceof Error ? x.stack : JSON.stringify(x === undefined ? null : x) || '').slice(0, 700))); };
const HOY = "(now() at time zone 'America/Santiago')::date", ZONAS = ['Pacific/Kiritimati', 'Etc/GMT+12'], MES0 = "(date_trunc('month', now(), 'UTC') + interval '1 hour')"; // día 1 a la 01:00 UTC = todavía el mes pasado en Chile
async function base(repo, clave) {
  const db = 'g226p2' + V + '_' + repo; execSync(`${__dirname}/base.sh ${H}${repo} ${db}`, { stdio: 'ignore' });
  const sim = crear({ db, log: () => {} }), su = sim.su, t = { sim }; await PUL[clave].cuentas(t);
  const uid = async (m) => (await su('select id from auth.users where email = $1', [m]))[0].id;
  const con = async (u, tz) => { const c = await sim.pool.connect(); await c.query('begin'); await c.query("select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)", [u || '', JSON.stringify(u ? { sub: u, role: 'authenticated' } : { role: 'anon' })]);
    if (tz) await c.query(`set local timezone = '${tz}'`); return c; };
  const ll = (c, x) => c.query(`select ${x[1]} r`, x[2] || []).then((r) => ({ r: r.rows[0].r }), (e) => ({ e: e.message }));
  const como = async (u, sql, v, tz) => { const c = await con(u, tz), r = await ll(c, [u, sql, v]); await c.query(r.e ? 'rollback' : 'commit'); c.release(); return r; };
  const dos = async (a, b) => { const x = await con(a[0]), y = await con(b[0]), r1 = await ll(x, a), p = ll(y, b); await new Promise((z) => setTimeout(z, 400)); await x.query(r1.e ? 'rollback' : 'commit'); const r2 = await p; await y.query(r2.e ? 'rollback' : 'commit'); x.release(); y.release(); return [r1, r2]; };
  const noche = async (u, sql, v) => { const o = []; for (const z of ZONAS) o.push(await como(u, sql, v, z)); return o; };
  return { su, sim, uid, como, dos, noche, uno: async (s, v) => Object.values((await su(s, v))[0] || {})[0], hoy: (await su(`select ${HOY}::text h`))[0].h };
}
const bien = (r) => !r.e && !(r.r && r.r.ok === false), J = JSON.stringify;
const PRUEBAS = {
  async despegapyme() {
    const t = await base('despegapyme', 'despega'), { su, uno, dos, como, noche } = t, n = await t.uid('tienda@x.cl');
    const prod = (k, st, op) => su("insert into public.catalog_items (owner_id, client_key, nombre, precio, stock, opciones) values ($1,$2,$2,1000,$3,$4)", [n, k, st, op || '']);
    const P = (items, cup) => [null, "public.guardar_pedido($1, null, 'Ana', '+56911112222', $2, 'retiro', null, '', $3, 'ahora')", [n, J(items), cup || null]];
    await prod('ult', 1); let r = await dos(P([{ clave: 'ult', cant: 1 }]), P([{ clave: 'ult', cant: 1 }]));
    ok(bien(r[0]) && !bien(r[1]) && /agotado/.test(J(r[1])), '🛍️ dos clientes a la vez por la última unidad: solo uno la compra', r);
    await prod('rep', 3); r = await como(null, 'public.armar_pedido($1, $2)', [n, J([{ clave: 'rep', cant: 2 }, { clave: 'rep', cant: 2 }])]); const r3 = await como(null, 'public.armar_pedido($1, $2)', [n, J([{ clave: 'rep', cant: 2 }, { clave: 'rep', cant: 1 }])]);
    ok(r.r.error && r3.r.lineas, '🛍️ el mismo producto en 2 líneas cuenta junto', [r, r3]);
    await prod('col', 9, 'Rojo,Azul'); await su("insert into public.variantes (owner_id, clave, nombre, stock) values ($1,'col','Rojo',3),($1,'col','Azul',3)", [n]);
    const c4 = await como(null, 'public.armar_pedido($1, $2)', [n, J([{ clave: 'col', cant: 2, opcion: 'Rojo' }, { clave: 'col', cant: 2, opcion: 'Rojo' }])]), c5 = await como(null, 'public.armar_pedido($1, $2)', [n, J([{ clave: 'col', cant: 3, opcion: 'Rojo' }, { clave: 'col', cant: 3, opcion: 'Azul' }])]);
    ok(c4.r.error && c5.r.lineas, '🛍️ la misma opción en 2 líneas cuenta junto; dos opciones distintas, no', [c4, c5]);
    const ped = async (k, est, desc) => uno("insert into public.pedidos (negocio_id, lineas, subtotal, total, entrega, estado, stock_descontado, token) values ($1,$2,2000,2000,'retiro',$3,$4,left(replace(gen_random_uuid()::text,'-',''),24)) returning id", [n, J([{ clave: k, nombre: k, cant: 2, precio: 1000, subtotal: 2000 }]), est, !!desc]);
    const st = (k) => uno('select stock from public.catalog_items where owner_id = $1 and client_key = $2', [n, k]);
    await prod('pre', 5); let p = await ped('pre', 'recibido'); r = await dos([n, "public.actualizar_pedido($1,'preparando')", [p]], [n, "public.actualizar_pedido($1,'listo')", [p]]);
    ok(await st('pre') === 3, '📦 dos del equipo mueven el mismo pedido: el stock baja una vez', [r, await st('pre')]);
    await prod('rev', 5); p = await ped('rev', 'en_revision'); r = await dos([n, 'public.revisar_comprobante($1, true, null)', [p]], [n, 'public.revisar_comprobante($1, true, null)', [p]]);
    ok(await st('rev') === 3 && !!r[1].e, '🧾 dos aprueban el mismo comprobante: el stock baja una vez', [r, await st('rev')]);
    await prod('can', 5); p = await ped('can', 'preparando', true); const tk = await uno('select token from public.pedidos where id = $1', [p]);
    r = await dos([n, "public.actualizar_pedido($1,'cancelado')", [p]], [null, 'public.cancelar_pedido($1)', [tk]]);
    ok(await st('can') === 7, '❌ la tienda y el cliente cancelan a la vez: el stock vuelve una vez', [r, await st('can')]);
    p = await ped('can', 'pagando'); await su("update public.pedidos set retenido_hasta = now() + interval '20 minutes' where id = $1", [p]); const tk2 = await uno('select token from public.pedidos where id = $1', [p]);
    r = await dos([null, 'public.cancelar_pedido($1)', [tk2]], [null, 'public.subir_comprobante($1, $2)', [tk2, 'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUgAA'.repeat(20)]]);
    ok(await uno('select estado from public.pedidos where id = $1', [p]) === 'cancelado', '❌ un pedido cancelado no revive al subir el comprobante a la vez', r);
    await prod('gif', null); await su("insert into public.cfx_giftcards (negocio, codigo, monto, saldo, vence) values ($1, 'GGGG2226', 1000, 1000, current_date + 90)", [n]);
    r = await dos(P([{ clave: 'gif', cant: 1 }], 'GGGG2226'), P([{ clave: 'gif', cant: 1 }], 'GGGG2226'));
    ok(+await uno("select coalesce(sum(gift_monto), 0)::int from public.pedidos where negocio_id = $1 and gift_monto > 0", [n]) === 1000, '🎁 el saldo de una gift card no se usa en dos pedidos a la vez', r);
    const lim = await uno("select public.limite($1, 'pedidos_mes')::int", [n]);
    if (lim < 1e5) { await su(`insert into public.pedidos (negocio_id, lineas, subtotal, total, entrega, estado, created_at) select $1, '[]', 1, 1, 'retiro', 'entregado', ${MES0} from generate_series(1, $2)`, [n, lim]); r = await como(null, 'public.armar_pedido($1, $2)', [n, J([{ clave: 'gif', cant: 1 }])]); ok(!r.r.error, '📅 el máximo del mes cuenta desde el día 1 en Chile', r); }
    // --- Núcleo (igual en las 6)
    await su(`insert into public.cfx_cupones (codigo, pct, vence) values ('HOY226', 20, ${HOY}), ('AYER226', 20, ${HOY} - 1)`);
    r = [await noche(n, "public.cfx_cupon_ver('HOY226')"), await noche(n, "public.cfx_cupon_ver('AYER226')")];
    ok(r[0].every((x) => x.r === 20) && r[1].every((x) => x.e), '🏷️ un cupón de Premium sirve todo su último día en Chile', r);
    await su(`insert into public.cfx_descuentos (owner_id, codigo, porcentaje, hasta) values ($1,'TI226',10,${HOY}),($1,'TA226',10,${HOY} - 1)`, [n]);
    r = [await noche(n, "public.cfx_desc_pct($1,'TI226')", [n]), await noche(n, "public.cfx_desc_pct($1,'TA226')", [n])];
    ok(r[0].every((x) => x.r === 10) && r[1].every((x) => x.r === null), '🏷️ un cupón de la tienda sirve todo su último día en Chile', r);
    r = await noche(n, "public.cfx_garantia_guardar('{\"que\":\"Polera\",\"nombre\":\"Ana\",\"meses\":3}')");
    ok(r.every((x) => x.r && x.r.desde === t.hoy), '🛡️ la garantía parte el día de hoy en Chile', r);
    const g = await uno(`insert into public.cfx_garantias (negocio, que, desde, hasta) values ($1, 'Vence hoy', ${HOY} - 30, ${HOY}) returning token`, [n]);
    const dias = await noche(n, 'public.cfx_garantia_ver($1)', [g]), rec = []; for (const z of ZONAS) { rec.push(await como(null, "public.cfx_garantia_reclamar($1, 'se rompió')", [g], z)); await su("update public.cfx_garantias set reclamo = '' where token = $1", [g]); }
    ok(dias.every((x) => x.r.dias === 0) && rec.every(bien), '🛡️ la garantía se puede usar todo su último día', [dias.map((x) => x.r && x.r.dias), rec]);
    await su(`insert into public.cfx_giftcards (negocio, codigo, monto, saldo, vence, created_at) values ($1, 'MMMM2226', 1500, 0, current_date + 90, ${MES0})`, [n]);
    r = await como(n, 'public.cfx_giftcard_lista()'); ok(r.r && r.r.vendido_mes === 1000, '🎁 lo vendido del mes cuenta el mes de Chile', r.r ? r.r.vendido_mes : r);
    await su(`insert into public.cfx_pagos (cuenta, rol, periodo, monto, medio, estado, creado, resuelto) values ($1,'negocio','mensual',555,'link','aprobado',${MES0},${MES0})`, [n]);
    r = await como(await uno("select id from auth.users where email like '%@gmail.com' limit 1"), 'public.cfx_series(2)'); ok(r.r && r.r.length === 2 && r.r[0].ingresos === 555 && r.r[1].ingresos === 0, '📈 la serie de ingresos parte el mes en Chile', r);
    await su("insert into public.cfx_modulos_cupones (codigo, tipo, valor, usos_max) values ('MES226','meses',1,1)"); const mod = await uno("select modulo from public.cfx_modulos_negocio m where negocio = $1 and public.cfx_modulo_nota(modulo) is null limit 1", [n]), h0 = await uno('select hasta from public.cfx_modulos_negocio where negocio = $1 and modulo = $2', [n, mod]);
    r = await dos([n, "public.cfx_modulo_cupon_usar('MES226', $1)", [mod]], [n, "public.cfx_modulo_cupon_usar('MES226', $1)", [mod]]); const h1 = await uno('select hasta from public.cfx_modulos_negocio where negocio = $1 and modulo = $2', [n, mod]);
    ok(bien(r[0]) && !!r[1].e && (h1 - h0) / 864e5 < 32, '🏷️ un cupón de 1 uso no se usa 2 veces a la vez', [r, h0, h1]);
    const pg = [n, "public.cfx_pago_pedir('mensual', 5000, 'transferencia', $1)", ['data:image/png;base64,' + 'A'.repeat(300)]]; r = await dos(pg, pg);
    ok(await uno("select count(*)::int from public.cfx_pagos where cuenta = $1 and estado = 'pendiente'", [n]) === 1, '💳 doble toque al enviar el pago: queda 1 pago por revisar', r);
    const en = await como(n, "public.cfx_encargo_guardar('{\"que\":\"Zapatos\",\"nombre\":\"Ana\",\"tel\":\"+56911112222\",\"precio\":\"10000\",\"abono\":\"4000\"}')"), e1 = await como(n, "public.cfx_encargo_estado($1,'entregado',60000)", [en.r && en.r.id]), e2 = await como(n, "public.cfx_encargo_estado($1,'entregado',6000)", [en.r && en.r.id]);
    ok(/pasa del precio/.test(e1.e || '') && bien(e2), '📦 al entregar un encargo no se cobra más que el precio', [en, e1, e2]);
    return t;
  },
  async reservaki() {
    const t = await base('reservaki', 'reservaki'), { su, uno, dos, noche } = t, d = await t.uid('dueno@x.cl'), b = await t.uid('barbero@x.cl'), c = await t.uid('cli@x.cl'), bar = await uno('select id from public.barberias where owner_id = $1', [d]), sv = await uno("select id from public.servicios where nombre = 'Corte'");
    await su('update public.barberias set abono = 5000 where id = $1', [bar]); await su('update public.profiles set saldo = 5000 where id = $1', [c]);
    const horas = []; for (let i = 0; i < 14 * 12 && horas.length < 2; i++) { const h = new Date(Math.ceil(Date.now() / 36e5 + 26 + i * 2) * 36e5).toISOString(); const r = await t.como(c, 'public.armar_reserva($1,$2,$3,$4,false)', [bar, b, h, [sv]]); if (r.r) horas.push(h); }
    const R = (h) => [c, 'public.reservar($1,$2,$3)', [b, h, [sv]]], r = await dos(R(horas[0]), R(horas[1])), q = await su("select estado, pagado_con from public.reservas where cliente_id = $1 and estado in ('agendada','esperando_abono')", [c]), sal = await uno('select saldo from public.profiles where id = $1', [c]), lim = await uno("select public.limite('activas', false)::int");
    ok(horas.length === 2 && q.length === Math.min(2, lim) && q.filter((x) => x.pagado_con === 'saldo').length === 1 && !/check|constraint/.test(J(r)) && sal === 0, '✂️ dos reservas a la vez de la misma persona: el saldo paga una y se respeta el máximo de horas', [horas, lim, q, sal, r]);
    await su('delete from public.lista_espera'); await su(`insert into public.lista_espera (barberia_id, cliente_id, fecha) select $1, $2, ${HOY} from generate_series(1, 5)`, [bar, c]).catch(async () => { for (let i = 0; i < 5; i++) await su(`insert into public.lista_espera (barberia_id, cliente_id, barbero_id, fecha) values ($1,$2,(select id from public.profiles order by id offset ${i} limit 1),${HOY})`, [bar, c]); });
    const e = await noche(c, `public.unirse_espera(${HOY} + 3, null)`); await su('update public.lista_espera set fecha = fecha - 1'); const e2 = await noche(c, `public.unirse_espera(${HOY} + 3, null)`);
    ok(e.every((x) => /Máximo 5/.test(x.e || '')) && e2.every(bien), '⏳ el máximo de la lista de espera cuenta el día de Chile', [e, e2]);
    const lo = await uno("select public.limite('ofertas', false)::int"); if (lo < 100) { await su(`insert into public.ofertas (barberia_id, titulo, hasta) select $1, 'O', ${HOY} from generate_series(1, $2)`, [bar, lo]); const o = await noche(d, "public.guardar_oferta('{\"titulo\":\"Otra\"}', false)"); await su('update public.ofertas set hasta = hasta - 1'); const o2 = []; for (const z of ZONAS) { o2.push(await t.como(d, "public.guardar_oferta('{\"titulo\":\"Otra\"}', false)", [], z)); await su("delete from public.ofertas where titulo = 'Otra'"); }
      ok(o.every((x) => /oferta/.test(x.e || '')) && o2.every(bien), '🏷️ el máximo de ofertas cuenta el día de Chile', [o, o2]); }
    return t;
  },
  async bicitaller() {
    const t = await base('bicitaller', 'bicitaller'), { su, uno, dos, como } = t, d = await t.uid('taller@x.cl'), T = await uno('select id from public.talleres where owner_id = $1', [d]);
    await su("update public.talleres set dias = '{0,1,2,3,4,5,6}', abre = '09:00', cierra = '19:00', colacion_desde = null, colacion_hasta = null, bloque_min = 60, cupos = 1, meses_mantencion = 6 where id = $1", [T]);
    const poner = async (h, dia, est, ab) => (await su(`insert into public.reservas (taller_id, fecha, hora, hora_fin, nombre, telefono, tel_norm, estado, abono_monto, abono_estado, token) values ($1, ${HOY} + $2::int, $3::time, $3::time + interval '1 hour', 'Ana', '+56911112222', $4, $5, 5000, $6, replace(gen_random_uuid()::text,'-','')) returning id, token`, [T, dia, h, String(Math.random()).slice(2, 11), est, ab]))[0];
    let x = await poner('10:00', 5, 'confirmada', 'pagado'), r = await dos([null, 'public.reserva_cancelar($1)', [x.token]], [null, `public.reserva_reagendar($1, ${HOY} + 6, '11:00')`, [x.token]]), q = (await su('select estado, abono_estado from public.reservas where id = $1', [x.id]))[0];
    ok(q.estado === 'cancelada' && q.abono_estado === 'devolver', '🚲 una reserva cancelada no revive al reagendar a la vez', [q, r]);
    x = await poner('12:00', 5, 'confirmada', 'pagado'); r = await dos([null, 'public.reserva_cancelar($1)', [x.token]], [null, 'public.reserva_cancelar($1)', [x.token]]);
    ok(bien(r[0]) && !bien(r[1]), '🚲 cancelar con doble toque: la segunda avisa que ya está', r);
    const pm = []; for (const z of ZONAS) { x = await poner('15:00', 0, 'lista', 'pagado'); await como(d, "public.taller_estado($1,'completada')", [x.id], z); pm.push(await uno('select proxima_mantencion from public.reservas where id = $1', [x.id])); await su('delete from public.reservas where id = $1', [x.id]); }
    const esp = await uno(`select (${HOY} + interval '6 months')::date`); ok(pm.every((y) => y === esp), '🔧 la próxima mantención se cuenta desde hoy en Chile', [pm, esp]);
    await su("insert into public.recordatorios_cliente (taller_id, tel_norm, nombre, desde, hechos) values ($1, '911110000', 'Ana', current_date, 0)", [T]).catch(() => {});
    const rv = await t.noche(d, "public.taller_recordatorio_ver('+56922223333')"); ok(rv.every((y) => y.r && y.r.desde === t.hoy), '🔔 el recordatorio parte el día de hoy en Chile', rv);
    const dow = await uno(`select extract(dow from ${HOY} + 8)::int`); await su(`update public.talleres set horarios = jsonb_build_object($2::text, '{"abre":"09:00","cierra":"19:00","bloque":30}'::jsonb) where id = $1`, [T, dow]);
    const sv = await uno("insert into public.servicios (taller_id, nombre, precio, duracion_min) values ($1,'Rápido',5000,30) returning id", [T]), m1 = await como(d, `public.taller_reserva_manual(${HOY} + 8, '10:00', $1, 'Ana', '+56911112222', '', '', false)`, [sv]), m2 = await como(d, `public.taller_reserva_manual(${HOY} + 8, '10:30', $1, 'Eva', '+56911113333', '', '', false)`, [sv]);
    ok(bien(m1) && bien(m2), '🕐 un día con bloques de 30 min: el servicio de 30 no ocupa 60', [m1, m2]);
    await su(`insert into public.links_pago (taller_id, tipo, activo, url) values ($1,'abono',true,'https://x.cl/a')`, [T]).catch(() => {});
    const lm = await uno("select coalesce((public.limite_taller($1, 'reservas_mes'))::int, 30)", [T]); const mr0 = (await como(d, 'public.taller_estadisticas()')).r;
    await su(`insert into public.reservas (taller_id, fecha, hora, hora_fin, nombre, estado, origen, created_at, completada_at, total) values ($1, ${HOY} - 40, '10:00', '11:00', 'Vieja', 'completada', 'online', ${MES0}, ${MES0}, 999)`, [T]); const mr1 = (await como(d, 'public.taller_estadisticas()')).r;
    ok(mr0 && mr1 && +mr0.mes_ingresos === +mr1.mes_ingresos && +mr0.mes_reservas === +mr1.mes_reservas, '📊 los ingresos del mes parten el día 1 en Chile', [lm, mr0 && mr0.mes_ingresos, mr1 && mr1.mes_ingresos]);
    return t;
  },
  async billetera() {
    const t = await base('billetera', 'billetera'), { su, uno, dos, como } = t, d = await t.uid('dueno@x.cl'), n = await uno('select id from public.negocios where dueno = $1', [d]);
    const cli = async (nom) => { await como(d, "public.crear_cliente($1, '', null, null, '', null, '1234', 0, true, true)", [nom]); return uno('select id from public.clientes where nombre = $1', [nom]); };
    const fiado = async (c, m, i) => { const u = id(), c1 = await como(d, "privado.mov_insertar($1,$2,$3,'cargo',$4,null,'Pan',null,now(),null,null,false,true)", [n, u, c, m]); if (c1.e) throw new Error(c1.e); return u; };
    const sal = async (c) => +(await uno('select saldo from public.clientes where id = $1', [c]));
    await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [n]);
    let c = await cli('Rosa Uno'), a = await fiado(c, 1000), b = await fiado(c, 2500), r = await dos([d, "public.anular_movimiento($1,'me equivoqué')", [a]], [d, "public.anular_movimiento($1,'me equivoqué')", [b]]);
    ok(await sal(c) === 0, '💰 dos anulaciones a la vez: el saldo queda en 0', [await sal(c), r]);
    c = await cli('Rosa Dos'); a = await fiado(c, 1000); await fiado(c, 2500); const P = () => [d, "public.pagar_fiado($1,$2,1000,'efectivo',null,true)", [id(), a]]; r = await dos(P(), P());
    ok(await sal(c) === 2500 && /ya está pagado/.test(r[1].e || ''), '💰 dos personas cobran el mismo fiado: se anota una vez', [await sal(c), r]);
    const e31 = await uno(`select (make_date(extract(year from ${HOY})::int + 1, 1, 31))::text`), y = +e31.slice(0, 4); await como(d, "public.cpp_guardar(null,'Arriendo','',50000,$1::date,true)", [e31]);
    const ven = []; for (let i = 0; i < 3; i++) { const p = (await su("select id, vence from public.cuentas_pagar where negocio = $1 and estado = 'pendiente' and proveedor = 'Arriendo'", [n]))[0]; ven.push(p.vence); await como(d, "public.cpp_pagar($1,'efectivo')", [p.id]); } ven.push(await uno("select vence from public.cuentas_pagar where negocio = $1 and estado = 'pendiente' and proveedor = 'Arriendo'", [n]));
    ok(/-02-2[89]$/.test(ven[1]) && ven[2] === y + '-03-31' && ven[3] === y + '-04-30', '📤 una cuenta mensual del día 31 no se corre después de febrero', ven);
    const o = await t.sim.crearUsuario('otro@x.cl', 'clave123'), n2 = await uno("insert into public.negocios (dueno, nombre) values ($1, 'Botillería Dos') returning id", [o.id]), cx = await uno("insert into public.conexiones (a, b, estado, solicitada_por) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid), 'activa', $1) returning id", [n, n2]);
    await su("insert into public.conexion_movs (id, conexion, autor, tipo, monto, estado) values (gen_random_uuid(),$1,$2,'presto',45000,'confirmado')", [cx, n]); await su("update public.negocios set estado = 'eliminado', eliminar_desde = now() - interval '1 day' where id = $1", [n2]);
    await su('delete from privado.tareas_hechas'); await su('select privado.tarea_horaria()'); const nt = await su("select titulo, cuerpo from public.notificaciones where negocio = $1 and titulo like 'Botillería Dos%'", [n]);
    ok(!(await uno('select count(*)::int from public.negocios where id = $1', [n2])) && nt.length === 1 && /Te quedó debiendo.*45\.000/.test(nt[0].cuerpo), '🤝 si el otro negocio se borra, queda avisado el saldo compartido', nt);
    return t;
  },
  async estacionamiento() {
    const t = await base('estacionamiento', 'estaciona'), { su, uno, dos, como } = t, d = await t.uid('dueno@x.cl'), c = await t.uid('conductor@x.cl'), o = await t.uid('nuevo@x.cl');
    await su('update public.perfiles set verificado = true'); await su("update public.perfiles set premium_hasta = now() + interval '1 year'").catch(() => {}); await su('delete from public.arriendos');
    const lugar = () => uno("insert into public.estacionamientos (dueno, titulo, direccion, lat, lng, precio_hora, precio_dia, precio_mes, estado) values ($1,'L','Calle 1',-33.4,-70.6,1000,8000,60000,'disponible') returning id", [d]);
    await su("insert into public.links_pago (dueno, tipo, slot, url, activo) values ($1,'arriendo',1,'https://x.cl/a',true)", [d]).catch((e) => console.log('link', e.message));
    const S = (u, l, mod, ini, k) => [u, 'public.solicitar_arriendo($1,$2,$3,$4,null)', [l, mod, ini, k]];
    let l = await lugar(), h = new Date(Date.now() + 50 * 36e5).toISOString(), r = await dos(S(c, l, 'hora', h, 2), S(o, l, 'hora', h, 2));
    ok(bien(r[0]) && /ya está reservado/.test(r[1].e || ''), '🅿️ dos personas piden la misma hora a la vez: solo una queda', r);
    await su('delete from public.arriendos'); l = await lugar();
    const ini = (await su(`select x at time zone 'America/Santiago' i, (x + interval '1 month') at time zone 'America/Santiago' fin from generate_series(${HOY} + time '22:00' + interval '2 days', ${HOY} + time '22:00' + interval '170 days', interval '1 day') x where (x + interval '1 month') at time zone 'America/Santiago' <> (x at time zone 'America/Santiago') + interval '1 month' order by abs(extract(epoch from ((x + interval '1 month') at time zone 'America/Santiago') - ((x at time zone 'America/Santiago') + interval '1 month'))) desc limit 1`))[0];
    r = await como(...S(c, l, 'mes', ini.i, 1)); ok(bien(r) && +await uno('select fin from public.arriendos where estacionamiento = $1', [l]) === +ini.fin, '📅 un mes desde una noche de fin de mes no pierde ni gana un día', [ini, r, await uno('select fin from public.arriendos where estacionamiento = $1', [l])]);
    l = await lugar(); const y = +t.hoy.slice(0, 4) + 1, ex = await uno(`insert into public.arriendos (estacionamiento, dueno, arrendatario, modalidad, estado, pago_estado, cantidad, total, monto_pagar, inicio, fin) values ($1,$2,$3,'mes','aceptado','pagado',1,60000,60000,'${y}-01-31 10:00 America/Santiago', (timestamp '${y}-01-31 10:00' + interval '1 month') at time zone 'America/Santiago') returning id`, [l, d, c]);
    const p1 = await como(c, 'public.pedir_extension($1, 1, null)', [ex]), p2 = await como(d, 'public.responder_extension($1, true)', [ex]), fn = await uno("select to_char(fin at time zone 'America/Santiago', 'MM-DD HH24:MI') from public.arriendos where id = $1", [ex]);
    ok(fn === '03-31 10:00', '📅 alargar un mes que partió el 31 no se queda en el 28', [fn, p1, p2]);
    r = await como(d, 'public.borrar_estacionamiento($1)', [l]); const queda = await uno('select count(*)::int from public.arriendos where id = $1', [ex]), l2 = await lugar(), r2 = await como(d, 'public.borrar_estacionamiento($1)', [l2]);
    ok(!!r.e && queda === 1 && !r2.e, '🗑️ no se borra un lugar con una reserva pagada (sin reservas, sí)', [r, queda, r2]);
    const adm = await uno('select id from public.perfiles where es_admin limit 1'), a0 = (await como(adm, 'public.admin_resumen()')).r; await su(`insert into public.pagos (usuario, monto, estado, creado, resuelto) values ($1, 555, 'aprobado', ${MES0}, ${MES0})`, [d]).catch((e) => console.log('pago', e.message)); const a1 = (await como(adm, 'public.admin_resumen()')).r;
    ok(a0 && a1 && a0.ingresos_mes === a1.ingresos_mes, '📊 los ingresos del mes parten el día 1 en Chile', [a0 && a0.ingresos_mes, a1 && a1.ingresos_mes]);
    return t;
  },
  async centromando() {
    const t = await base('centromando', 'cm'), { su, uno } = t, u = await t.uid('socio@x.cl');
    await su('update public.perfiles set visto_at = now() where id = $1', [u]); await su("delete from public.items where owner = $1", [u]);
    await su(`insert into public.items (owner, tipo, titulo, aviso_at) values ($1,'recordatorio','Noche',(${HOY} + 1 + time '21:30') at time zone 'America/Santiago')`, [u]);
    await su(`select public.tareas_periodicas((${HOY} + 1 + time '08:05') at time zone 'America/Santiago')`); const a = await su("select to_jsonb(x)::text j from public.avisos x where to_jsonb(x)::text like '%Buenos días%'").catch(() => su("select to_jsonb(x)::text j from public.notificaciones x where to_jsonb(x)::text like '%Buenos días%'"));
    ok(a.some((x) => /1 recordatorio/.test(x.j)), '🔔 el resumen de la mañana cuenta los recordatorios de esa noche', a.slice(0, 2));
    const adm = await uno("select id from auth.users where email like '%@gmail.com' limit 1"), a0 = (await t.como(adm, 'public.admin_resumen()')).r; await su(`insert into public.cfx_pagos (cuenta, rol, periodo, monto, medio, estado, creado, resuelto) values ($1,'negocio','mensual',555,'link','aprobado',${MES0},${MES0})`, [u]); const a1 = (await t.como(adm, 'public.admin_resumen()')).r;
    ok(a0 && a1 && a0.ingresos_mes === a1.ingresos_mes, '📊 los ingresos del mes parten el día 1 en Chile', [a0 && a0.ingresos_mes, a1 && a1.ingresos_mes]);
    return t;
  },
};
(async () => {
  if (!process.argv[2]) { // las 6 a la vez, cada una en su base
    const { spawn } = require('child_process'), r = await Promise.all(Object.keys(PRUEBAS).map((k) => new Promise((z) => { let o = ''; const h = spawn(process.execPath, [__filename, k]); h.stdout.on('data', (x) => { o += x; }); h.stderr.on('data', (x) => { o += x; }); h.on('close', (c) => { console.log(o.trim()); z(c); }); })));
    const n = r.filter(Boolean).length; console.log(n ? '❌ ' + n + ' apps con fallas' : '✅ G226 p2: las 6'); process.exit(n ? 1 : 0);
  }
  for (const k of [process.argv[2]]) {
    console.log('— ' + k);
    try {
      const t = await PRUEBAS[k](), db = 'g226p2' + V + '_' + k, foto = async () => { const o = {}; for (const { r } of await t.su("select format('%I.%I', n.nspname, c.relname) r from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public','privado') and c.relname !~ 'version|config|salud|lanz|secret|registro|errores|novedad'")) o[r] = await t.uno('select count(*)::int from ' + r); return o; };
      const a = await foto(); let e = ''; try { execSync(`psql -h ${process.env.PGHOST || '/var/tmp/pgb'} -p ${process.env.PGPORT || 54329} -U postgres -v ON_ERROR_STOP=1 -q -d ${db} -f /tmp/instalar_${db}.sql`, { stdio: ['ignore', 'ignore', 'pipe'] }); } catch (x) { e = String(x.stderr).slice(-400); }
      const b = await foto(), menos = Object.keys(a).filter((q) => (b[q] || 0) < a[q]); ok(!e && !menos.length, '🔁 instalar.sql otra vez, con datos: no se pierde nada', [e, menos.map((q) => q + ' ' + a[q] + '→' + b[q])]); await t.sim.cerrar();
    } catch (e) { ok(false, k + ': error', e); }
  }
  console.log(f ? '❌ ' + f + ' fallas' : '✅ G226 p2'); process.exit(f ? 1 : 0);
})();
