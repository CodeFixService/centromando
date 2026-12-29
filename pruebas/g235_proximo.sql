-- G235 parte 3 · 🔜 Próximamente → 🚀 Ya disponible → ⏰ Quedan 2 días. Corre en una base local con el núcleo puesto y no deja nada (rollback).
-- psql -v ON_ERROR_STOP=1 -f pruebas/g235_proximo.sql   (cada línea que falla corta con su motivo)
begin;
create or replace function public.cfx_es_admin() returns boolean language sql as 'select true';
do $$ begin if to_regprocedure('public.super_check()') is not null then execute format('create or replace function public.super_check() returns %s language plpgsql as ''begin %s end''', pg_get_function_result('public.super_check()'::regprocedure), case when pg_get_function_result('public.super_check()'::regprocedure) = 'void' then 'return;' else 'return true;' end); end if; end $$;  -- en la base del CM
create table public.t_avisos (cuenta uuid, titulo text, cuerpo text);
create or replace function public.cfx_avisar(p_cuenta uuid, p_titulo text, p_cuerpo text) returns void language sql security definer as 'insert into public.t_avisos values ($1, $2, $3)';
create or replace function public.cfx_negocio_de_cuenta(uuid) returns uuid language sql as $$ select case when $1 in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') then '00000000-0000-0000-0000-00000000000a'::uuid end $$;
create or replace function public.cfx_negocio_dueno_app(uuid) returns uuid language sql as 'select $1';
create function public.t_soy(x text) returns void language sql as $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || x, true) $$;
create function public.t_ok(b boolean, que text) returns void language plpgsql as $$ begin if b is not true then raise exception '❌ %', que; end if; raise notice '✅ %', que; end $$;
create function public.t_falla(q text, con text) returns void language plpgsql as $$ begin begin execute q; exception when others then
  perform public.t_ok(sqlerrm like con, 'frena: ' || sqlerrm); return; end; raise exception '❌ no frenó: %', q; end $$;
create function public.t_corre() returns void language sql as $$ update public.cfx_modulos_registro set editado = now() - interval '6 minutes'; select public.cfx_modulos_lanzar_programados() $$;
create function public.t_dia(n int) returns text language sql as $$ select to_char(public.cfx_modulos_hoy() + n, 'YYYY-MM-DD') $$;
create function public.t_toca() returns jsonb language sql as $$ update public.cfx_avisos_vistos set ultima = ultima - interval '9 hours', ultimo_dia = ultimo_dia - 1; select nullif(public.cfx_avisos_para_mi(false, true) -> 'aviso', 'null') $$;
delete from public.cfx_modulos_registro;
insert into public.cfx_config values ('modulos_venta', '{"activo": true, "precio": 990}') on conflict (clave) do update set valor = excluded.valor;
select public.t_soy('a');
select public.cfx_modulo_registrar('{"clave": "sellos", "nombre": "Tarjeta de sellos", "detalle": "Premia a quien vuelve", "prendido": false}');
update public.cfx_modulos_registro set estado = 'espera', precio = 5990;
select public.cfx_avisos_guardar('{"desde": 0, "hasta": 24}');

-- Validaciones del servidor
update public.cfx_modulos_registro set detalle = '';
select public.t_falla($$ select public.cfx_modulo_programar('sellos', now() + interval '5 days') $$, 'La demo saldría vacía%') where not exists (select 1 from public.cfx_modulos_catalogo() where clave = 'sellos' and detalle <> '');
update public.cfx_modulos_registro set detalle = 'Premia a quien vuelve';
-- Programado: recién se anuncia cuando pasa el cron
select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 3990, 'hasta', public.t_dia(20), 'cuando', now() + interval '5 days'));
select public.t_ok(public.t_toca() is null, 'recién programado: todavía no se anuncia');
select public.t_corre();
select public.t_ok((x ->> 'tipo') = 'proximo' and x ->> 'formato' = 'popup' and (x #>> '{datos,dias}')::int = 5 and (x #>> '{datos,precio,precio}')::int = 3990 and (x #>> '{datos,precio,lista}')::int = 5990, 'dueño: Próximamente, faltan 5, a 3990')
  from (select public.t_toca() x) q;
select public.t_ok(jsonb_array_length(t -> 'proximos') = 1 and t #>> '{proximos,0,precio,precio}' = '3990' and jsonb_array_length(t -> 'modulos') = 0, 'en 🧩 Módulos sale en Próximamente y no se vende') from (select public.cfx_modulos_tienda() t) q;
select public.t_soy('b');
select public.t_ok(x ->> 'tipo' = 'proximo' and not (x -> 'datos') ? 'precio', 'equipo: sin precio') from (select public.t_toca() x) q;
select public.t_ok(not (public.cfx_modulos_tienda() #> '{proximos,0}') ? 'precio', 'equipo: sin precio en la tienda');
select public.t_soy('c'); select public.t_ok(public.t_toca() is null, 'cliente: nada');
-- Precio bloqueado
select public.t_soy('a');
select public.t_falla($$ select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 4990, 'hasta', public.t_dia(20), 'cuando', now() + interval '5 days')) $$, 'Ya se anunció a $3990: no puede%');
select public.t_falla($$ select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 3990, 'hasta', public.t_dia(10), 'cuando', now() + interval '5 days')) $$, '%no se puede acortar');
select public.t_falla($$ select public.cfx_modulo_ficha_guardar('sellos', '{"lanzamiento": null}') $$, 'Ya se anunció%');
-- Cambia la fecha: se corrige solo, sigue siendo el mismo aviso
select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 3990, 'hasta', public.t_dia(20), 'cuando', now() + interval '3 days')); select public.t_corre();
select public.t_ok((public.t_toca() #>> '{datos,dias}')::int = 3, 'cambió la fecha: faltan 3');
-- Demo no lo apaga; Avísame sí
select public.cfx_aviso_marcar(public.t_toca() ->> 'clave', 'demo'); select public.t_ok(public.t_toca() ->> 'tipo' = 'proximo', 'ver la demo no lo apaga');
select public.t_ok(public.cfx_modulo_avisame('sellos'), 'avísame'); select public.t_ok(public.t_toca() is null, 'ya pidió que le avisen: no insiste');
select public.t_ok((public.cfx_modulos_tienda() #>> '{proximos,0,avisame}')::boolean, 'la tienda lo recuerda');
-- Cancelar lo retira y el tope sigue
select public.cfx_modulo_programar('sellos', null); select public.t_corre();
select public.t_soy('b'); select public.t_ok(public.t_toca() is null and public.cfx_modulos_tienda() -> 'proximos' = '[]', 'cancelado: se retira');
select public.t_falla($$ select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 4990, 'hasta', public.t_dia(20))) $$, 'Ya se anunció%');
-- Lo relanza y llega el día: sale solo, y a quien lo pidió le llega
select public.cfx_modulo_lanzar_con('sellos', jsonb_build_object('precio', 3990, 'hasta', public.t_dia(20), 'cuando', now() + interval '2 days')); select public.t_corre();
select public.t_ok(public.t_toca() ->> 'tipo' = 'proximo', 'reprogramado: vuelve a salir');
update public.cfx_modulos_registro set lanzar_el = now() - interval '1 minute'; select public.t_corre();
select public.t_ok(count(*) = 1 and min(titulo) like '🚀 Ya salió%' and min(cuenta::text) like '%a', 'aviso a quien lo pidió, una vez') from public.t_avisos;
select public.t_ok(x ->> 'tipo' = 'lanzamiento' and (x #>> '{datos,anunciado}')::boolean, 'pasa solo a Ya disponible') from (select public.t_toca() x) q;
select public.t_soy('a');
select public.t_ok(public.cfx_modulo_precio_neg('sellos', '00000000-0000-0000-0000-00000000000a') ->> 'precio' = '3990', 'sale al precio anunciado');
update public.cfx_modulos_registro set lanzamiento = null;
select public.t_ok(public.cfx_modulo_precio_neg('sellos', '00000000-0000-0000-0000-00000000000a') ->> 'precio' = '3990', 'aunque se borre el precio, cobra lo anunciado');
-- Últimos 2 días
update public.cfx_modulos_registro set lanzamiento = jsonb_build_object('precio', 3990, 'hasta', public.t_dia(1)), anuncio = anuncio || jsonb_build_object('hasta', public.t_dia(1));
select public.t_ok(x ->> 'tipo' = 'ultimo' and x #>> '{datos,dias}' = '2' and x #>> '{datos,precio,precio}' = '3990', 'dueño: quedan 2 días') from (select public.t_toca() x) q;
select public.t_ok(count(*) = 0, 'reemplaza al de módulo nuevo') from public.cfx_avisos_candidatos('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', true, public.cfx_avisos_cfg(), null) where tipo = 'lanzamiento';
select public.t_soy('b'); select public.t_ok(public.t_toca() ->> 'tipo' = 'lanzamiento', 'equipo: sigue con el de módulo nuevo');
select public.t_soy('a'); select public.t_ok(public.cfx_aviso_marcar(public.t_toca() ->> 'clave', 'no_mas'), 'no mostrar más'); select public.t_ok(public.t_toca() is null, 'ni último ni módulo nuevo');
update public.cfx_modulos_registro set lanzamiento = jsonb_build_object('precio', 3990, 'hasta', public.t_dia(-1)), anuncio = anuncio || jsonb_build_object('hasta', public.t_dia(-1)), lanzado_at = now() - interval '20 days';
select public.t_ok(public.cfx_modulo_precio_neg('sellos', '00000000-0000-0000-0000-00000000000a') ->> 'precio' = '5990', 'pasado el plazo: precio normal');
-- Panel
select public.cfx_modulo_a_espera('sellos'); select public.cfx_modulo_programar('sellos', now() + interval '9 days') where false;
update public.cfx_modulos_registro set lanzamiento = null, anuncio = null; select public.cfx_modulo_programar('sellos', now() + interval '9 days');
select public.t_ok(string_agg(x ->> 'tipo', ',') = 'proximo,lanzamiento', 'calendario: ' || string_agg(x::text, ' ')) from jsonb_array_elements(public.cfx_avisos_calendario()) x;
select public.t_ok(public.cfx_aviso_ver('proximo:sellos') #>> '{datos,dias}' = '9' and public.cfx_aviso_ver('ultimo:sellos') is not null, 'vista previa');
select public.t_ok((public.cfx_modulos_cm() #>> '{fichas,0,avisame}') = '0', 'ficha del CM');
rollback;
