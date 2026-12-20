-- G209 b · 🔄 Revisión sola de dominios (núcleo cfx_dominio_revisar + cron): psql -d p_estacionamiento -f g209p2.sql
-- (falla con el SQL viejo: no existe cfx_dominio_revisar ni el cron 'cfx-dominios'). pg_net simulado (net.http_post / net._http_response).
\set ON_ERROR_STOP 1
set client_min_messages = warning;
create schema if not exists net;
create table if not exists net._http_response (id bigint primary key, status_code int, content text);
create table if not exists net.pedidos0 (id bigserial primary key, url text, body jsonb, headers jsonb);
create or replace view net.pedidos as select * from net.pedidos0 where url like '%/servidor';
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint
language sql as $$ insert into net.pedidos0 (url, body, headers) values (url, body, headers) returning id $$;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'duenob@x.cl'), ('00000000-0000-0000-0000-0000000000bd', 'adminb@x.cl') on conflict do nothing;
insert into public.perfiles (id, email, nombre) values ('00000000-0000-0000-0000-0000000000b1', 'duenob@x.cl', 'Dueño B'), ('00000000-0000-0000-0000-0000000000bd', 'adminb@x.cl', 'Admin') on conflict (id) do nothing;
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-0000000000bd';
insert into public.estacionamientos (dueno, titulo, direccion, lat, lng) values ('00000000-0000-0000-0000-0000000000b1', 'B', 'x', -33.4, -70.6);
insert into public.cfx_config (clave, valor) values ('cm', '{"url": "https://cm.test", "key": "k", "app": "estaciona", "secreto": "s3"}')
  on conflict (clave) do update set valor = excluded.valor;
create temp table r (n int, ok boolean, t text);
grant all on r to public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
select public.cfx_dominio_pedir('www.tallerb.cl');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000bd', false);
select public.cfx_dominio_admin((select id from public.cfx_dominios where host = 'www.tallerb.cl'), 'activando');
-- 1) Cron programado · pregunta UNA vez al CM (con la clave del puente) por los "activando"; no repite antes de 9 min.
select public.cfx_dominio_revisar(); select public.cfx_dominio_revisar();
insert into r select 1, exists (select 1 from cron.job where jobname = 'cfx-dominios' and schedule = '*/10 * * * *')
  and (select count(*) from net.pedidos) = 1 and (select url from net.pedidos) = 'https://cm.test/functions/v1/servidor'
  and (select body ->> 'accion' = 'dominio_estado' and body ->> 'secreto' = 's3' and body -> 'hosts' -> 0 ->> 'host' = 'www.tallerb.cl' and body -> 'hosts' -> 0 ->> 'modo' = 'ns' from net.pedidos),
  'cron cada 10 min · 1 pregunta al CM con la clave del puente (sin repetir)';
-- 2) Respuesta "pendiente" → sigue activando; respuesta "activo" → ✅ activo + aviso al dueño.
insert into net._http_response values ((select max(id) from net.pedidos), 200, '{"ok":true,"hosts":{"www.tallerb.cl":{"estado":"pendiente"}}}');
select public.cfx_dominio_revisar();
update public.cfx_dominios set rev_at = now() - interval '10 minutes';
select public.cfx_dominio_revisar();
insert into net._http_response values ((select max(id) from net.pedidos), 200, '{"ok":true,"hosts":{"www.tallerb.cl":{"estado":"activo"}}}');
create temp table v2 as select public.cfx_dominio_revisar() as n;
insert into r select 2, (select count(*) from net.pedidos) = 2 and (select n from v2) = 1
  and (select estado from public.cfx_dominios where host = 'www.tallerb.cl') = 'activo'
  and exists (select 1 from public.notificaciones where cuerpo like '%https://www.tallerb.cl/%'), 'pendiente sigue · activo → ✅ activo + aviso al dueño';
-- 3) Sin puente al CM no pregunta nada (y no falla) · "pedido" (sin ✅ Activar de Josué) nunca se pregunta.
delete from net.pedidos0; update public.cfx_dominios set estado = 'pedido', rev_id = null, rev_at = null;
select public.cfx_dominio_revisar();
update public.cfx_dominios set estado = 'activando'; update public.cfx_config set valor = '{}' where clave = 'cm';
insert into r select 3, public.cfx_dominio_revisar() = 0 and (select count(*) from net.pedidos) = 0, 'pedido no se pregunta · sin puente no hace nada';
select n, case when ok then '✓' else '✗' end, t from r order by n;
select count(*) filter (where not ok) as fallas from r;
