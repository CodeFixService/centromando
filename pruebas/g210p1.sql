-- G210 parte 1 · 🚀 Lanzamientos: base del núcleo re-ejecutable. psql -d p_estacionamiento -f g210p1.sql  (falla con el SQL viejo: sin estado/orden_lanzamiento)
\set ON_ERROR_STOP 1
set client_min_messages = warning;
create temp table r (n int, ok boolean, t text);
-- 1) De fábrica todo 'activo' (nada cambia hoy) y solo se aceptan 'activo' | 'espera'.
insert into r select 1, not exists (select 1 from public.cfx_modulos_registro where estado <> 'activo'), 'de fábrica todo activo';
do $$ begin update public.cfx_modulos_registro set estado = 'pausa' where clave = 'acceso'; insert into r values (1, false, 'aceptó estado pausa');
exception when check_violation then null; end $$;
-- 2) ⬆️ Actualizar base (correr la lista de fichas otra vez) NO pisa lo que Josué dejó en espera ni su orden.
update public.cfx_modulos_registro set estado = 'espera', orden_lanzamiento = 3, clasificacion = 'espera', lanzar_el = now() + interval '1 day' where clave = 'acceso';
select public.cfx_modulos_fichas(array['destacar', 'acceso', 'descuentos'], array['ganancias']);
alter table public.cfx_modulos_registro add column if not exists estado text not null default 'activo';
insert into r select 2, (select estado = 'espera' and orden_lanzamiento = 3 and clasificacion = 'espera' and lanzar_el is not null from public.cfx_modulos_registro where clave = 'acceso'), 'actualizar base no pisa espera/orden';
-- 3) Sin negocio (cliente sin cuenta de negocio) lo en espera no se ve; lo activo sí.
insert into r select 3, not public.cfx_modulo_ve('acceso', null) and public.cfx_modulo_ve('destacar', null) and public.cfx_modulo_espera('acceso') and not public.cfx_modulo_espera('nada'), 'cfx_modulo_ve / cfx_modulo_espera';
update public.cfx_modulos_registro set estado = 'activo', orden_lanzamiento = null, clasificacion = null, lanzar_el = null where clave = 'acceso';
select n, case when ok then '✓' else '✗' end, t from r order by n;
select count(*) filter (where not ok) as fallas from r;
