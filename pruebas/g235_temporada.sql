-- G235 parte 4 · 🎉 Precio de temporada (reglas a → k) y 🔁 automático que falla. Corre en una base local con el núcleo puesto y no deja nada (rollback).
-- psql -v ON_ERROR_STOP=1 -f pruebas/g235_temporada.sql   (cada línea que falla corta con su motivo). Lista 10.000 · temporada −30 % = 7.000 · cargo online 4 % = 7.280.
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
insert into public.cfx_temporadas (clave, nombre, desde, hasta, pct, items, activa) values ('t', 'Black Friday', public.cfx_modulos_hoy(), public.cfx_modulos_hoy(), 30, array['sellos'], true);

select public.t_ok(public.t_p('01') = 10000, 'descuentos apagados: precio normal');
update public.cfx_config set valor = '{"descuentos": true}' where clave = 'temporadas';
-- a
select public.t_ok(public.t_p('01') = 7000 and (public.t_pn('01') ->> 'anual')::int = 10000 and public.t_pn('01') #>> '{temporada,total}' = '7280', 'a) mes a 7.000 (7.280 con cargo); el año, normal');
select public.t_ok(public.t_p('01', 'duo') = 15000 and public.t_p('01', 'cupones') = 10000, 'a) ni combos ni módulos fuera de la temporada');
select public.t_ok(public.t_paga('02', 'anual') = 104000 and public.t_b($q$(select temp is null from public.cfx_pagos where cuenta = public.t_u('02'))$q$), 'a) el año se cobra normal');
-- c
insert into public.t_premium values (public.t_u('03'));
select public.t_ok(public.t_p('03') = 7000 and public.t_pn('03') ->> 'normal' = '8000', 'c) Premium −20 % no se suma: 7.000');
insert into public.cfx_modulos_cupones (codigo, tipo, valor, activo) values ('MITAD', 'pct', 50, true), ('DIEZ', 'pct', 10, true);
select public.t_ok(public.t_paga('04', 'mensual', 'sellos', 'MITAD') = 5200 and public.t_b($q$(select temp is null and cupon = 'MITAD' from public.cfx_pagos where cuenta = public.t_u('04'))$q$), 'c) cupón más bajo: 5.000 y no es temporada');
select public.t_ok(public.t_paga('05', 'mensual', 'sellos', 'DIEZ') = 7280 and public.t_b($q$(select temp is not null and cupon is null from public.cfx_pagos where cuenta = public.t_u('05'))$q$), 'c) temporada más baja: el cupón no se gasta');
-- b
select public.t_ok(public.t_paga('06', 'mensual', 'duo') = 15600 and public.t_p('06') = 10000, 'b) lo pagó hace poco (en un combo): normal');
select public.t_pasan('06', 91); select public.t_ok(public.t_p('06') = 7000, 'b) a los 91 días: temporada');
update public.cfx_modulos_registro set lanzamiento = jsonb_build_object('precio', 9000) where clave = 'sellos';
select public.t_ok(public.t_p('01') = 9000, 'b) con precio de lanzamiento no entra'); update public.cfx_modulos_registro set lanzamiento = null;
-- d · 3 pagos (la temporada ya terminó)
select public.t_ok(public.t_paga('07') = 7280, 'd) pago 1'); select public.t_ok(public.t_paga('08') = 7280, 'd) pago 1 (otro)');
select public.t_ok(public.t_paga('20') = 7280 and public.t_paga('21') = 7280 and public.t_paga('22') = 7280 and public.t_paga('23') = 7280, 'más negocios');
-- h · pedido hoy, aprobado después · la prueba gratis no reserva
select public.t_soy('09'); select public.cfx_pago_pedir('mensual', 7000, 'transferencia', 'data:image/png;base64,' || repeat('A', 300), '', null, null, 'sellos');
select public.t_soy('10'); insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values (public.t_u('10'), 'sellos', now() + interval '7 days', 'prueba');
update public.cfx_temporadas set desde = desde - 3, hasta = hasta - 1;
select public.t_ok(public.t_p('01') = 10000 and public.t_p('10') = 10000, 'h) terminó: normal, también para quien está en prueba');
select public.cfx_pago_aprobar((select id from public.cfx_pagos where cuenta = public.t_u('09'))); select public.t_ok(public.t_p('09') = 7000 and public.t_pn('09') #>> '{temporada,quedan}' = '2', 'h) aprobado tarde: vale el precio de cuando lo pidió');
select public.t_pasan('07', 28); select public.t_ok(public.t_paga('07') = 7280, 'd) pago 2'); select public.t_pasan('07', 35);
select public.t_ok(public.t_paga('07') = 7280 and public.t_p('07') = 10000, 'd) pago 3 (5 días tarde) y el 4.º es normal');
select public.t_pasan('08', 38); select public.t_ok(public.t_p('08') = 10000, 'd) atraso de 8 días: lo pierde');
select public.t_ok(public.t_paga('08') = 10400 and public.t_p('08') = 10000, 'd) y no lo recupera al volver a pagar');
-- e, f · automático
select public.t_ok(public.t_sub('20') = 7280, 'e) activa el automático a 7.000'); select public.t_cobra('20'), public.t_pasan('20', 30), public.t_cobra('20'), public.t_pasan('20', 30), public.t_cobra('20');
select public.t_ok(public.t_pn('20') #>> '{temporada,pagos}' = '4' and public.t_p('20') = 7000, 'e) 4 pagos y sigue en 7.000');
select public.t_soy('20'); select public.t_ok(q ->> 'hoy' = '7280' and q ->> 'despues' = '10400' and q ->> 'quedan' = '0', 'f) antes de quitar dice qué pierde') from (select public.cfx_modulo_quitar_ver('sellos') q) z;
select public.cfx_mp_sub_quitar('sellos'); select public.t_ok(public.t_p('20') = 10000, 'f) desactivó con los 3 hechos: normal'); select public.t_ok(public.t_sub('20') = 10400, 'f) si lo reactiva, normal');
select public.t_sub('21'); select public.cfx_modulo_quitar_ver('sellos') q \gset
select public.t_ok((:'q')::jsonb ->> 'quedan' = '2' and (:'q')::jsonb ->> 'despues' = '7280', 'f) con 1 pago hecho: avisa que le quedan 2');
select public.cfx_mp_sub_quitar('sellos'); select public.t_ok(public.t_p('21') = 7000 and public.t_sub('21') = 7280 and public.t_pn('21') #>> '{temporada,auto}' = 'true', 'f) con pagos pendientes lo reactiva y recupera el precio fijo');
-- g · falló no es desactivó
select public.t_cobra('21'), public.t_cobra('21'), public.t_pasan('21', 91); select public.t_estado('21', 'cancelled', 'rejected');
select public.t_ok(public.t_b($q$exists (select 1 from public.cfx_mp_subs where cuenta = public.t_u('21') and baja = 'falla' and falla_hasta > now())$q$) and public.t_der('21') and public.t_p('21') = 7000, 'g) cancelada por falla: sigue el módulo y su precio');
select public.t_ok(exists (select 1 from public.t_avisos where cuenta = public.t_u('21') and titulo like '⚠️ No pudimos%'), 'g) y se le avisa');
select public.t_pasan('21', 7); select public.t_ok(public.t_p('21') = 10000 and not public.t_der('21'), 'g) pasados los 7 días: lo pierde');
select public.t_sub('22'), public.t_cobra('22'), public.t_cobra('22'); select public.t_estado('22', 'paused', 'rejected', 'red'); select public.t_pasan('22', 92);
select public.t_ok(public.t_der('22') and public.t_sub('22') = 7280, 'g) pausada: la activa de nuevo y conserva el precio');
select public.t_ok(public.t_der('22'), 'g) mientras la activa no se le apaga');
select public.t_sub('23'), public.t_cobra('23'), public.t_cobra('23'); select public.t_estado('23', 'cancelled', 'approved'); select public.t_ok(public.t_p('23') = 10000, 'g) la canceló la persona en Mercado Pago: normal');
-- m, g · el automático de siempre (sin temporada) también conserva su precio si falla
update public.cfx_modulos_registro set precio = 5000 where clave = 'sellos'; select public.t_sub('11'), public.t_cobra('11'); update public.cfx_modulos_registro set precio = 10000 where clave = 'sellos';
select public.t_pasan('11', 31); select public.t_estado('11', 'cancelled', 'rejected'); select public.t_ok(public.t_p('11') = 5000 and public.t_pn('11') -> 'temporada' = 'null' and public.t_sub('11') = 5200, 'g) sin temporada: conserva sus 5.000 para reactivarlo');
-- i · regalos, días gratis y devueltos
update public.cfx_temporadas set hasta = public.cfx_modulos_hoy();
select public.t_ok(public.t_paga('12', 'mensual', 'sellos', null, true) = 10400 and public.t_p('12') = 7000, 'i) un regalo es a precio normal y no gasta la temporada');
select public.t_ok(public.t_paga('13') = 7280, 'i) pago'); select public.cfx_modulo_dar_derecho(public.t_u('13'), 'sellos', 30, 'regalo', ''); select public.t_ok(public.t_pn('13') #>> '{temporada,pagos}' = '1', 'i) los días gratis no cuentan');
select public.t_soy('13'); select public.cfx_pago_devuelto((select id from public.cfx_pagos where cuenta = public.t_u('13'))); select public.t_ok(public.t_pn('13') #>> '{temporada,quedan}' = '3', 'i) devuelto: no cuenta');
-- j · nadie paga más que el normal
update public.cfx_modulos_registro set precio = 6000 where clave = 'sellos'; select public.t_ok(public.t_p('09') = 6000, 'j) bajó el normal a 6.000: paga 6.000');
select public.cfx_temporada_diario(); select public.cfx_temporada_diario();
select public.t_ok((select count(*) from public.t_cm where titulo like '💸%') = 1 and exists (select 1 from jsonb_array_elements(public.cfx_mp_subs_admin() -> 'items') x where (x ->> 'cara')::boolean and x ->> 'normal' = '6240'), 'j) el Centro de Mando avisa las más caras, una vez');
update public.cfx_modulos_registro set precio = 10000 where clave = 'sellos';
-- Si algo de temporada falla, se cobra como siempre
drop function public.cfx_temporada_de(text); select public.t_ok(public.t_p('01') = 10000, 'falla la temporada: se cobra el normal');
select public.t_ok(jsonb_array_length(public.cfx_modulos_tienda() -> 'modulos') = 2, 'la tienda abre igual') from public.t_soy('01');
rollback;
