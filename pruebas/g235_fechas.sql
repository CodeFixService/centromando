-- G235 parte 6 · 🎉 Campañas de temporada del negocio (módulo 'fechas'). Corre en una base local con el núcleo puesto y no deja nada (rollback).
-- psql -v ON_ERROR_STOP=1 -f pruebas/g235_fechas.sql   (cada línea que falla corta con su motivo)
begin;
create or replace function public.cfx_es_admin() returns boolean language sql as 'select true';
do $$ begin if to_regprocedure('public.super_check()') is not null then execute format('create or replace function public.super_check() returns %s language plpgsql as ''begin %s end''', pg_get_function_result('public.super_check()'::regprocedure), case when pg_get_function_result('public.super_check()'::regprocedure) = 'void' then 'return;' else 'return true;' end); end if; end $$;  -- en la base del CM
create table public.t_avisos (cuenta uuid, titulo text, cuerpo text);
create or replace function public.cfx_avisar(p_cuenta uuid, p_titulo text, p_cuerpo text) returns void language sql security definer as 'insert into public.t_avisos values ($1, $2, $3)';
create table public.t_cm (titulo text);
create or replace function public.cfx_al_cm(p_titulo text, p_cuerpo text, p_tipo text default 'aviso') returns void language sql security definer as 'insert into public.t_cm values ($1)';
create or replace function public.cfx_yo() returns jsonb language sql stable as $$ select jsonb_build_object('id', auth.uid(), 'email', 'x@x.cl', 'nombre', 'X', 'rol', 'negocio', 'creado', now()) $$;
create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql stable as 'select p_cuenta';
create or replace function public.cfx_negocio_dueno(p_negocio uuid) returns uuid language sql stable as 'select p_negocio';
create table public.t_premium (n uuid);
create or replace function public.cfx_negocio_premium(p_negocio uuid) returns boolean language sql stable security definer as 'select exists (select 1 from public.t_premium where n = p_negocio)';
-- Mercado Pago de mentira: lo que responde cada ruta.
create table public.t_mp (ruta text primary key, r jsonb);
create or replace function public.cfx_mp_api(p_token text, p_metodo text, p_ruta text, p_cuerpo jsonb default null) returns jsonb language sql security definer as $$
  select case when p_metodo = 'POST' and p_ruta = '/preapproval' then jsonb_build_object('status', 201, 'body', jsonb_build_object('id', 'pa' || md5(random()::text), 'init_point', 'https://mp'))
    when p_metodo = 'POST' then '{"status": 201, "body": {"init_point": "https://mp"}}'::jsonb when p_metodo = 'PUT' then '{"status": 200, "body": {"status": "cancelled"}}'::jsonb
    else coalesce((select t.r from public.t_mp t where p_ruta like t.ruta || '%' order by length(t.ruta) desc limit 1), '{"status": 200, "body": {}}'::jsonb) end $$;
create or replace function public.cfx_mp_on() returns boolean language sql stable as 'select true';
create function public.t_u(x text) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-0000000000' || x)::uuid $$;
create function public.t_soy(x text) returns void language sql as $$ select set_config('request.jwt.claim.sub', public.t_u(x)::text, true) $$;
create function public.t_ok(b boolean, que text) returns void language plpgsql as $$ begin if b is not true then raise exception '❌ %', que; end if; raise notice '✅ %', que; end $$;
-- Mira con datos frescos (en la misma línea de un cobro, un select suelto vería lo de antes).
create function public.t_b(q text) returns boolean language plpgsql as $$ declare b boolean; begin execute 'select ' || q into b; return b; end $$;
create function public.t_der(x text) returns boolean language plpgsql as $$ begin return public.cfx_modulo_derecho('sellos', public.t_u(x)); end $$;
create function public.t_pn(x text, k text default 'sellos') returns jsonb language plpgsql as $$ begin return public.cfx_modulo_precio_neg(k, public.t_u(x)); end $$;
create function public.t_p(x text, k text default 'sellos') returns int language plpgsql as $$ begin return (public.t_pn(x, k) ->> 'precio')::int; end $$;
-- Pide con Mercado Pago y se aprueba: devuelve lo cobrado. Comprueba que la ventana mostró lo mismo.
create function public.t_paga(x text, per text default 'mensual', k text default 'sellos', cup text default null, rg boolean default false) returns int language plpgsql as $$
declare r jsonb; c jsonb; v int;
begin
  perform public.t_soy(x); c := public.cfx_modulo_cotizar(k, cup); r := public.cfx_mp_pagar(per, null, k, cup, 'https://a.cl', rg);
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception 'no cobró: %', r; end if;
  v := public.cfx_con_cargo((c #>> array[case when rg then 'regalo' when cup is not null then 'con' else 'sin' end, per])::int);
  if v is distinct from (r ->> 'monto')::int then raise exception '❌ mostró % y cobró %', v, r ->> 'monto'; end if;
  perform public.cfx_pago_aprobar((r ->> 'id')::uuid); update public.cfx_pagos set resuelto = clock_timestamp() where id = (r ->> 'id')::uuid;
  return (r ->> 'monto')::int;
end $$;
-- Pasan N días para ese negocio.
create function public.t_pasan(x text, d int) returns void language plpgsql as $$ begin
  set local session_replication_role = replica;
  update public.cfx_modulos_negocio set hasta = hasta - make_interval(days => d) where negocio = public.t_u(x) and hasta <> 'infinity';
  update public.cfx_pagos set creado = creado - make_interval(days => d), resuelto = resuelto - make_interval(days => d), hasta = hasta - make_interval(days => d) where cuenta = public.t_u(x);
  update public.cfx_mp_subs set falla_hasta = falla_hasta - make_interval(days => d), created_at = created_at - make_interval(days => d) where cuenta = public.t_u(x);
  set local session_replication_role = origin; end $$;
create function public.t_sub(x text, per text default 'mensual') returns int language plpgsql as $$ declare r jsonb; begin perform public.t_soy(x); r := public.cfx_mp_suscribir(per, 'sellos', 'x@x.cl', 'https://a.cl');
  if not (r ->> 'ok')::boolean then raise exception '%', r; end if; update public.cfx_mp_subs set estado = 'activa' where cuenta = public.t_u(x) and estado = 'pendiente'; return (r ->> 'monto')::int; end $$;
create function public.t_cobra(x text) returns void language plpgsql as $$ begin perform public.cfx_mp_sub_cobro((select id from public.cfx_mp_subs where cuenta = public.t_u(x) and estado = 'activa'), md5(random()::text), null); end $$;
create function public.t_estado(x text, e text, cobro text default null, sem text default 'green') returns void language plpgsql as $$ declare s public.cfx_mp_subs; begin
  select * into s from public.cfx_mp_subs where cuenta = public.t_u(x) and estado in ('activa', 'pausada') limit 1;
  insert into public.t_mp values ('/preapproval/' || s.preapproval, jsonb_build_object('status', 200, 'body', jsonb_build_object('status', e, 'summarized', jsonb_build_object('semaphore', sem)))),
    ('/authorized_payments/search?preapproval_id=' || s.preapproval, jsonb_build_object('status', 200, 'body', jsonb_build_object('results', case when cobro is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('id', 1, 'status', 'processed', 'debit_date', '2026-01-01', 'payment', jsonb_build_object('status', cobro))) end)))
  on conflict (ruta) do update set r = excluded.r;
  perform public.cfx_mp_sub_revisar(s.id); end $$;
delete from public.cfx_modulos_registro; delete from public.cfx_temporadas;
insert into public.cfx_config values ('modulos_venta', '{}') on conflict (clave) do nothing;
update public.cfx_config set valor = '{"activo": true, "precio": 990, "descuento_premium": 20, "anual_meses": 10, "gracia_dias": 7, "gracia_v": 7, "referido_dias": 0, "packs": {"duo": {"nombre": "Duo", "precio": 15000, "modulos": ["sellos", "cupones"]}}}' where clave = 'modulos_venta';
insert into public.cfx_config values ('pagos', '{"comision_pct": 4}') on conflict (clave) do update set valor = public.cfx_config.valor || excluded.valor;
insert into public.cfx_config values ('mp', '{"token": "x", "activo": true}') on conflict (clave) do update set valor = excluded.valor;
set local session_replication_role = replica;
insert into auth.users (id, email) select public.t_u(lpad(i::text, 2, '0')), i || '@x.cl' from generate_series(1, 30) i on conflict do nothing;
set local session_replication_role = origin;
select public.cfx_modulo_registrar(jsonb_build_object('clave', k, 'nombre', k, 'detalle', 'x', 'prendido', true)) from unnest(array['sellos', 'cupones']) k;
update public.cfx_modulos_registro set estado = 'activo', precio = 10000, prendido = true, gratis_todos = false, oculto = false, premium = false;
create function public.t_falla(q text, con text) returns void language plpgsql as $$ begin begin execute q; exception when others then
  perform public.t_ok(sqlerrm like con, 'frena: ' || sqlerrm); return; end; raise exception '❌ no frenó: %', q; end $$;
create table public.t_promo (cuenta uuid, titulo text, cuerpo text);
create or replace function public.cfx_avisar_promo(p_cuenta uuid, p_titulo text, p_cuerpo text) returns void language sql security definer as 'insert into public.t_promo values ($1, $2, $3)';
create or replace function public.cfx_temporadas_app() returns text[] language sql as $$ select array['san_valentin', 'madre', 'navidad'] $$;
-- 01 a 04 = dueños · 08 y 09 = clientes (sin negocio)
create or replace function public.cfx_destinatarios(p_destino text) returns setof uuid language sql stable as $$ select public.t_u(x) from unnest(case p_destino when 'negocios' then array['01', '02', '03', '04'] when 'clientes' then array['08', '09'] else array['01', '02', '03', '04', '08', '09'] end) x $$;
create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql stable as $$ select case when p_cuenta not in (public.t_u('08'), public.t_u('09')) then p_cuenta end $$;
create function public.t_toca(x text) returns jsonb language plpgsql as $$ begin perform public.t_soy(x); return nullif(public.cfx_avisos_para_mi(false, true) -> 'aviso', 'null'); end $$;
create function public.t_clave(x text) returns text language plpgsql as $$ begin return public.t_toca(x) ->> 'clave'; end $$;
create function public.t_mira(x text) returns text language plpgsql as $$ declare k text := public.t_clave(x); begin perform public.cfx_aviso_marcar(k, 'vista'); return k; end $$;  -- le sale y la ve
create function public.t_manana() returns void language plpgsql as $$ begin update public.cfx_avisos_vistos set ultima = ultima - interval '1 day', ultimo_dia = ultimo_dia - 1; update public.cfx_avisos_push set at = at - interval '1 day'; end $$;
create function public.t_dia(n int) returns text language sql as $$ select (public.cfx_modulos_hoy() + n)::text $$;
delete from public.cfx_temporadas; delete from public.cfx_anuncios; delete from public.cfx_novedades; delete from public.cfx_config where clave = 'temporadas';
select public.t_soy('01'); select public.cfx_avisos_guardar('{"desde": 0, "hasta": 24, "horas": 0, "max_dia": 3, "pausa": false, "tipos": {}, "avisos": {}}');

-- 08 compró hace 10 días en 01 y en 02 · 09 hace 90 días en 01
create or replace function public.cfx_promo_clientes_app(n uuid) returns table (cuenta uuid, ultima timestamptz) language sql stable as $$ select public.t_u(c), now() - make_interval(days => d) from (values ('01', '08', 10), ('01', '09', 90), ('02', '08', 10)) v(n, c, d) where public.t_u(v.n) = $1 $$;
create or replace function public.cfx_promo_negocios_app(u uuid) returns jsonb language sql stable as $$ select coalesce(jsonb_agg(jsonb_build_object('n', public.t_u(v.n), 'nombre', 'Local ' || v.n)), '[]') from (values ('01', '08'), ('01', '09'), ('02', '08')) v(n, c) where public.t_u(v.c) = u $$;
create table public.t_ventas (n uuid, cuenta uuid, at timestamptz, monto int);
create or replace function public.cfx_promo_ventas_app(n uuid, p_desde timestamptz) returns table (cuenta uuid, at timestamptz, monto bigint) language sql stable as $$ select v.cuenta, v.at, v.monto::bigint from public.t_ventas v where v.n = $1 $$;
create function public.t_camp(x text, p jsonb default '{}') returns uuid language plpgsql as $$ begin perform public.t_soy(x);
  return public.cfx_fecha_guardar('{"clave": "madre", "titulo": "Regalos para mamá", "pct": 15}'::jsonb || jsonb_build_object('desde', public.t_dia(0), 'hasta', public.t_dia(5)) || p); end $$;
create function public.t_menu(x text) returns text language plpgsql as $$ begin perform public.t_soy(x); return public.cfx_fechas_menu(public.t_u(x)) ->> '_fechas'; end $$;
create function public.t_lista(x text) returns jsonb language plpgsql as $$ begin perform public.t_soy(x); return public.cfx_fechas_mias() -> 'lista' -> 0; end $$;
create table public.t_c (k text primary key, id uuid);

-- Llega en espera: nadie lo ve
select public.cfx_modulo_registrar('{"clave": "fechas", "nombre": "Campañas de temporada", "detalle": "x", "prendido": false}');
update public.cfx_modulos_registro set estado = 'espera', prendido = false where clave = 'fechas';
select public.t_ok(public.t_menu('01') is null, 'en espera no aparece'); select public.t_falla($$ select public.t_camp('01') $$, '%es un módulo%');
-- Lanzado: 1 gratis por negocio, máx. 15 días
update public.cfx_modulos_registro set estado = 'activo', prendido = true, precio = 5000, gratis_todos = false, premium = false, oculto = false where clave = 'fechas';
select public.t_ok(public.t_menu('01') = 'gratis', 'lanzado: le queda la gratis');
select public.t_falla($$ select public.t_camp('01', jsonb_build_object('hasta', public.t_dia(20))) $$, 'Máximo 15 días');
select public.t_falla($$ select public.t_camp('01', '{"pct": 95}') $$, 'El descuento va de 1 a 90%');
insert into public.t_c select 'a', public.t_camp('01');
select public.t_falla($$ select public.t_camp('01') $$, '%es un módulo%'); select public.t_ok(public.t_menu('01') = 'ver', 'usada la gratis: solo mirar');
-- La ve su cliente, en tarjeta, con su descuento
select public.t_ok(public.t_toca('09') @> '{"tipo": "promo", "formato": "tarjeta", "datos": {"titulo": "Regalos para mamá · −15%", "de": "Local 01"}}', 'le sale a su cliente');
select public.t_ok(coalesce(public.t_clave('03'), '') not like 'promo:%', 'a quien no es cliente, no');
-- Teléfono: 1 vez; y ese día no se repite en la app
select public.t_ok(public.cfx_avisos_push_tarea() > 0 and public.t_b($$ (select count(*) = 2 from public.t_promo where cuenta in (public.t_u('08'), public.t_u('09')) and titulo || cuerpo like '%mamá%') $$), 'llega al teléfono de sus 2 clientes'); select public.t_ok(public.cfx_avisos_push_tarea() = 0, 'una sola vez');
select public.t_ok(public.t_toca('09') is null, 'máximo 1 al día por negocio');
-- Otro negocio: su turno es aparte
insert into public.t_c select 'b', public.t_camp('02'); select public.t_ok(public.t_mira('08') = 'promo:' || (select id from public.t_c where k = 'b'), 'la de otro negocio sí le sale'); select public.t_ok(public.t_toca('08') is null, 'y también 1 al día');
-- Vendido: solo compras de quien la recibió antes, dentro de la campaña
insert into public.t_ventas values (public.t_u('01'), public.t_u('09'), now() + interval '1 second', 12000), (public.t_u('01'), public.t_u('09'), now() - interval '2 days', 5000), (public.t_u('01'), public.t_u('03'), now() + interval '1 second', 9000);
select public.t_ok(public.t_lista('01') @> '{"avisados": 2, "compras": 1, "vendido": 12000}', 'vendió 12.000 con la campaña');
-- Con el módulo: a quién avisar
insert into public.cfx_modulos_negocio (negocio, modulo, hasta) values (public.t_u('01'), 'fechas', now() + interval '30 days');
select public.t_ok(public.t_menu('01') = 'si', 'con el módulo: puede'); update public.cfx_anuncios set activo = false; select public.t_manana();
insert into public.t_c select 'c', public.t_camp('01', '{"a_quien": "dormidos"}');
select public.t_ok(public.t_toca('08') is null and public.t_clave('09') = 'promo:' || (select id from public.t_c where k = 'c'), 'solo a quienes no compran hace 60 días');
-- 🔕 Silenciar ese negocio, y volver
select public.t_soy('09'); select public.cfx_promo_silenciar((select id from public.t_c where k = 'c')); select public.t_ok(public.t_toca('09') is null and public.cfx_avisos_push_tarea() = 0, 'silenciado: ni en la app ni al teléfono');
select public.t_soy('09'); select public.t_ok(public.cfx_avisos_pref() #>> '{silenciados,0,nombre}' = 'Local 01', 'aparece en su lista'); select public.cfx_promo_escuchar(public.t_u('01')); select public.t_ok(public.t_toca('09') is not null, 'y puede volver');
-- Se le vence el módulo: deja de salir · promos aparte · 3 activas
update public.cfx_modulos_negocio set hasta = now() - interval '30 days' where modulo = 'fechas'; select public.t_ok(public.t_toca('09') is null, 'sin el módulo deja de salir');
update public.cfx_modulos_negocio set hasta = now() + interval '30 days' where modulo = 'fechas'; select public.t_camp('01'); select public.t_camp('01'); select public.t_falla($$ select public.t_camp('01') $$, 'Máximo 3 campañas%');
select public.t_soy('01'); select public.t_ok(jsonb_array_length(public.cfx_promos_mias() -> 'lista') = 0, 'no se mezclan con 📣 promos') where jsonb_typeof(public.cfx_promos_mias()) = 'object';
rollback;
