-- G235 parte 5 · 📅 Calendario de temporadas, OK de Josué, 📲 promos al teléfono y 📊 resultados. Corre en una base local con el núcleo puesto y no deja nada (rollback).
-- psql -v ON_ERROR_STOP=1 -f pruebas/g235_calendario.sql   (cada línea que falla corta con su motivo). Lista 10.000 · −30 % = 7.000 · con cargo del 4 % = 7.280.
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
-- 01 a 04 = dueños · 09 = cliente (sin negocio)
create or replace function public.cfx_destinatarios(p_destino text) returns setof uuid language sql stable as $$ select public.t_u(x) from unnest(case p_destino when 'negocios' then array['01', '02', '03', '04'] when 'clientes' then array['09'] else array['01', '02', '03', '04', '09'] end) x $$;
create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql stable as $$ select case when p_cuenta <> public.t_u('09') then p_cuenta end $$;
create function public.t_toca(x text) returns jsonb language plpgsql as $$ begin perform public.t_soy(x); return nullif(public.cfx_avisos_para_mi(false, true) -> 'aviso', 'null'); end $$;
create function public.t_id(k text) returns bigint language sql as $$ select id from public.cfx_temporadas where clave = k order by desde limit 1 $$;
create function public.t_dia(n int) returns text language sql as $$ select (public.cfx_modulos_hoy() + n)::text $$;
delete from public.cfx_temporadas; delete from public.cfx_config where clave = 'temporadas';
select public.t_soy('01'); select public.cfx_avisos_guardar('{"desde": 0, "hasta": 24}');

-- Fechas
select public.t_ok((select string_agg(k || ' ' || f.desde || ' ' || f.hasta, ' | ') from unnest(array['madre', 'padre', 'cyberday', 'ninez', 'blackfriday', 'f_viernes_santo', 'f_san_pedro', 'f_encuentro']) k cross join lateral public.cfx_temporada_fechas(k, 2027) f)
  = 'madre 2027-05-03 2027-05-09 | padre 2027-06-14 2027-06-20 | cyberday 2027-05-31 2027-06-02 | ninez 2027-08-02 2027-08-08 | blackfriday 2027-11-26 2027-11-29 | f_viernes_santo 2027-03-25 2027-03-26 | f_san_pedro 2027-06-27 2027-06-28 | f_encuentro 2027-10-10 2027-10-11', 'fechas que se mueven, año 2027');
-- Llegan listas, apagadas y solo las de esta app
select public.cfx_temporadas_admin();
select public.t_ok(jsonb_array_length(public.cfx_temporadas_admin() -> 'claves') = 3 and (select count(*) = 3 and not bool_or(activa) from public.cfx_temporadas where tipo = 'temporada'), 'solo las de esta app, y apagadas');
select public.t_ok((select count(*) = 11 and not bool_or(activa) from public.cfx_temporadas where tipo = 'feriado'), 'feriados listos y apagados');
select public.t_ok(public.cfx_temporadas_sembrar() = 0, 'sembrar de nuevo no repite');
-- El OK
update public.cfx_temporadas set desde = public.cfx_modulos_hoy() + 11, hasta = public.cfx_modulos_hoy() + 15 where tipo = 'temporada'; select public.cfx_temporadas_tarea();
select public.t_ok(not exists (select 1 from public.t_cm), 'a 11 días todavía no pregunta');
update public.cfx_temporadas set desde = public.cfx_modulos_hoy() + 10 where clave = 'san_valentin'; select public.cfx_temporadas_tarea(); select public.cfx_temporadas_tarea();
select public.t_ok((select count(*) = 1 and max(titulo) = '🎉 Viene 14 de febrero, ¿la activo?' from public.t_cm), 'a 10 días pregunta una sola vez');
update public.cfx_temporadas set desde = public.cfx_modulos_hoy(), hasta = public.cfx_modulos_hoy() + 3 where clave = 'san_valentin';
select public.t_ok(public.t_toca('01') is null, 'sin su OK no sale');
select public.t_falla($$ select public.cfx_temporada_guardar(jsonb_build_object('id', public.t_id('san_valentin'), 'accion', 'activar', 'pct', 31)) $$, 'El descuento va de 1 a 30%');
select public.t_falla($$ select public.cfx_temporada_guardar(jsonb_build_object('id', public.t_id('san_valentin'), 'items', '["duo"]'::jsonb)) $$, 'Solo módulos sueltos%');
select public.t_falla($$ select public.cfx_temporada_guardar(jsonb_build_object('id', public.t_id('madre'), 'accion', 'activar')) $$, 'Esta fecha cambia cada año%');
-- Activa, con los descuentos apagados: sale el saludo, sin precio
select public.cfx_temporada_guardar(jsonb_build_object('id', public.t_id('san_valentin'), 'accion', 'activar', 'pct', 30, 'items', '["sellos"]'::jsonb, 'publico', 'ambos', 'texto', 'Mi texto'));
select public.t_ok(public.t_toca('01') #>> '{datos,texto}' = 'Mi texto' and public.t_toca('01') -> 'datos' -> 'ofertas' is null and public.t_p('01') = 10000, 'activada con descuentos apagados: sale sin precio y se cobra normal');
select public.cfx_temporadas_config('{"descuentos": true}');
select public.t_ok(public.t_toca('01') #>> '{datos,ofertas,0,total}' = '7280' and jsonb_array_length(public.t_toca('01') #> '{datos,ofertas}') = 1 and public.t_toca('01') ->> 'formato' = 'popup', 'dueño: su oferta con el total a pagar');
select public.t_ok(public.t_toca('09') #> '{datos,ofertas}' is null and public.t_toca('09') #>> '{datos,texto}' like 'Se viene%', 'cliente: el saludo, sin precio ni oferta');
-- Teléfono: dueños y clientes, 1 al día, no a quien lo silenció
select public.t_soy('02'); select public.cfx_avisos_pref_guardar(false);
insert into public.cfx_consent (cuenta, tipo, si) select public.t_u(x), 'ofertas', true from unnest(array['01', '02', '03', '09']) x;  -- 04 nunca respondió
select public.t_ok(public.cfx_avisos_push_tarea() = 3 and not exists (select 1 from public.t_promo where cuenta = public.t_u('04')) and not exists (select 1 from public.t_promo where cuenta = public.t_u('02')) and not exists (select 1 from public.t_avisos), 'push: llega como promo solo a quien dijo que sí a las ofertas, no a quien silenció ni por el camino de los pagos');
select public.t_ok((select cuerpo like '%−30% en módulos%' from public.t_promo where cuenta = public.t_u('01')) and (select cuerpo not like '%\%%' from public.t_promo where cuenta = public.t_u('09')), 'push: el descuento solo al dueño');
select public.t_ok(public.cfx_avisos_push_tarea() = 0, 'push: máximo 1 al día');
update public.cfx_avisos_push set at = at - interval '1 day';
select public.t_ok(public.cfx_avisos_push_tarea() = 0, 'push: el mismo aviso no se repite otro día');
delete from public.cfx_avisos_push; select public.cfx_avisos_guardar('{"pausa": true}');
select public.t_ok(public.cfx_avisos_push_tarea() = 0, 'push: respeta Pausar todo'); select public.cfx_avisos_guardar('{"pausa": false}');
insert into public.cfx_avisos_push (cuenta, clave) select public.t_u('03'), 'temporada:x' || i from generate_series(1, 3) i;
select public.t_ok(public.t_toca('03') is null, 'lo que llegó al teléfono cuenta en el máximo del día'); delete from public.cfx_avisos_push;
-- Resultados: la ve, compra, activa el automático y sigue
select public.t_toca('01'); select public.cfx_aviso_marcar('temporada:' || public.t_id('san_valentin'), 'vista'); select public.cfx_aviso_marcar('temporada:' || public.t_id('san_valentin'), 'clic');
select public.t_ok(public.t_paga('01') = 7280, 'cobra lo que mostró el aviso');
select public.t_ok(public.t_toca('01') is null, 'ya la compró: no le sale más');
create function public.t_res(k text) returns jsonb language sql as $$ select x from jsonb_array_elements(public.cfx_avisos_resultados(365)) x where x ->> 'clave' = k $$;
select public.t_ok(public.t_res('temporada:' || public.t_id('san_valentin')) @> '{"vistos": 1, "clics": 1, "compras": 1, "vendido": 7280, "terceros": 0, "autos": 0}', 'resultados: 1 compra de 7.280');
select public.t_pasan('01', 29); select public.t_paga('01'); select public.t_pasan('01', 29); select public.t_paga('01');
select public.t_ok(public.t_res('temporada:' || public.t_id('san_valentin')) @> '{"compras": 1, "terceros": 1, "siguen": 0}', 'resultados: llegó al tercer pago');
select public.t_pasan('01', 29);
select public.t_ok(public.t_paga('01') = 10400 and public.t_res('temporada:' || public.t_id('san_valentin')) @> '{"terceros": 1, "siguen": 1, "vendido": 21840}', 'resultados: siguió después del tercero, al precio normal');
-- Termina sola · este año no · volver
update public.cfx_temporadas set desde = public.cfx_modulos_hoy() - 5, hasta = public.cfx_modulos_hoy() - 1 where clave = 'san_valentin';
select public.t_ok(public.t_toca('04') is null and public.t_p('04') = 10000, 'pasó su fecha: ni aviso ni precio');
update public.cfx_temporadas set desde = public.cfx_modulos_hoy() + 5, avisada = null where clave = 'navidad';
select public.cfx_temporada_guardar(jsonb_build_object('id', public.t_id('navidad'), 'accion', 'no')); delete from public.t_cm; select public.cfx_temporadas_tarea();
select public.t_ok(not exists (select 1 from public.t_cm), 'este año no: no pregunta más');
select public.t_ok(jsonb_typeof(public.cfx_avisos_calendario()) = 'array' and public.cfx_aviso_ver('temporada:' || public.t_id('navidad')) #>> '{datos,titulo}' = 'Prepárate para Navidad', 'calendario y vista previa');
rollback;
