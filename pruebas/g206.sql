-- G206 · 🌐 Dominio propio (núcleo dominio_negocio.sql) en la base de Estaciona: psql -d p_estacionamiento -f g206.sql
\set ON_ERROR_STOP 1
set client_min_messages = warning;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'duenoa@x.cl'), ('00000000-0000-0000-0000-0000000000b2', 'duenob@x.cl'),
  ('00000000-0000-0000-0000-0000000000c3', 'cliente@x.cl'), ('00000000-0000-0000-0000-0000000000ad', 'admin@x.cl') on conflict do nothing;
insert into public.perfiles (id, email, nombre) values ('00000000-0000-0000-0000-0000000000a1', 'duenoa@x.cl', 'Dueño A'), ('00000000-0000-0000-0000-0000000000b2', 'duenob@x.cl', 'Dueño B'),
  ('00000000-0000-0000-0000-0000000000c3', 'cliente@x.cl', 'Cliente'), ('00000000-0000-0000-0000-0000000000ad', 'admin@x.cl', 'Admin') on conflict (id) do nothing;
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
insert into public.estacionamientos (dueno, titulo, direccion, lat, lng) values ('00000000-0000-0000-0000-0000000000a1', 'A', 'x', -33.4, -70.6), ('00000000-0000-0000-0000-0000000000b2', 'B', 'y', -33.4, -70.6);
create temp table r (n int, ok boolean, t text);
grant all on r to public;
-- 1) Cliente sin estacionamiento: no puede. Dueño A pide "MiNegocio.cl" → www.minegocio.cl, pedido.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c3', false);
insert into r select 1, (public.cfx_dominio_mio() ->> 'puede') = 'false', 'cliente no puede';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
insert into r select 2, (public.cfx_dominio_pedir('https://MiNegocio.cl/') -> 'dominio' ->> 'host') = 'www.minegocio.cl', 'A pide → www.minegocio.cl';
-- 2) Dueño B no puede tomar el mismo dominio; dominios de CodeFix rechazados.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
do $$ begin perform public.cfx_dominio_pedir('www.minegocio.cl'); insert into r values (3, false, 'B tomó el dominio de A'); exception when others then insert into r values (3, sqlerrm like '%otro negocio%', 'B no puede usar el de A'); end $$;
do $$ begin perform public.cfx_dominio_pedir('x.workers.dev'); insert into r values (4, false, 'aceptó workers.dev'); exception when others then insert into r values (4, true, 'workers.dev rechazado'); end $$;
-- 3) Pedido aún no abre nada; B no es admin.
insert into r select 5, public.cfx_dominio_por_host('www.minegocio.cl') is null, 'pedido no abre';
do $$ begin perform public.cfx_dominio_admin(1, 'activo'); insert into r values (6, false, 'B activó sin ser admin'); exception when others then insert into r values (6, true, 'solo admin activa'); end $$;
-- 4) Admin activa → abre SOLO el perfil de A (con o sin www). A no puede cambiarlo sin quitar.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.cfx_dominio_admin((select id from public.cfx_dominios where host = 'www.minegocio.cl'), 'activando');
select public.cfx_dominio_admin((select id from public.cfx_dominios where host = 'www.minegocio.cl'), 'activo');
insert into r select 7, (public.cfx_dominio_por_host('MINEGOCIO.cl') ->> 'ruta') = '#/u/00000000-0000-0000-0000-0000000000a1', 'activo abre el perfil de A';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
do $$ begin perform public.cfx_dominio_pedir('www.otro.cl'); insert into r values (8, false, 'cambió activo sin quitar'); exception when others then insert into r values (8, true, 'activo: quitar antes de cambiar'); end $$;
-- 5) A quita → deja de abrir al tiro (baja) y el admin lo borra.
select public.cfx_dominio_quitar();
insert into r select 9, public.cfx_dominio_por_host('www.minegocio.cl') is null and (select estado from public.cfx_dominios where host = 'www.minegocio.cl') = 'baja', 'quitar: no abre y queda baja';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.cfx_dominio_admin((select id from public.cfx_dominios where host = 'www.minegocio.cl'), 'borrar');
insert into r select 10, not exists (select 1 from public.cfx_dominios), 'admin borra';
-- 6) anon no lee la tabla.
set role anon;
do $$ begin perform 1 from public.cfx_dominios; insert into r values (11, false, 'anon lee la tabla'); exception when others then insert into r values (11, true, 'tabla cerrada a anon'); end $$;
reset role;
select n, case when ok then '✓' else '✗' end, t from r order by n;
select count(*) filter (where not ok) as fallas from r;
