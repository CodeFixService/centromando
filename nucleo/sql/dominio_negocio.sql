-- ---------- G206 🌐 Dominio propio de cada negocio (núcleo 4.07, se puede volver a correr) ----------
-- Para TODOS (Gratis y Premium): es una función, no un módulo.
-- 1) El dueño escribe su dominio en su app (🌐 Mi dominio) → cfx_dominio_pedir → queda "pedido" y avisa al Centro de Mando.
-- 2) El administrador, en CM → Control → 🌐 Dominio, toca ✅ Activar: la función "servidor" crea el Custom Hostname en Cloudflare
--    y la ruta al Worker de ESA app → cfx_dominio_admin(id, 'activando') → el dueño recibe el registro DNS (CNAME → tiendas.<dominio de CodeFix>).
-- 3) Cuando Cloudflare lo ve listo (🔄 Revisar) → 'activo'. Desde ahí el dominio abre SOLO la página de ese negocio (cfx_dominio_por_host).
-- Cada dominio pertenece a UN negocio de UNA app (host único y negocio único en la base de la app): nada se mezcla entre cuentas.
-- Gancho de cada app (en su propio SQL, fuera de este bloque):
--   cfx_dominio_negocio_app() jsonb → { negocio, ruta, nombre } del negocio del que auth.uid() es DUEÑO (null si no lo es).
--   cfx_dominio_app_aplicar(p_negocio text, p_host text) void → opcional: copia el host activo (o null) a la columna propia de la app.
create table if not exists public.cfx_dominios (
  id bigint generated always as identity primary key,
  negocio text not null unique,          -- id del negocio en esta app (tienda, barbería, taller, billetera o perfil)
  dueno uuid not null,                   -- cuenta que lo pidió (dueño)
  host text not null unique,             -- www.minegocio.cl / reservas.minegocio.cl (sin https ni /)
  ruta text not null default '',         -- página pública del negocio, relativa a la raíz de la app (ej. t/?s=mitienda)
  nombre text not null default '',
  estado text not null default 'pedido', -- pedido · activando · activo · rechazado · baja
  nota text not null default '',
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
-- G209 · 1 · 🌐 modo 'ns' (de fábrica): el dueño pega los 2 servidores DNS de la zona que CodeFix crea en Cloudflare (ns).
-- modo 'cname' (avanzado, G206). Los dominios que ya existían quedan en 'cname' (así nada cambia para ellos).
alter table public.cfx_dominios add column if not exists modo text not null default 'cname';
alter table public.cfx_dominios alter column modo set default 'ns';
alter table public.cfx_dominios add column if not exists ns text[] not null default '{}';
-- G209 · 2 · 🔄 Revisión sola: id de la última pregunta al CM (pg_net) y cuándo se hizo.
alter table public.cfx_dominios add column if not exists rev_id bigint;
alter table public.cfx_dominios add column if not exists rev_at timestamptz;
alter table public.cfx_dominios drop constraint if exists cfx_dominios_modo_ck;
alter table public.cfx_dominios add constraint cfx_dominios_modo_ck check (modo in ('ns', 'cname'));
alter table public.cfx_dominios drop constraint if exists cfx_dominios_estado_ck;
alter table public.cfx_dominios add constraint cfx_dominios_estado_ck check (estado in ('pedido', 'activando', 'activo', 'rechazado', 'baja'));
alter table public.cfx_dominios enable row level security;  -- sin políticas: solo se usa por las funciones de abajo
revoke all on public.cfx_dominios from anon, authenticated;

-- Normaliza: minúsculas, sin https://, ruta, puerto ni punto final. Dominio de 2 partes (minegocio.cl) → www.minegocio.cl.
-- null si no es un dominio válido o si es de CodeFix (workers.dev, el dominio de CodeFix).
create or replace function public.cfx_dominio_norm(p text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare h text := lower(trim(coalesce(p, ''))); cfx text := lower(coalesce(public.cfx_sitio() ->> 'dominio', ''));
begin
  h := regexp_replace(h, '^[a-z]+://', '');
  h := regexp_replace(h, '[/?#].*$', '');
  h := regexp_replace(h, ':[0-9]*$', '');
  h := regexp_replace(h, '\.+$', '');
  if h = '' or length(h) > 200 or h !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$' then return null; end if;
  if array_length(string_to_array(h, '.'), 1) = 2 then h := 'www.' || h; end if;
  if h ~ '(^|\.)(workers\.dev|pages\.dev|github\.io|supabase\.co|localhost)$' or (cfx <> '' and (h = cfx or h like '%.' || cfx)) then return null; end if;
  return h;
end $$;

-- El negocio del que soy dueño en esta app (gancho de la app). null = no soy dueño (cliente, equipo o app sin gancho).
create or replace function public.cfx_dominio_negocio() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if auth.uid() is null or to_regprocedure('public.cfx_dominio_negocio_app()') is null then return null; end if;
  execute 'select public.cfx_dominio_negocio_app()' into r;
  if r is null or coalesce(r ->> 'negocio', '') = '' then return null; end if;
  return r;
end $$;

-- Destino del CNAME: tiendas.<dominio de CodeFix> (lo arma el CM en Control → 🌐 Dominio). '' = CodeFix aún sin dominio.
create or replace function public.cfx_dominio_destino() returns text
language sql stable security definer set search_path = '' as $$
  select case when coalesce(public.cfx_sitio() ->> 'dominio', '') <> '' then 'tiendas.' || (public.cfx_sitio() ->> 'dominio') else '' end $$;

create or replace function public.cfx_dominio_fila(d public.cfx_dominios) returns jsonb
language sql stable set search_path = '' as $$
  select case when d.id is null then null else jsonb_build_object('id', d.id, 'host', d.host, 'ruta', d.ruta, 'nombre', d.nombre, 'estado', d.estado, 'nota', d.nota,
    'creado', d.creado, 'actualizado', d.actualizado, 'modo', d.modo, 'ns', to_jsonb(d.ns)) end $$;

-- 🌐 Mi dominio (dueño): estado + destino del CNAME.
create or replace function public.cfx_dominio_mio() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n jsonb := public.cfx_dominio_negocio(); d public.cfx_dominios;
begin
  if n is null then return jsonb_build_object('puede', false); end if;
  select * into d from public.cfx_dominios where negocio = n ->> 'negocio';
  return jsonb_build_object('puede', true, 'nombre', n ->> 'nombre', 'ruta', n ->> 'ruta', 'destino', public.cfx_dominio_destino(), 'dominio', public.cfx_dominio_fila(d));
end $$;

-- Pedir (o cambiar) el dominio. Solo el dueño. Avisa al Centro de Mando.
create or replace function public.cfx_dominio_pedir(p_host text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n jsonb := public.cfx_dominio_negocio(); h text := public.cfx_dominio_norm(p_host); d public.cfx_dominios;
begin
  if n is null then raise exception 'Solo el dueño del negocio puede poner un dominio'; end if;
  if h is null then raise exception 'Escribe un dominio válido, ej: www.minegocio.cl'; end if;
  if exists (select 1 from public.cfx_dominios where host = h and negocio <> n ->> 'negocio') then raise exception 'Ese dominio ya lo usa otro negocio'; end if;
  select * into d from public.cfx_dominios where negocio = n ->> 'negocio' for update;
  if d.id is not null and d.host = h and d.estado in ('pedido', 'activando', 'activo') then return public.cfx_dominio_mio(); end if;  -- sin cambios: no se repite el aviso
  if d.id is not null and d.host <> h and d.estado in ('activando', 'activo', 'baja') then
    raise exception 'Primero quita % (🗑️ Quitar) y espera a que lo saquemos; después pon el nuevo', d.host;
  end if;
  insert into public.cfx_dominios (negocio, dueno, host, ruta, nombre, estado, nota)
    values (n ->> 'negocio', auth.uid(), h, coalesce(n ->> 'ruta', ''), left(coalesce(n ->> 'nombre', ''), 80), 'pedido', '')
    on conflict (negocio) do update set dueno = excluded.dueno, host = excluded.host, ruta = excluded.ruta, nombre = excluded.nombre,
      estado = 'pedido', nota = '', actualizado = now();
  perform public.cfx_al_cm('🌐 Dominio por activar', left(coalesce(n ->> 'nombre', ''), 60) || ' pidió ' || h || ' · CM → Control → 🌐 Dominio → ✅ Activar');
  return public.cfx_dominio_mio();
exception when unique_violation then raise exception 'Ese dominio ya lo usa otro negocio';
end $$;

-- Quitar (dueño): si nunca llegó a Cloudflare se borra; si estaba activándose o activo deja de abrir al tiro y queda "baja" para que el admin lo saque.
create or replace function public.cfx_dominio_quitar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n jsonb := public.cfx_dominio_negocio(); d public.cfx_dominios;
begin
  if n is null then raise exception 'Solo el dueño del negocio puede quitar el dominio'; end if;
  select * into d from public.cfx_dominios where negocio = n ->> 'negocio' for update;
  if d.id is null then return public.cfx_dominio_mio(); end if;
  if d.estado in ('pedido', 'rechazado') then
    delete from public.cfx_dominios where id = d.id;
  elsif d.estado <> 'baja' then
    update public.cfx_dominios set estado = 'baja', actualizado = now() where id = d.id;
    if to_regprocedure('public.cfx_dominio_app_aplicar(text, text)') is not null then execute 'select public.cfx_dominio_app_aplicar($1, null)' using d.negocio; end if;
    perform public.cfx_al_cm('🌐 Dominio por quitar', left(d.nombre, 60) || ' quitó ' || d.host || ' · CM → Control → 🌐 Dominio → 🗑️ Quitar');
  end if;
  return public.cfx_dominio_mio();
end $$;

-- Pública (sin cuenta): ¿de qué negocio es este host? Solo dominios ACTIVOS. La app lleva a esa página y pone la marca del negocio.
create or replace function public.cfx_dominio_por_host(p_host text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare h text := regexp_replace(regexp_replace(lower(trim(coalesce(p_host, ''))), ':[0-9]*$', ''), '\.+$', ''); r jsonb;
begin
  if h = '' or length(h) > 200 then return null; end if;
  select jsonb_build_object('host', d.host, 'ruta', d.ruta, 'nombre', d.nombre) into r from public.cfx_dominios d
    where d.estado = 'activo' and (d.host = h or d.host = 'www.' || h) order by (d.host = h) desc limit 1;
  return r;
end $$;

-- Administrador: lista (con el correo del dueño) y cambio de estado.
create or replace function public.cfx_dominios_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return jsonb_build_object('destino', public.cfx_dominio_destino(), 'lista', coalesce((select jsonb_agg(public.cfx_dominio_fila(d) || jsonb_build_object('email', u.email)
    order by (d.estado in ('pedido', 'baja')) desc, d.actualizado desc) from public.cfx_dominios d left join auth.users u on u.id = d.dueno), '[]'::jsonb));
end $$;

-- p_estado: activando (Cloudflare ya tiene el dominio: el dueño pone el DNS) · activo · rechazado (con nota) · borrar (ya se sacó de Cloudflare).
create or replace function public.cfx_dominio_admin(p_id bigint, p_estado text, p_nota text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.cfx_dominios; v_nota text := left(trim(coalesce(p_nota, '')), 300); dest text := public.cfx_dominio_destino();
begin
  perform <CHK>;
  select * into d from public.cfx_dominios where id = p_id for update;
  if d.id is null then raise exception 'Ese dominio ya no está'; end if;
  if p_estado not in ('activando', 'activo', 'rechazado', 'borrar') then raise exception 'Estado no válido'; end if;
  if p_estado in ('activando', 'activo') and d.estado = 'baja' then raise exception 'El dueño lo quitó: sácalo con 🗑️ Quitar'; end if;
  if p_estado = 'rechazado' and v_nota = '' then raise exception 'Escribe por qué (el dueño lo ve)'; end if;
  if p_estado = 'borrar' then
    delete from public.cfx_dominios where id = d.id;
  else
    update public.cfx_dominios set estado = p_estado, nota = case when p_estado = 'rechazado' then v_nota else '' end, actualizado = now() where id = d.id;
  end if;
  if to_regprocedure('public.cfx_dominio_app_aplicar(text, text)') is not null then
    execute 'select public.cfx_dominio_app_aplicar($1, $2)' using d.negocio, case when p_estado = 'activo' then d.host end;
  end if;
  if p_estado <> d.estado then
    begin
      perform public.cfx_avisar(d.dueno,
        case p_estado when 'activando' then '🌐 Tu dominio: falta 1 paso' when 'activo' then '✅ Tu dominio ya funciona' when 'rechazado' then '🌐 Tu dominio no se pudo activar' else '🌐 Dominio quitado' end,
        case p_estado when 'activando' then case when d.modo = 'ns' then 'Donde compraste tu dominio cambia los servidores DNS por: ' || array_to_string(d.ns, ' y ') || '. Los pasos están en 🌐 Mi dominio.'
            else 'En tu proveedor del dominio crea un CNAME: ' || d.host || ' → ' || dest || '. Lo verás en 🌐 Mi dominio.' end
          when 'activo' then 'https://' || d.host || '/ ya abre tu negocio.' when 'rechazado' then v_nota else d.host || ' ya no apunta a tu negocio.' end);
    exception when others then null;  -- el aviso nunca hace fallar el cambio
    end;
  end if;
  return public.cfx_dominios_admin();
end $$;

-- G209 · 1 · Dueño: elige cómo conecta su dominio mientras está "pedido" ('ns' = servidores DNS, de fábrica · 'cname' = avanzado).
create or replace function public.cfx_dominio_modo(p_modo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n jsonb := public.cfx_dominio_negocio(); d public.cfx_dominios;
begin
  if n is null then raise exception 'Solo el dueño del negocio puede cambiar esto'; end if;
  if p_modo not in ('ns', 'cname') then raise exception 'Opción no válida'; end if;
  select * into d from public.cfx_dominios where negocio = n ->> 'negocio' for update;
  if d.id is null then raise exception 'Primero pide tu dominio'; end if;
  if d.modo <> p_modo then
    if d.estado <> 'pedido' then raise exception 'Ya se está activando: para cambiar la forma, quítalo (🗑️ Quitar) y pídelo de nuevo'; end if;
    update public.cfx_dominios set modo = p_modo, actualizado = now() where id = d.id;
  end if;
  return public.cfx_dominio_mio();
end $$;

-- G209 · 1 · Administrador: guarda los 2 servidores DNS que Cloudflare dio a la zona (los devuelve la función "servidor" al ✅ Activar).
create or replace function public.cfx_dominio_ns(p_id bigint, p_ns text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v text[];
begin
  perform <CHK>;
  select coalesce(array_agg(lower(x) order by o), '{}') into v from unnest(coalesce(p_ns, '{}')) with ordinality as t(x, o)
    where o <= 4 and lower(x) ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$';
  update public.cfx_dominios set ns = v, actualizado = now() where id = p_id;
  if not found then raise exception 'Ese dominio ya no está'; end if;
  return public.cfx_dominios_admin();
end $$;

-- G209 · 2 · 🔄 Revisión sola (cron cada 10 min, sin el admin): los dominios "activando" (Josué ya tocó ✅ Activar) se preguntan al
-- Centro de Mando (función "servidor", accion 'dominio_estado', con la clave del puente cfx_config 'cm'); el CM pregunta a Cloudflare.
-- pg_net responde después: en la vuelta siguiente se lee la respuesta (net._http_response) y si dice 'activo' → ✅ activo + aviso al dueño.
-- Sin puente al CM o sin pg_net no hace nada (queda el 🔄 Revisar a mano del CM). Devuelve cuántos quedaron activos.
create or replace function public.cfx_dominio_revisar() returns int
language plpgsql security definer set search_path = '' as $$
declare v jsonb := (select valor from public.cfx_config where clave = 'cm'); d public.cfx_dominios; j jsonb; e text; n int := 0; rid bigint; hs jsonb;
begin
  -- 1) Respuestas que ya llegaron
  for d in select * from public.cfx_dominios where rev_id is not null for update skip locked loop
    j := null;
    begin
      execute 'select case when status_code = 200 then content::jsonb end from net._http_response where id = $1' into j using d.rev_id;
    exception when others then j := null;
    end;
    if j is null and d.rev_at > now() - interval '1 hour' then continue; end if;  -- aún no llega (o sin pg_net): se espera
    update public.cfx_dominios set rev_id = null where id = d.id;
    e := j -> 'hosts' -> d.host ->> 'estado';
    if e = 'activo' and d.estado = 'activando' then
      update public.cfx_dominios set estado = 'activo', nota = '', actualizado = now() where id = d.id;
      if to_regprocedure('public.cfx_dominio_app_aplicar(text, text)') is not null then execute 'select public.cfx_dominio_app_aplicar($1, $2)' using d.negocio, d.host; end if;
      begin perform public.cfx_avisar(d.dueno, '✅ Tu dominio ya funciona', 'https://' || d.host || '/ ya abre tu negocio.'); exception when others then null; end;
      n := n + 1;
    end if;
  end loop;
  -- 2) Preguntar por los que siguen "activando" (máx. 1 vez cada 9 min por dominio, en UNA llamada)
  if coalesce(v ->> 'secreto', '') = '' or coalesce(v ->> 'url', '') = '' then return n; end if;
  select coalesce(jsonb_agg(jsonb_build_object('host', host, 'modo', modo)), '[]'::jsonb) into hs from (select host, modo from public.cfx_dominios
    where estado = 'activando' and rev_id is null and (rev_at is null or rev_at < now() - interval '9 minutes') order by rev_at nulls first limit 25) x;
  if jsonb_array_length(hs) = 0 then return n; end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000)' into rid
      using (v ->> 'url') || '/functions/v1/servidor',
        jsonb_build_object('accion', 'dominio_estado', 'app', v ->> 'app', 'secreto', v ->> 'secreto', 'hosts', hs),
        jsonb_build_object('apikey', v ->> 'key', 'Authorization', 'Bearer ' || (v ->> 'key'), 'Content-Type', 'application/json');
  exception when others then return n;  -- sin pg_net: queda el 🔄 Revisar del CM
  end;
  update public.cfx_dominios set rev_id = rid, rev_at = now() where host in (select x ->> 'host' from jsonb_array_elements(hs) x);
  return n;
end $$;
revoke all on function public.cfx_dominio_revisar() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-dominios';
  perform cron.schedule('cfx-dominios', '*/10 * * * *', 'select public.cfx_dominio_revisar()');
exception when others then
  raise notice 'Revisión sola de dominios no programada (%).', sqlerrm;
end $$;

revoke all on function public.cfx_dominio_norm(text), public.cfx_dominio_negocio(), public.cfx_dominio_destino(), public.cfx_dominio_fila(public.cfx_dominios),
  public.cfx_dominio_mio(), public.cfx_dominio_pedir(text), public.cfx_dominio_quitar(), public.cfx_dominio_por_host(text),
  public.cfx_dominios_admin(), public.cfx_dominio_admin(bigint, text, text), public.cfx_dominio_modo(text), public.cfx_dominio_ns(bigint, text[]) from public, anon;
grant execute on function public.cfx_dominio_mio(), public.cfx_dominio_pedir(text), public.cfx_dominio_quitar(),
  public.cfx_dominios_admin(), public.cfx_dominio_admin(bigint, text, text), public.cfx_dominio_modo(text), public.cfx_dominio_ns(bigint, text[]) to authenticated;
grant execute on function public.cfx_dominio_por_host(text) to anon, authenticated;
