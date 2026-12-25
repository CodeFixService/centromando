// G230 parte 2 · 🔒 Precio de lanzamiento conservado (base, Despega). FALLA con lo viejo (al terminar el lanzamiento todos pagaban el normal). Uso: node g230p2.js
//   1) quien pagó en el lanzamiento renueva a ese precio (mes, año, con Premium y pedido antes / aprobado después); otro negocio, un regalo o un vencido pagan el normal;
//   2) 🔁 automático: el 1.er cobro llega con el lanzamiento terminado y conserva; al cortarlo sigue hasta vencer; el descuento Premium se aplica una sola vez;
//   3) tienda (conserva + lanzamiento), aviso "Renueva antes del …", y un vencido se borra solo.
const { execSync } = require('child_process');
const DB = 'g230p2', PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const q = (s) => { try { return execSync(PSQL + DB, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return { error: t }; } };
const ID = (l) => 'a2300000-0000-4000-8000-00000000000' + l, A = ID('a'), B = ID('b'), C = ID('c'), D = ID('d');
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
execSync(__dirname + '/base.sh /home/user/Aplicaciones ' + DB, { stdio: 'ignore' });
const dos = (() => { try { execSync(PSQL + DB + ' -f /tmp/instalar_' + DB + '.sql', { stdio: ['ignore', 'ignore', 'pipe'] }); return true; } catch (e) { return String(e.stderr).slice(-300); } })();  // re-ejecutable
q(`set session_replication_role = replica;` + [A, B, C, D].map((u) => `insert into auth.users (id, email) values ('${u}', '${u.slice(-1)}@x.cl') on conflict do nothing;  insert into public.profiles (id, email, role) values ('${u}', '${u.slice(-1)}@x.cl', 'user') on conflict (id) do nothing;`).join(''));
q(`create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql as $$ select p_cuenta $$`);
q(`create or replace function public.cfx_negocio_dueno(p_negocio uuid) returns uuid language sql as $$ select p_negocio $$`);
q(`create table public.pre (id uuid); create or replace function public.cfx_negocio_premium(p_negocio uuid) returns boolean language sql security definer as $$ select exists (select 1 from public.pre where id = p_negocio) $$`);
q(`create table public.av (u uuid, t text, m text); create or replace function public.cfx_avisar(p_cuenta uuid, p_titulo text, p_cuerpo text) returns void language sql security definer as $$ insert into public.av values (p_cuenta, p_titulo, p_cuerpo) $$`);
q(`update public.cfx_modulos_registro set prendido = true, estado = 'activo', oculto = false, gratis_todos = false, gratis_hasta = null, premium = false, precio = 1000, precio_prox = null, lanzamiento = null`);
q(`update public.cfx_config set valor = valor || '{"activo": true, "descuento_premium": 20, "anual_meses": 10, "gracia_dias": 3, "cantidad": [], "referido_dias": 0}' where clave = 'modulos_venta'`);
q(`update public.cfx_config set valor = valor || '{"comision_pct": 0}' where clave = 'pagos'`);
const lanza = (on) => q(`update public.cfx_modulos_registro set lanzamiento = ${on ? `jsonb_build_object('precio', 500, 'hasta', public.cfx_modulos_hoy() + 5)` : `lanzamiento || jsonb_build_object('hasta', public.cfx_modulos_hoy() - 1)`} where clave = 'sellos'`);
const pide = (u, per = 'mensual', regalo = false) => q(como(u) + `insert into public.cfx_pagos (cuenta, email, rol, periodo, monto, medio, producto, regalo) values ('${u}', 'x@x.cl', 'negocio', '${per}', public.cfx_mp_monto('${per}', null, 'sellos', null), 'mp', 'sellos', ${regalo}) returning id`);
const aprueba = (i) => q(`select public.cfx_pago_aprobar('${i}')`), monto = (u, per = 'mensual') => +q(como(u) + `select public.cfx_mp_monto('${per}', null, 'sellos', null)`);
const fila = (u) => J(q(`select to_jsonb(m) from public.cfx_modulos_negocio m where negocio = '${u}' and modulo = 'sellos'`)), vence = (u, d) => q(`update public.cfx_modulos_negocio set hasta = now() + interval '${d} days', avisado = null where negocio = '${u}'`);

// 1) pagos sueltos
lanza(true); aprueba(pide(A)); const tarde = pide(B, 'anual'); aprueba(pide(D, 'mensual', true)); lanza(false); aprueba(tarde);
const a1 = [fila(A).precio_lanz, monto(A), monto(A, 'anual'), monto(C), monto(D), monto(B)];
q(`insert into public.pre values ('${A}')`); const aPre = monto(A); q('delete from public.pre');
vence(A, 2); aprueba(pide(A)); const a2 = [fila(A).precio_lanz, monto(A)];
vence(A, -2); const a3 = monto(A); aprueba(pide(A)); const a4 = monto(A);
vence(A, -4); const a5 = monto(A); aprueba(pide(A)); const a6 = [fila(A).precio_lanz, monto(A)], pagado = q(`select monto from public.cfx_pagos where cuenta = '${A}' order by creado desc limit 1`);
ok(dos === true && a1.join() === '500,500,5000,1000,1000,500' && aPre === 400 && a2.join() === '500,500' && a3 === 500 && a4 === 500 && a5 === 1000 && a6.join() === ',1000' && pagado === '1000',
  '1) pagos ' + JSON.stringify({ dos, a1, aPre, a2, gracia: [a3, a4], vencido: a5, a6, pagado }));

// 2) 🔁 automático, cliente Premium (−20 %)
q(`insert into public.pre values ('${C}')`); lanza(true);
const s = q(como(C) + `insert into public.cfx_mp_subs (cuenta, rol, producto, periodo, monto, estado) values ('${C}', 'negocio', 'sellos', 'mensual', public.cfx_mp_monto('mensual', null, 'sellos', null), 'activa') returning id`);
lanza(false); const cobro = (n) => q(`select public.cfx_mp_sub_cobro('${s}', 'c${n}', 'p${n}')`); cobro(1); const c1 = fila(C); vence(C, 1); cobro(2); const c2 = fila(C);
q(`update public.cfx_mp_subs set estado = 'cancelada' where id = '${s}'`); const c3 = fila(C), c4 = monto(C); vence(C, -4); const c5 = monto(C);
ok(c1.precio_congelado === 400 && c1.precio_lanz === 500 && c1.renovacion_auto && c2.precio_lanz === 500 && c2.precio_congelado === 400 && !c3.renovacion_auto && c3.precio_congelado === null && c4 === 400 && c5 === 800,
  '2) automático ' + JSON.stringify({ c1: [c1.precio_congelado, c1.precio_lanz, c1.renovacion_auto], c2: [c2.precio_congelado, c2.precio_lanz], corta: [c3.precio_congelado, c3.precio_lanz, c4], vencido: c5 }));

// 3) lo que se dice
const tienda = (u) => (J(q(como(u) + 'select public.cfx_modulos_tienda()')).modulos || []).find((x) => x.clave === 'sellos') || {};
vence(B, 2); const tb = tienda(B), td = tienda(D); lanza(true); const tl = tienda(D); lanza(false);
aprueba(pide(A)); vence(A, 2); q('delete from public.av'); q('select public.cfx_modulos_avisar()');
const av = (u) => q(`select m from public.av where u = '${u}'`), dm = q(`select to_char(hasta at time zone 'America/Santiago', 'DD/MM') from public.cfx_modulos_negocio where negocio = '${B}'`);
ok(tb.conserva && tb.conserva.precio === 500 && tb.conserva.normal === 1000 && tb.conserva.hasta && tb.precio === 500 && td.clave && !td.conserva && td.precio === 1000 && tl.lanzamiento.precio === 500 && tl.lista === 1000 && tl.lanzamiento.hasta
  && av(B).includes('Renueva antes del ' + dm + ' en 🧩 Módulos para no perder tu precio de lanzamiento') && /no pierdes nada/.test(av(A)) && fila(C).precio_lanz === null,
  '3) avisos ' + JSON.stringify({ conserva: tb.conserva, precio: [tb.precio, td.precio], lanz: tl.lanzamiento, B: av(B), A: av(A), C: fila(C).precio_lanz }));
const err = q(`select coalesce(string_agg(x::text, ' | '), '') from (select * from public.cfx_errores limit 5) x`); if (err && !/^ERR/.test(err)) console.log('errores anotados: ' + err.slice(0, 600));
console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
