-- G235 parte 6 · 🔔 El turno único: máximo al día, prioridad, horas, pausa, silencio y el pago que SIEMPRE llega. Corre en una base local con el núcleo puesto y no deja nada (rollback).
-- psql -v ON_ERROR_STOP=1 -f pruebas/g235_turno.sql   (cada línea que falla corta con su motivo)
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

-- Prioridad: módulo nuevo (20) → temporada (30) → anuncio (55)
update public.cfx_modulos_registro set lanzado_at = now() - interval '1 hour' where clave = 'sellos'; update public.cfx_modulos_registro set lanzado_at = null where clave = 'cupones';
insert into public.cfx_temporadas (clave, nombre, desde, hasta, pct, activa) values ('madre', 'Día de la Madre', public.cfx_modulos_hoy(), public.cfx_modulos_hoy() + 3, 20, true);
insert into public.cfx_anuncios (id, campana, publico, titulo, activo) values (gen_random_uuid(), gen_random_uuid(), 'todos', 'Hola', true);
select public.t_ok(public.t_toca('01') ->> 'formato' = 'popup', 'el primero del día sale en ventana');
select public.t_ok(public.t_mira('01') like 'lanzamiento:sellos%', 'prioridad 1: el módulo nuevo');
select public.t_ok(public.t_toca('01') ->> 'formato' = 'tarjeta', 'los siguientes, en tarjeta');
select public.t_ok(public.t_mira('01') like 'temporada:%', 'prioridad 2: la temporada');
select public.t_ok(public.t_mira('01') like 'anuncio:%', 'prioridad 3: el anuncio');
select public.t_ok(public.t_toca('01') is null, 'máximo 3 al día: el cuarto no sale');
select public.t_manana(); select public.t_ok(public.t_clave('01') is not null, 'al otro día vuelve a salir');
-- Horas entre avisos · pausas · silencio
select public.t_mira('01'); select public.cfx_avisos_guardar('{"horas": 4}'); select public.t_ok(public.t_toca('01') is null, 'espera las horas entre uno y otro'); select public.cfx_avisos_guardar('{"horas": 0}');
select public.t_manana(); select public.cfx_avisos_guardar('{"tipos": {"lanzamiento": {"pausa": true}}}');
select public.t_ok(public.t_clave('02') like 'temporada:%', 'pausa de un tipo: sigue el que viene'); select public.cfx_avisos_guardar('{"tipos": {}}');
select public.cfx_avisos_guardar('{"pausa": true}'); select public.t_ok(public.t_toca('02') is null and public.t_toca('09') is null and public.cfx_avisos_push_tarea() = 0, 'Pausar todo: nada en la app ni al teléfono');
select public.t_soy('02'); select public.cfx_avisos_pref_guardar(false);
-- Con todo en pausa, máximo 0 y promos silenciadas, lo de los pagos llega igual
select public.t_soy('01'); select public.cfx_avisos_guardar('{"max_dia": 0, "push_dia": 0}'); delete from public.t_avisos;
select public.t_ok(public.t_paga('02') > 0 and public.t_b($$ exists (select 1 from public.t_avisos where cuenta = public.t_u('02')) $$), 'el aviso de pago llega con todo pausado y silenciado');
select public.t_ok(not exists (select 1 from public.t_promo where cuenta = public.t_u('02')), 'y no va como promo');
select public.t_soy('01'); select public.cfx_avisos_guardar('{"pausa": false, "max_dia": 3, "push_dia": 1}');
select public.t_ok(public.t_toca('02') is null, 'silenció las promos: no le sale ninguna');
-- ✕ dos veces o No mostrar más
select public.t_manana(); select public.cfx_aviso_marcar(public.t_clave('03'), 'no_mas'); select public.t_ok(public.t_clave('03') like 'temporada:%', 'No mostrar más: pasa al siguiente');
rollback;
