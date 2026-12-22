// G220 a · 🛡️ Ventas que no se duplican y se deshacen justo (Reservaki venta_anotar, BiciTaller taller_venta_guardar, Despega caja_devolver). Solo SQL, todo en rollback.
// Uso: BAR=g220_bar TAL=g220_tal DP=g220_dp node g220a.js  (bases hechas con base.sh)
const { spawnSync } = require('child_process');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const Q = (db) => (sql) => { const r = spawnSync('psql', ['-h', '/var/tmp/pgb', '-p', '54329', '-U', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db], { input: sql, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.split('\n')[0]); return r.stdout.trim().split('\n').filter((l) => /^#/.test(l)).map((l) => l.slice(1)); };
const YO = (u) => `reset role; select set_config('request.jwt.claim.sub', '${u}', true), set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true); set local role authenticated;`, SU = 'reset role;';
// Corre algo que DEBE fallar y muestra el motivo
const MAL = (s) => `do $t$ begin perform ${s}; raise notice 'x'; perform set_config('t.e', 'PASO', true); exception when others then perform set_config('t.e', sqlerrm, true); end $t$; select '#' || current_setting('t.e');`;
const id = (n) => '00000000-0000-4000-8000-0000000000' + n, A = id('a1'), B = id('b2'), C = id('c3'), D = id('d4'), N = id('e5'), N2 = id('e6'), P = id('f1'), S = id('f2'), V1 = id('01'), V2 = id('02'), V3 = id('03');
const us = (ids) => ids.map((i, k) => `insert into auth.users (id, email) values ('${i}', 'u${k}@x.cl') on conflict do nothing;`).join('');
const prueba = (n, fn) => { try { fn(); } catch (e) { ok(false, n + ': ' + e.message); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' → ' + JSON.stringify(a)));

const barBase = `begin; set local session_replication_role = replica; ${us([A, B, C, D])}
  insert into public.barberias (id, owner_id, nombre, codigo) values ('${N}', '${A}', 'B', 'zz9'), ('${N2}', '${D}', 'B2', 'zz8');
  insert into public.profiles (id, email, role, barberia_id, nombre) values ('${A}', 'a@x.cl', 'owner', '${N}', 'Ana'), ('${B}', 'b@x.cl', 'barber', '${N}', 'Beto'), ('${C}', 'c@x.cl', 'client', '${N}', 'Carla'), ('${D}', 'd@x.cl', 'owner', '${N2}', 'Dani')
    on conflict (id) do update set role = excluded.role, barberia_id = excluded.barberia_id, nombre = excluded.nombre;
  insert into public.bar_productos (id, barberia_id, nombre, precio, stock) values ('${P}', '${N}', 'Cera', 5000, 5);
  insert into public.servicios (id, barberia_id, nombre, precio, duracion) values ('${S}', '${N}', 'Corte', 8000, 30);
  create or replace function public.bar_tiene(p_clave text, bid uuid) returns boolean language sql as 'select true';`;
const st = `${SU} select '#' || stock from public.bar_productos where id = '${P}';`, cj = `${SU} select '#' || count(*) || '|' || coalesce(sum(monto), 0) || '|' || coalesce(sum(propina), 0) from public.caja where barberia_id = '${N}';`;
const va = (v, items, x) => `public.venta_anotar('${v}', '${JSON.stringify(Object.assign({ medio: 'efectivo', items }, x))}')`;
const VENTA = [{ servicio_id: S, cant: 2, precio: 7000 }, { producto_id: P, cant: 3, precio: 4500 }];
prueba('Reservaki', () => {
  const q = Q(process.env.BAR || 'g220_bar');
  eq(q(barBase + YO(A) + `select ${va(V1, VENTA, { propina: 1000, cliente_id: C })}; select ${va(V1, VENTA)};` + cj + st + YO(A) + `select public.venta_deshacer('${V1}'); select public.venta_deshacer('${V1}');` + cj + st + 'rollback;'),
    ['3|27500|1000', '2', '0|0|0', '5'], 'Reservaki: 2 cortes + 3 ceras con el precio dicho; repetida no duplica; deshacer 2 veces devuelve el stock una vez');
  const m = q(barBase + YO(A) + MAL(va(V2, [{ servicio_id: S, cant: 1 }, { producto_id: P, cant: 9 }])) + cj + st + 'rollback;');
  ok(/No alcanza: quedan 5 de Cera/.test(m[0]) && m[1] === '0|0|0' && m[2] === '5', 'Reservaki: si no alcanza el stock no queda nada a medias (' + m[0] + ')');
  eq(q(barBase + YO(B) + `select '#' || (${va(V1, [{ servicio_id: S, cant: 1, precio: 1 }, { producto_id: P, cant: 1, precio: 1 }], { propina: 900 })} ? 'total');` + cj + YO(B) + MAL(va(V2, [{ nombre: 'Algo', precio: 100 }])) + MAL(va(V2, [{ servicio_id: S }], { barbero_id: A })) + 'rollback;'),
    ['false', '2|13000|0', 'Elige el servicio de la lista: los precios los pone el dueño', 'Solo tu caja'], 'Reservaki: el barbero no cambia precios, no ve el total, no anota libre ni en la caja de otro');
  const o = q(barBase + YO(A) + `select ${va(V1, VENTA)};` + YO(B) + `select '#' || (public.venta_deshacer('${V1}') ->> 'filas');` + YO(D) + MAL(va(V1, [{ nombre: 'x', precio: 5 }])) + `select '#' || (public.venta_deshacer('${V1}') ->> 'filas');` + YO(C) + MAL(va(V2, [{ nombre: 'x', precio: 5 }])) + cj + 'rollback;');
  ok(o[0] === '0' && o[1] === 'Venta no válida' && o[2] === '0' && /Solo la barbería/.test(o[3]) && o[4] === '3|27500|0', 'Reservaki: ni otro barbero, ni otra barbería, ni un cliente tocan esa venta');
  eq(q(barBase + YO(A) + `select ${va(V1, [{ nombre: 'Barba', precio: 3000, cant: 2 }], { fecha: '2026-01-01', medio: 'transferencia' })};`.replace('2026-01-01', new Date(Date.now() - 864e5 * 3).toISOString().slice(0, 10)) + MAL(va(V2, [{ nombre: 'x', precio: 5 }], { fecha: '2099-01-01' })) + `${SU} select '#' || servicio || '|' || monto || '|' || medio || '|' || ((now() at time zone 'America/Santiago')::date - (fecha at time zone 'America/Santiago')::date between 2 and 4) from public.caja;` + 'rollback;'),
    ['Esa fecha todavía no llega', 'Barba x2|6000|transferencia|true'], 'Reservaki: venta libre de otro día; fecha futura rechazada');
  eq(q(barBase + YO(A) + `select public.producto_vender('${P}', 2, 'efectivo');` + st + YO(A) + `select '#' || (public.ver_caja((now() at time zone 'America/Santiago')::date, (now() at time zone 'America/Santiago')::date) -> 0 ->> 'vuelve'); select public.borrar_corte((public.ver_caja((now() at time zone 'America/Santiago')::date, (now() at time zone 'America/Santiago')::date) -> 0 ->> 'id')::uuid);` + st + 'rollback;'),
    ['3', '2', '5'], 'Reservaki: borrar una venta de producto (botón de siempre) ahora devuelve su stock');
});
const talBase = `begin; set local session_replication_role = replica; ${us([A, B, C, D])}
  insert into public.talleres (id, owner_id, nombre, slug) values ('${N}', '${A}', 'T', 'zz9'), ('${N2}', '${D}', 'T2', 'zz8');
  insert into public.perfiles (id, email, rol, taller_id, puesto) values ('${A}', 'a@x.cl', 'taller', '${N}', null), ('${B}', 'b@x.cl', 'equipo', '${N}', 'mecanico'), ('${D}', 'd@x.cl', 'taller', '${N2}', null) on conflict (id) do update set rol = excluded.rol, taller_id = excluded.taller_id, puesto = excluded.puesto;
  insert into public.repuestos (id, taller_id, nombre, precio, stock) values ('${P}', '${N}', 'Cámara 29', 5000, 3);
  create or replace function public.taller_tiene(p_modulo text) returns boolean language sql as 'select true';`;
const tst = `${SU} select '#' || stock from public.repuestos where id = '${P}';`, tcj = `${SU} select '#' || count(*) || '|' || coalesce(sum(total), 0) from public.caja where taller_id = '${N}';`;
const tv = (v, its) => `public.taller_venta_guardar('${v}', '${JSON.stringify(its)}', 'efectivo', 'Juan')`;
prueba('BiciTaller', () => {
  const q = Q(process.env.TAL || 'g220_tal'), I = [{ nombre: 'cámara 29', cant: 5, precio: 5000 }, { nombre: 'Ajuste', cant: 1, precio: 9000 }];
  eq(q(talBase + YO(A) + `select ${tv(V1, I)}; select ${tv(V1, I)};` + tcj + tst + YO(A) + `select public.taller_caja_anular('${V1}');` + tcj + tst + YO(A) + MAL(`public.taller_caja_anular('${V1}')`) + tst + 'rollback;'),
    ['1|34000', '0', '0|0', '3', 'Cobro no encontrado', '3'], 'BiciTaller: repetida no duplica; vendió 5 con 3 en stock → al anular vuelven 3 (antes 5), una sola vez');
  eq(q(talBase + YO(A) + `select public.taller_caja_vender('${JSON.stringify([{ nombre: 'Cámara 29', cant: 1, precio: 5000 }, { nombre: 'Cámara 29', cant: 4, precio: 5000 }])}', 'tarjeta', '');` + tcj + tst + `select '#' || (items -> 0 ->> 'bajo') || (items -> 1 ->> 'bajo') from public.caja;` + 'rollback;'),
    ['1|25000', '0', '12'], 'BiciTaller: la venta de siempre sigue igual y anota lo que bajó por línea');
  const m = q(talBase + `insert into public.caja (id, taller_id, fecha, medio, total, items, stock) values ('${V3}', '${N}', current_date, 'efectivo', 10000, '[{"nombre":"Cámara 29","cant":2,"precio":5000}]', true);` + YO(A) + `select ${tv(V1, I)};` + YO(B) + MAL(tv(V2, I)) + YO(D) + MAL(tv(V1, I)) + MAL(`public.taller_caja_anular('${V1}')`) + YO(A) + `select public.taller_caja_anular('${V3}');` + tst + MAL(`public._taller_vender(null, '[]', 'efectivo', '')`).replace(/^/, YO(A)) + 'rollback;');
  ok(/Sin acceso/.test(m[0]) && m[1] === 'Venta no válida' && /no encontrado/.test(m[2]) && m[3] === '2' && /permission denied/.test(m[4]), 'BiciTaller: mecánico y otro taller no pueden; venta antigua (sin "bajo") se anula como antes ' + JSON.stringify(m));
});
prueba('Despega', () => {
  const q = Q(process.env.DP || 'g220_dp'), base = `begin; set local session_replication_role = replica; ${us([A, B, C, D])}
    insert into public.profiles (id, email, role, negocio_id, equipo_rol) values ('${A}', 'a@x.cl', 'user', null, 'vendedor'), ('${B}', 'b@x.cl', 'equipo', '${A}', 'vendedor'), ('${C}', 'c@x.cl', 'equipo', '${A}', 'vendedor'), ('${D}', 'd@x.cl', 'user', null, 'vendedor') on conflict (id) do update set role = excluded.role, negocio_id = excluded.negocio_id, equipo_rol = excluded.equipo_rol;
    insert into public.catalog_items (owner_id, client_key, nombre, precio, stock) values ('${A}', 'k1', 'Taza', 4000, 3), ('${A}', 'k2', 'Libre', 1000, null);
    insert into public.variantes (owner_id, clave, nombre, stock) values ('${A}', 'k1', 'Roja', 2);
    insert into public.bodegas (id, negocio_id, nombre, principal) values ('${N}', '${A}', 'Sucursal', false); insert into public.stock_bodega (bodega_id, negocio_id, clave, cant) values ('${N}', '${A}', 'k1', 4);
    create or replace function public.pro_o_modulo(n uuid, k text) returns boolean language sql as 'select true'; create or replace function public.equipo_puede(p_que text) returns boolean language sql as $x$ select p_que = 'caja' $x$;`;
  const s = `${SU} select '#' || (select coalesce(stock::text, '-') from public.catalog_items where client_key = 'k1') || '|' || (select stock from public.variantes) || '|' || (select cant from public.stock_bodega) || '|' || (select coalesce(stock::text, '-') from public.catalog_items where client_key = 'k2');`;
  const dc = (v, c) => `select public.caja_descontar('${JSON.stringify([{ clave: 'k1', cant: c, opcion: 'roja', bodega: N, venta: v }, { clave: 'k2', cant: 2, venta: v }])}');`;
  eq(q(base + YO(B) + dc('v1', 4) + s + YO(C) + `select '#' || (public.caja_devolver('v1') ->> 'n');` + YO(D) + `select '#' || (public.caja_devolver('v1') ->> 'n');` + YO(B) + `select '#' || (public.caja_devolver('v1') ->> 'n'); select '#' || (public.caja_devolver('v1') ->> 'n');` + s + 'rollback;'),
    ['0|0|0|-', '0', '0', '1', '0', '3|2|4|-'], 'Despega: vendió 4 con 3 → vuelven 3 (y 2 de la opción y 4 de la sucursal), solo quien la hizo, una sola vez');
  eq(q(base + YO(B) + `select public.caja_descontar('[{"clave":"k1","cant":1}]');` + s + `select '#' || count(*) from public.caja_bajas;` + YO(B) + `select '#' || (public.caja_devolver('x') ->> 'n');` + 'rollback;'), ['2|2|4|-', '0', '0'], 'Despega: el descuento de siempre (sin id de venta) sigue igual');
});
console.log(f ? '❌ ' + f : '✅ G220 a OK'); process.exit(f ? 1 : 0);
