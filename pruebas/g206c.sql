-- G206 c · punto 1: los caminos viejos (Reservaki guardar_dominio) ya no guardan directo y un dominio viejo de otro negocio no bloquea la activación.
-- psql -d p_reservaki -f g206c.sql
\set ON_ERROR_STOP 1
set client_min_messages = warning;
set session_replication_role = replica;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a@x.cl'), ('00000000-0000-0000-0000-0000000000b2', 'b@x.cl'), ('00000000-0000-0000-0000-0000000000ad', public.admin_email()) on conflict do nothing;
insert into public.profiles (id, email, role, suspended) values ('00000000-0000-0000-0000-0000000000a1', 'a@x.cl', 'owner', false), ('00000000-0000-0000-0000-0000000000b2', 'b@x.cl', 'owner', false), ('00000000-0000-0000-0000-0000000000ad', public.admin_email(), 'admin', false) on conflict (id) do update set role = excluded.role;
insert into public.barberias (id, codigo, nombre, owner_id, dominio) values ('00000000-0000-0000-0000-00000000aaaa', 'spa-a', 'Spa A', '00000000-0000-0000-0000-0000000000a1', null),
  ('00000000-0000-0000-0000-00000000bbbb', 'spa-b', 'Spa B', '00000000-0000-0000-0000-0000000000b2', 'www.spacalma.cl') on conflict do nothing;  -- B: dominio guardado con el sistema viejo
update public.profiles set barberia_id = '00000000-0000-0000-0000-00000000aaaa' where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set barberia_id = '00000000-0000-0000-0000-00000000bbbb' where id = '00000000-0000-0000-0000-0000000000b2';
set session_replication_role = origin;
create temp table r (n int, ok boolean, t text); grant all on r to public;
-- 1) A usa la función vieja: queda ⏳ pedido, NO se guarda directo, y el dominio viejo de B todavía no da su marca (no está activo).
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
insert into r select 1, (public.guardar_dominio('spacalma.cl') ->> 'estado') = 'pedido' and (select dominio from public.barberias where codigo = 'spa-a') is null
  and public.tienda_por_dominio('www.spacalma.cl') is null, 'función vieja → pedido (sin guardar directo; marca vieja de B no vale)';
-- 2) El admin activa el de A: el dominio queda SOLO en A (a B se le quita el viejo) y la marca es la de A.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.cfx_dominio_admin((select id from public.cfx_dominios where host = 'www.spacalma.cl'), 'activo') is not null;
insert into r select 2, (select dominio from public.barberias where codigo = 'spa-b') is null and (public.tienda_por_dominio('spacalma.cl') ->> 'codigo') = 'spa-a',
  'activar: queda solo en A, la marca es la de A';
-- 3) B tampoco puede pedirlo ahora (lo tiene A).
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
do $$ begin perform public.guardar_dominio('www.spacalma.cl'); insert into r values (3, false, 'B tomó el de A'); exception when others then insert into r values (3, sqlerrm like '%otro negocio%', 'B no puede pedir el de A'); end $$;
select n, case when ok then '✓' else '✗' end, t from r order by n;
