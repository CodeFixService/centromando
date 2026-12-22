// G218 d · 🧠 Números en vivo (cfx_ia_datos) en las 4 apps con ventas: suman igual que la base, solo los ve quien debe; notas privadas y repetición. Solo SQL. Uso: node g218d.js
const { execSync, spawnSync } = require('child_process');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const Q = (db) => (sql) => { const r = spawnSync('psql', ['-h', '/var/tmp/pgb', '-p', '54329', '-U', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db], { input: sql, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.split('\n')[0]); return r.stdout.trim().split('\n').filter((l) => !/^(BEGIN|ROLLBACK|INSERT|UPDATE|SET|RESET|CREATE|DO|ALTER)/.test(l)); };
const YO = (u) => `set local role authenticated; select set_config('request.jwt.claim.sub', '${u}', true), set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true);`;
const A = '00000000-0000-4000-8000-0000000000a1', B = '00000000-0000-4000-8000-0000000000b2', C = '00000000-0000-4000-8000-0000000000c3';
const BD = { bil: 'g218_bil', dp: 'g218_dp', bar: 'g218_bar', tal: 'g218_tal', est: 'g218_est', cm: 'g218_cm' };
const LIBRE = `set local session_replication_role = replica; update public.cfx_modulos_registro set prendido = true where clave = 'ia'; create or replace function public.cfx_modulo_de(p_modulo text, p_negocio uuid) returns boolean language sql as 'select true';`;
const prueba = (n, fn) => { try { fn(); } catch (e) { ok(false, n + ': ' + e.message); } };
const j = (L) => { const x = L.filter((l) => /^\{/.test(l) && /"dias"/.test(l)).pop(); return x ? JSON.parse(x) : null; };
const us = (t, ids) => ids.map((i, k) => `insert into auth.users (id, email) values ('${i}', 'u${k}@x.cl') on conflict do nothing;`).join('');

prueba('Reservaki', () => {
  const q = Q(BD.bar), base = `begin; ${LIBRE} ${us('', [A, B])} insert into public.barberias (id, owner_id, nombre, codigo) values ('${C}', '${A}', 'B', 'zz9');
    insert into public.profiles (id, email, role, barberia_id) values ('${A}', 'a@x.cl', 'owner', '${C}'), ('${B}', 'b@x.cl', 'barber', '${C}') on conflict (id) do update set role = excluded.role, barberia_id = excluded.barberia_id;
    insert into public.caja (barberia_id, barbero_id, servicio, monto, fecha) values ('${C}', '${B}', 'Corte', 8000, now()), ('${C}', '${B}', 'Barba', 5000, now());`;
  const d = j(q(base + YO(A) + 'select public.cfx_ia_datos(); rollback;')), b = q(base + YO(B) + "select coalesce(public.cfx_ia_datos()::text, 'NADA'); rollback;");
  ok(d && d.dias.length === 1 && d.dias[0].m === 13000 && d.dias[0].n === 2 && b.includes('NADA'), 'Reservaki: el dueño ve $13.000 en 2; el barbero no ve nada');
});
prueba('BiciTaller', () => {
  const q = Q(BD.tal), base = `begin; ${LIBRE} ${us('', [A, B])} insert into public.talleres (id, owner_id, nombre, slug) values ('${C}', '${A}', 'T', 'zz9');
    insert into public.perfiles (id, email, rol, taller_id, puesto) values ('${A}', 'a@x.cl', 'taller', '${C}', null), ('${B}', 'b@x.cl', 'equipo', '${C}', 'mecanico') on conflict (id) do update set rol = excluded.rol, taller_id = excluded.taller_id, puesto = excluded.puesto;
    insert into public.repuestos (taller_id, nombre, precio, stock) values ('${C}', 'Cámara 29', 5000, 4);
    insert into public.caja (taller_id, fecha, medio, total, items) values ('${C}', (now() at time zone 'America/Santiago')::date, 'efectivo', 10000, '[{"nombre":"Cámara 29","cant":2,"precio":5000}]');`;
  const d = j(q(base + YO(A) + 'select public.cfx_ia_datos(); rollback;')), b = q(base + YO(B) + "select coalesce(public.cfx_ia_datos()::text, 'NADA'); rollback;");
  ok(d && d.dias[0].m === 10000 && d.productos[0].u28 === 2 && d.productos[0].stock === 4 && b.includes('NADA'), 'BiciTaller: $10.000, 2 cámaras vendidas y 4 en stock; el mecánico no ve nada');
});
prueba('Despega', () => {
  const q = Q(BD.dp), base = `begin; ${LIBRE} ${us('', [A, B, C])}
    insert into public.profiles (id, email, role, negocio_id, equipo_rol) values ('${A}', 'a@x.cl', 'user', null, 'vendedor'), ('${B}', 'b@x.cl', 'equipo', '${A}', 'vendedor'), ('${C}', 'c@x.cl', 'equipo', '${A}', 'admin') on conflict (id) do update set role = excluded.role, negocio_id = excluded.negocio_id, equipo_rol = excluded.equipo_rol;
    insert into public.catalog_items (owner_id, client_key, nombre, precio, stock) values ('${A}', 'k1', 'Taza', 4000, 6);
    insert into public.caja_registros (uid, tipo, id, datos, borrado) values
      ('${A}', 'venta', 'v1', jsonb_build_object('t', (extract(epoch from now()) * 1000)::bigint, 'items', '[{"id":"k1","cant":2,"precio":4000}]'::jsonb), false),
      ('${B}', 'venta', 'v2', jsonb_build_object('t', (extract(epoch from now()) * 1000)::bigint, 'items', '[{"id":"k1","cant":1,"precio":4000}]'::jsonb), false),
      ('${A}', 'venta', 'v3', jsonb_build_object('t', (extract(epoch from now()) * 1000)::bigint, 'items', '[{"id":"k1","cant":9,"precio":4000}]'::jsonb), true),
      ('${A}', 'venta', 'v4', '{"t":"basura","items":"x"}', false), ('${A}', 'gasto', 'g1', jsonb_build_object('monto', 3000, 'fecha', to_char(now() at time zone 'America/Santiago', 'YYYY-MM-DD')), false);`;
  const d = j(q(base + YO(A) + 'select public.cfx_ia_datos(); rollback;')), v = q(base + YO(B) + "select coalesce(public.cfx_ia_datos()::text, 'NADA'); rollback;"), ad = j(q(base + YO(C) + 'select public.cfx_ia_datos(); rollback;'));
  ok(d && d.dias.length === 1 && d.dias[0].m === 12000 && d.dias[0].n === 2 && d.dias[0].gasto === 3000 && d.productos[0].u28 === 3, 'Despega: suma dueño + vendedor ($12.000 en 2), sin anuladas ni registros malos, gasto $3.000');
  ok(v.includes('NADA') && ad && ad.dias[0].m === 12000, 'Despega: el vendedor no ve la plata; el administrador sí');
});
for (const [n, db] of Object.entries(BD)) prueba('notas ' + n, () => {
  const q = Q(db), h = q(`begin; ${LIBRE} ${us('', [A, B])} ${n === 'est' || n === 'cm' ? '' : ''} create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql as 'select $1';
    ${YO(A)} select public.cfx_nota_guardar('${C}', 'Uno', now() + interval '1 hour', 'mes'); select public.cfx_nota_guardar('${C}', 'Uno', now() + interval '1 hour', 'mes');
    ${YO(B)} select 'ajena=' || coalesce(jsonb_array_length(public.cfx_notas_lista()), 0); reset role;
    select 'filas=' || count(*) from public.cfx_notas; update public.cfx_notas set cuando = '2026-01-31 09:00 America/Santiago', dia = 31; select 'avisa=' || public.cfx_notas_avisar(); select 'otra=' || public.cfx_notas_avisar();
    select 'dia=' || (cuando > now() and extract(day from cuando at time zone 'America/Santiago') = extract(day from date_trunc('month', cuando at time zone 'America/Santiago') + interval '1 month' - interval '1 day') and extract(hour from cuando at time zone 'America/Santiago') = 9) from public.cfx_notas; rollback;`).join(' ');
  ok(/ajena=0/.test(h) && /filas=1/.test(h) && /avisa=1/.test(h) && /otra=0/.test(h) && /dia=true/.test(h), 'notas ' + n + ': privadas, sin duplicar, avisa 1 vez y el "31 de cada mes" queda a fin de mes 09:00' + (/dia=true/.test(h) ? '' : ' → ' + h));
});
for (const [n, tb, para] of [['bar', 'avisos', 'para'], ['est', 'notificaciones', 'usuario'], ['bil', 'notificaciones', 'usuario'], ['dp', 'notifications', 'target_id'], ['tal', 'notificaciones', 'para'], ['cm', 'notificaciones', 'para']]) prueba('aviso ' + n, () => {
  const h = Q(BD[n])(`begin; ${LIBRE} ${us('', [A])} insert into public.cfx_notas (id, cuenta, texto, cuando) values ('${C}', '${A}', 'Llamar', now() - interval '1 minute'); select 'avisa=' || public.cfx_notas_avisar(); select 'fila=' || ${n === 'dp' ? 'title' : 'titulo'} || '|' || coalesce(url, '') from public.${tb} where ${para} = '${A}'; rollback;`).filter((l) => /=/.test(l)).join(' ');
  ok(/avisa=1/.test(h) && /fila=⏰ Recordatorio\|/.test(h) && !/plan|premium/.test(h), 'aviso ' + n + ': queda en la bandeja que se manda por push (' + h + ')');
});
console.log(f ? '❌ ' + f + ' fallas' : '✅ G218 d OK'); process.exit(f ? 1 : 0);
