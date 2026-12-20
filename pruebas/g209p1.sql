-- G209 a · 🌐 Dominio por servidores DNS (núcleo dominio_negocio.sql): psql -d p_estacionamiento -f g209p1.sql  (falla con el SQL viejo: sin modo/ns)
\set ON_ERROR_STOP 1
set client_min_messages = warning;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'duenoa@x.cl'), ('00000000-0000-0000-0000-0000000000ad', 'admin@x.cl') on conflict do nothing;
insert into public.perfiles (id, email, nombre) values ('00000000-0000-0000-0000-0000000000a1', 'duenoa@x.cl', 'Dueño A'), ('00000000-0000-0000-0000-0000000000ad', 'admin@x.cl', 'Admin') on conflict (id) do nothing;
update public.perfiles set es_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
insert into public.estacionamientos (dueno, titulo, direccion, lat, lng) values ('00000000-0000-0000-0000-0000000000a1', 'A', 'x', -33.4, -70.6);
create temp table r (n int, ok boolean, t text);
grant all on r to public;
-- 1) Pedir → modo 'ns' de fábrica; mientras está pedido puede pasar a CNAME (avanzado) y volver.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select public.cfx_dominio_pedir('spacalma.cl');
insert into r select 1, (select modo from public.cfx_dominios) = 'ns' and (public.cfx_dominio_modo('cname') -> 'dominio' ->> 'modo') = 'cname'
  and (public.cfx_dominio_modo('ns') -> 'dominio' ->> 'modo') = 'ns', 'pedido: modo ns de fábrica y se puede cambiar';
-- 2) Solo el admin guarda los 2 servidores DNS; el dueño los ve y el aviso de "activando" los trae.
do $$ begin perform public.cfx_dominio_ns(1, array['x.ns.cloudflare.com']); insert into r values (2, false, 'el dueño guardó ns'); exception when others then null; end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
select public.cfx_dominio_ns((select id from public.cfx_dominios), array['Ana.NS.cloudflare.com', 'bob.ns.cloudflare.com', 'mal dato']);
select public.cfx_dominio_admin((select id from public.cfx_dominios), 'activando');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
insert into r select 2, (public.cfx_dominio_mio() -> 'dominio' -> 'ns') = '["ana.ns.cloudflare.com", "bob.ns.cloudflare.com"]'::jsonb
  and exists (select 1 from public.notificaciones where cuerpo like '%ana.ns.cloudflare.com y bob.ns.cloudflare.com%'), 'admin guarda ns · el dueño los ve y le llega el aviso'
  where not exists (select 1 from r where n = 2);
-- 3) Activándose ya no cambia de forma (hay que quitar y pedir de nuevo); correr el SQL otra vez no cambia el modo.
do $$ begin perform public.cfx_dominio_modo('cname'); insert into r values (3, false, 'cambió de modo activándose'); exception when others then insert into r values (3, sqlerrm like '%Quitar%', 'activándose: no cambia de modo'); end $$;
select n, case when ok then '✓' else '✗' end, t from r order by n;
select count(*) filter (where not ok) as fallas from r;
