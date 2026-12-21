
-- ---------- Salud (G8): errores de la app en los teléfonos, ping anti-pausa y último respaldo ----------
-- Errores: carga.js manda cada error de JavaScript (agrupado por mensaje + lugar). Se guardan hasta 300 distintos y 30 días.
create table if not exists public.cfx_errores (
  id bigint generated always as identity primary key, firma text not null unique, mensaje text not null, donde text not null default '',
  pagina text not null default '', navegador text not null default '', version text not null default '', veces int not null default 1,
  con_cuenta boolean not null default false, creado timestamptz not null default now(), ultimo timestamptz not null default now());
-- Salud: 'ping' (lo toca GitHub Actions para que Supabase no pause la base) y 'respaldo' (lo anota el respaldo diario).
create table if not exists public.cfx_salud (clave text primary key, valor jsonb not null default '{}', cuando timestamptz not null default now());
-- B13 Carga real: cuánto demora en abrir cada página en los teléfonos (carga.js, 1 vez por página y sesión). Por día y página; 30 días.
create table if not exists public.cfx_cargas (dia date not null default current_date, pagina text not null, veces int not null default 0, ms bigint not null default 0,
  lcp bigint not null default 0, con_lcp int not null default 0, lentas int not null default 0, cache int not null default 0, primary key (dia, pagina));
alter table public.cfx_cargas enable row level security;
revoke all on public.cfx_cargas from anon, authenticated;
alter table public.cfx_errores enable row level security;
alter table public.cfx_salud enable row level security;
revoke all on public.cfx_errores, public.cfx_salud from anon, authenticated;

-- Sin cuenta también (el error puede pasar antes de entrar). Sin captcha: no crea cuentas ni avisa a nadie,
-- se agrupa por firma, tiene tope de filas y de veces, y se borra solo a los 30 días.
create or replace function public.cfx_error_anotar(p_mensaje text, p_donde text default '', p_pagina text default '', p_navegador text default '', p_version text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare m text := left(coalesce(p_mensaje, ''), 300); d text := left(coalesce(p_donde, ''), 600); f text; nuevo boolean := (public.cfx_error_conf() ->> 'activo')::boolean;
begin
  if m = '' then return; end if;
  if nuevo then m := left(public.cfx_error_limpio(m), 300); d := left(public.cfx_error_limpio(d), 600); p_pagina := public.cfx_error_limpio(left(p_pagina, 300)); end if;  -- G214 (apagado: igual que siempre)
  f := md5(m || '|' || split_part(d, E'\n', 1));
  update public.cfx_errores set veces = least(veces + 1, 1000000), ultimo = now(), pagina = left(coalesce(p_pagina, ''), 200),
    navegador = left(coalesce(p_navegador, ''), 120), version = left(coalesce(p_version, ''), 20), con_cuenta = con_cuenta or auth.uid() is not null
    where firma = f and ultimo < now() - interval '2 seconds';
  if found or exists (select 1 from public.cfx_errores where firma = f) then return; end if;
  delete from public.cfx_errores where ultimo < now() - interval '30 days';
  if (select count(*) from public.cfx_errores) >= 300 then return; end if;
  insert into public.cfx_errores (firma, mensaje, donde, pagina, navegador, version, con_cuenta)
    values (f, m, d, left(coalesce(p_pagina, ''), 200), left(coalesce(p_navegador, ''), 120), left(coalesce(p_version, ''), 20), auth.uid() is not null)
    on conflict (firma) do nothing;
  if nuevo then perform public.cfx_error_reclasificar(f); end if;
end $$;
grant execute on function public.cfx_error_anotar(text, text, text, text, text) to anon, authenticated;

-- G214 🛟 Capturador universal (errores.js). Llega APAGADO en cada app; la base manda: apagado, no guarda nada aunque un teléfono lo envíe.
alter table public.cfx_errores add column if not exists tipo text not null default 'js';
create or replace function public.cfx_error_conf() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('activo', coalesce((select (valor ->> 'activo')::boolean from public.cfx_config where clave = 'errores'), false))
$$;
revoke all on function public.cfx_error_conf() from public;
grant execute on function public.cfx_error_conf() to anon, authenticated;

-- G214 parte 2 · CLASIFICAR (aquí, no en el teléfono: se mejora con ⬆️ Actualizar base, sin publicar la app).
--   categoria: codigo · datos · base_vieja (falta actualizar la base) · permiso · sesion · lentitud · servidor · conexion · archivo · limite · pantalla
--   gravedad: grave · media · leve   ·   dinero: tocaba un pago, venta o stock   ·   estado: nuevo · resuelto · reaparecio
--   personas (teléfonos distintos) y negocios: SOLO la cuenta. Cada uno enciende 1 de 256 casillas (huella_*) que no permite saber quién fue.
--   tipo 'tarea' (parte 4) = lo que corre solo en la base: cron, llamadas pg_net y fallas atajadas dentro de una función (cfx_error_sql).
--   recuperados: cuántas veces la app se arregló sola (el teléfono manda 'r'; parte 3).
alter table public.cfx_errores add column if not exists categoria text not null default '', add column if not exists gravedad text not null default '',
  add column if not exists dinero boolean not null default false, add column if not exists personas int not null default 0, add column if not exists negocios int not null default 0,
  add column if not exists recuperados int not null default 0, add column if not exists estado text not null default 'nuevo',
  add column if not exists resuelto timestamptz, add column if not exists resuelto_version text not null default '',
  add column if not exists huella_p bit(256) not null default repeat('0', 256)::bit(256), add column if not exists huella_n bit(256) not null default repeat('0', 256)::bit(256);

-- Lo privado se tapa también aquí (mismas reglas que CFX_ERRORES.limpio) y además el dato que Postgres repite en "invalid input syntax … : "lo escrito"".
create or replace function public.cfx_error_limpio(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare s text := coalesce(p, '');
begin
  s := regexp_replace(s, 'eyJ[\w-]+\.[\w-]+(\.[\w-]+)?', '‹clave›', 'g');
  s := regexp_replace(s, '[\w.+%-]+@[\w-]+(\.[\w-]+)+', '‹correo›', 'g');
  s := regexp_replace(s, '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '‹id›', 'gi');
  s := regexp_replace(s, '\y\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\y', '‹rut›', 'g');
  s := regexp_replace(s, '\+?\y\d[\d ]{7,}\d\y', '‹número›', 'g');
  s := regexp_replace(s, '\y(?:[A-Z]{4}[ ·-]?\d{2}|[A-Z]{2}[ ·-]?\d{4})\y', '‹patente›', 'g');
  s := regexp_replace(s, '\y(?=[\w-]*\d)(?=[\w-]*[a-zA-Z])[\w-]{24,}\y', '‹código›', 'g');
  return regexp_replace(s, '((?:invalid input|out of range|malformed)[^"]*)"[^"]*"', '\1"‹dato›"', 'gi');
end $$;

-- ¿Tocaba dinero? Escribir en un pago, venta, caja o stock (leer no: no se pierde nada), o un error de la página estando en una pantalla de cobro.
-- Gancho opcional de la app: cfx_error_dinero_app(que, pagina) → true/false, o null = decide esta regla.
create or replace function public.cfx_error_dinero(p_tipo text, p_donde text, p_pagina text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare l text := lower(split_part(coalesce(p_donde, ''), E'\n', 1)); fn text := substring(l from 'rpc/([a-z0-9_]+)'); r boolean;
        plata text := '(pago|pagar|cobr|venta|vender|vend|caja|cierre|abon|fiad|cuota|boleta|factura|giftcard|cupon|comprobante|stock|inventario|pedido|mp_|flow_|suscri|saldo|membresia|canjear|devuelto|devoluc|gasto|movimiento|arriendo)';
begin
  if p_tipo in ('base', 'red') and l like 'get %' then return false; end if;
  if fn is not null and ((select bool_and(p.provolatile <> 'v') from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = fn)
    or fn ~ '^(mis|ver)_|_(mios?|mias?|ver|listas?|info|hoy|publicos?|publicas?|resumen|historial)$') then return false; end if;
  if to_regprocedure('public.cfx_error_dinero_app(text,text)') is not null then
    begin execute 'select public.cfx_error_dinero_app($1, $2)' into r using l, lower(coalesce(p_pagina, '')); exception when others then r := null; end;
    if r is not null then return r; end if;
  end if;
  if fn = 'cfx_op' then return true; end if;  -- la bandeja sin internet: ahí viajan ventas y cobros
  if p_tipo in ('base', 'red', 'funcion', 'tarea') then return l ~ plata or (p_tipo = 'tarea' and l ~ 'recurrente|premium'); end if;
  if p_tipo in ('js', 'promesa', 'blanco', 'pegada') then return lower(coalesce(p_pagina, '')) ~ plata or l ~ (plata || '[a-z_]*\.js'); end if;
  return false;
end $$;
revoke all on function public.cfx_error_dinero(text, text, text) from public, anon, authenticated;

create or replace function public.cfx_error_categoria(p_tipo text, p_mensaje text) returns text
language plpgsql immutable set search_path = '' as $$
declare m text := coalesce(p_mensaje, ''); st int := substring(m from '^(\d{3}) · ')::int; cod text := coalesce(substring(m from '^\d{3} · ([A-Za-z0-9_]+) · '), '');
begin
  return case
    when p_tipo = 'blanco' then 'pantalla'
    when p_tipo = 'pegada' then 'lentitud'
    when p_tipo = 'red' then 'conexion'
    when p_tipo = 'tarea' and cod = '' then case  -- pg_cron y pg_net no entregan el código del error: solo el texto (parte 4)
      when st in (401, 403) or m ~* 'permission denied|row-level security' then 'permiso'
      when st in (408, 504, 524) or m ~* 'timeout|timed out|deadlock|\ylock\y' then 'lentitud'
      when st in (413, 429) then 'limite'
      when st >= 400 or m ~* 'connect|startup|resolve host|server (restarted|closed)' then 'servidor'
      when m ~* 'does not exist' then 'base_vieja'
      when m ~* 'violates|invalid input|out of range|division by zero|null value' then 'datos' else 'codigo' end
    when p_tipo = 'recurso' or m ~* 'unexpected token ''?<|dynamically imported module|importing a module script' then 'archivo'
    when p_tipo = 'sesion' or st = 401 or cod in ('PGRST301', 'PGRST302', 'PGRST303') or m ~* 'jwt expired|invalid jwt|refresh token' then 'sesion'
    when cod in ('PGRST200', 'PGRST202', 'PGRST204', 'PGRST205', '42883', '42P01', '42703') then 'base_vieja'
    when cod = '42501' or st = 403 or m ~* 'row-level security|permission denied' then 'permiso'
    when cod in ('57014', '55P03', '40P01', '40001') or st in (408, 504, 524) then 'lentitud'
    when st in (413, 429) or cod ~ '^(53|54)' or m ~* 'quota|too large' then 'limite'
    when cod ~ '^2[23]' then 'datos'
    when p_tipo in ('funcion', 'archivo') or st between 502 and 530 or cod ~ '^(08|57P|58|PGRST00)' or (st >= 500 and cod !~ '^[0-9A-Z]{5}$') then 'servidor'
    else 'codigo' end;
end $$;

create or replace function public.cfx_error_gravedad(p_tipo text, p_categoria text, p_dinero boolean, p_personas int default 0, p_negocios int default 0, p_recuperado boolean default false) returns text
language sql immutable set search_path = '' as $$
  -- 0 leve · 1 media · 2 grave. Sube si afecta a varios (5 personas o 3 negocios; con 20 personas, dos escalones). Baja uno si la app se recuperó sola.
  select (array['leve', 'media', 'grave'])[1 + least(2, greatest(case when p_dinero then 1 else 0 end,
    case when p_tipo = 'blanco' then 2
         when p_categoria in ('conexion', 'sesion', 'limite') or p_tipo = 'pegada' then case when p_dinero and p_categoria = 'conexion' then 1 else 0 end
         when p_dinero then 2 else 1 end
    + (p_personas >= 5 or p_negocios >= 3)::int + (p_personas >= 20)::int - p_recuperado::int))]
$$;

-- Cuántas casillas distintas → cuántos son (corrige los que cayeron en la misma).
create or replace function public.cfx_error_cuantos(p bit(256)) returns int
language sql immutable set search_path = '' as $$
  select case when k >= 256 then 1500 else round(-256 * ln(1 - k / 256.0))::int end from (select length(replace(p::text, '0', '')) k) x
$$;
create or replace function public.cfx_error_casilla(p_quien text, p_firma text) returns bit(256)
language sql immutable set search_path = '' as $$
  select case when coalesce(p_quien, '') = '' then repeat('0', 256)::bit(256)
    else set_bit(repeat('0', 256)::bit(256), (('x' || left(md5(p_firma || p_quien), 8))::bit(32)::bigint % 256)::int, 1) end
$$;

-- Vuelve a clasificar una fila (o todas): la usan el envío, el interruptor y ⬆️ Actualizar base (así una regla mejorada vale también para lo ya anotado).
create or replace function public.cfx_error_reclasificar(p_firma text default null) returns void
language sql security definer set search_path = '' as $$
  update public.cfx_errores e set categoria = z.cat, dinero = z.din, personas = z.per, negocios = z.neg,
    gravedad = public.cfx_error_gravedad(e.tipo, z.cat, z.din, z.per, z.neg, e.recuperados >= e.veces)
  from (select x.id, public.cfx_error_categoria(x.tipo, x.mensaje) cat, public.cfx_error_dinero(x.tipo, x.donde, x.pagina) din,
      public.cfx_error_cuantos(x.huella_p) per, public.cfx_error_cuantos(x.huella_n) neg
    from public.cfx_errores x where p_firma is null or x.firma = p_firma) z
  where e.id = z.id
$$;
revoke all on function public.cfx_error_limpio(text), public.cfx_error_categoria(text, text), public.cfx_error_gravedad(text, text, boolean, int, int, boolean),
  public.cfx_error_cuantos(bit), public.cfx_error_casilla(text, text), public.cfx_error_reclasificar(text) from public, anon, authenticated;

-- ¿La versión a es anterior a la b? (2.99 < 2.105). Si alguna no se entiende → false.
create or replace function public.cfx_error_version_antes(a text, b text) returns boolean
language sql immutable set search_path = '' as $$
  select case when a ~ '^\d{1,6}(\.\d{1,6}){0,3}$' and b ~ '^\d{1,6}(\.\d{1,6}){0,3}$' then string_to_array(a, '.')::int[] < string_to_array(b, '.')::int[] else false end
$$;
revoke all on function public.cfx_error_version_antes(text, text) from public, anon, authenticated;

create or replace function public.cfx_error_interruptor(p_activo boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  insert into public.cfx_config as c (clave, valor) values ('errores', jsonb_build_object('activo', coalesce(p_activo, false)))
    on conflict (clave) do update set valor = c.valor || excluded.valor;
  if p_activo then perform public.cfx_error_reclasificar(); end if;  -- lo que ya estaba anotado también queda clasificado
  perform public.cfx_anotar('capturador de errores', case when p_activo then 'prendido' else 'apagado' end);
  return coalesce(p_activo, false);
end $$;
revoke all on function public.cfx_error_interruptor(boolean) from public, anon;
grant execute on function public.cfx_error_interruptor(boolean) to authenticated;

-- Lote de errores del teléfono: [{t tipo, m mensaje, d dónde, p página, b navegador, v versión, n veces, u última vez en ms, r recuperados, y teléfono}]. Máx. 20 por envío.
-- Misma firma que cfx_error_anotar: el mismo error visto por el monitoreo viejo y por este es UNA fila. Devuelve cuántos recibió.
-- Un mismo golpe se anota 1 vez: si la base falló y ese error reventó también en la página (promesa/js con el mismo mensaje), queda la de la base con el lugar del código.
-- Lleno (300): sale lo menos importante (resuelto o leve, de menos personas y más antiguo); un aluvión de leves nunca saca ni deja fuera a uno grave.
create or replace function public.cfx_error_lote(p_lote jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare e jsonb; m text; d text; pg text; tp text; f text; k int; rc int; u timestamptz; n int := 0; neg uuid; g int; i bigint; v text;
begin
  if not (public.cfx_error_conf() ->> 'activo')::boolean or jsonb_typeof(p_lote) is distinct from 'array' then return 0; end if;
  delete from public.cfx_errores where ultimo < now() - interval '30 days';
  if auth.uid() is not null then begin neg := public.cfx_negocio_cuenta(auth.uid()); exception when others then neg := null; end; end if;
  for e in select x from jsonb_array_elements(p_lote) with ordinality t(x, o) where o <= 20 and jsonb_typeof(x) = 'object'
           order by coalesce(x ->> 't', 'js') in ('js', 'promesa'), o loop  -- primero lo del servidor: así la promesa encuentra a su pareja
    m := left(public.cfx_error_limpio(left(e ->> 'm', 600)), 300); d := left(public.cfx_error_limpio(left(e ->> 'd', 1200)), 600);
    pg := left(public.cfx_error_limpio(left(e ->> 'p', 400)), 200); tp := e ->> 't'; v := left(coalesce(e ->> 'v', ''), 20);
    continue when m = '';
    if tp is null or tp not in ('js', 'promesa', 'recurso', 'base', 'funcion', 'archivo', 'sesion', 'red', 'blanco', 'pegada', 'tarea') then tp := 'js'; end if;
    k := case when e ->> 'n' ~ '^[0-9]{1,6}$' then least(greatest((e ->> 'n')::int, 1), 1000) else 1 end;
    rc := case when e ->> 'r' ~ '^[0-9]{1,6}$' then least((e ->> 'r')::int, k) else 0 end;
    u := case when e ->> 'u' ~ '^[0-9]{12,13}$' then least(greatest(to_timestamp((e ->> 'u')::bigint / 1000.0), now() - interval '29 days'), now()) else now() end;
    n := n + 1;
    if tp in ('js', 'promesa') and length(m) > 3 then
      select c.id into i from public.cfx_errores c where c.tipo in ('base', 'funcion', 'archivo', 'sesion') and c.ultimo between u - interval '10 seconds' and u + interval '10 seconds'
        and (right(c.mensaje, length(m) + 3) = ' · ' || m or (c.tipo = 'funcion' and m ~* 'edge function returned a non-2xx')) order by c.ultimo desc limit 1;
      if found then
        update public.cfx_errores set donde = left(donde || E'\n' || d, 600) where id = i and position(E'\n' in donde) = 0;
        continue;
      end if;
    end if;
    -- Lo que la función Edge ya anotó sola (navegador 'servidor', con el paso exacto) y también vio el teléfono o pg_net: es el mismo golpe. Solo se suma a quién le pasó.
    if (tp = 'funcion' and coalesce(e ->> 'b', '') <> 'servidor') or tp = 'tarea' then
      select c.id, c.firma into i, f from public.cfx_errores c where c.tipo = 'funcion' and c.navegador = 'servidor' and c.ultimo between u - interval '15 seconds' and u + interval '15 seconds'
        and left(c.mensaje, 3) = left(m, 3) and length(m) > 6 and right(c.mensaje, length(m) - 3) = substr(m, 4) order by c.ultimo desc limit 1;
      if found then
        update public.cfx_errores c set pagina = case when pg <> '' then pg else c.pagina end, version = case when v <> '' then v else c.version end, con_cuenta = c.con_cuenta or auth.uid() is not null,
          huella_p = c.huella_p | public.cfx_error_casilla(coalesce(substring(e ->> 'y' from '^[a-z0-9]{12,24}$'), auth.uid()::text), f), huella_n = c.huella_n | public.cfx_error_casilla(neg::text, f) where c.id = i;
        perform public.cfx_error_reclasificar(f);
        continue;
      end if;
    end if;
    f := md5(m || '|' || split_part(d, E'\n', 1));
    if not exists (select 1 from public.cfx_errores where firma = f) and (select count(*) from public.cfx_errores) >= 300 then
      g := array_position(array['leve', 'media', 'grave'], public.cfx_error_gravedad(tp, public.cfx_error_categoria(tp, m), public.cfx_error_dinero(tp, d, pg)));
      delete from public.cfx_errores where id = (select x.id from (select c.id, c.personas, c.ultimo,
          case when c.estado = 'resuelto' then 1 else coalesce(array_position(array['leve', 'media', 'grave'], c.gravedad), 1) end peso from public.cfx_errores c) x
        where x.peso <= g order by x.peso, x.personas, x.ultimo limit 1);
      continue when not found;
    end if;
    insert into public.cfx_errores as c (firma, tipo, mensaje, donde, pagina, navegador, version, veces, recuperados, con_cuenta, ultimo, huella_p, huella_n)
      values (f, tp, m, d, pg, left(coalesce(e ->> 'b', ''), 120), v, k, rc, auth.uid() is not null, u,
        public.cfx_error_casilla(coalesce(substring(e ->> 'y' from '^[a-z0-9]{12,24}$'), auth.uid()::text), f), public.cfx_error_casilla(neg::text, f))
      on conflict (firma) do update set veces = least(c.veces + excluded.veces, 1000000), recuperados = least(c.recuperados + excluded.recuperados, 1000000),
        tipo = excluded.tipo, ultimo = greatest(c.ultimo, excluded.ultimo), navegador = excluded.navegador, version = excluded.version,
        pagina = case when c.dinero and not public.cfx_error_dinero(excluded.tipo, excluded.donde, excluded.pagina) then c.pagina else excluded.pagina end,  -- lo visto en una pantalla de cobro no se olvida
        con_cuenta = c.con_cuenta or excluded.con_cuenta, huella_p = c.huella_p | excluded.huella_p, huella_n = c.huella_n | excluded.huella_n,
        -- Reapareció = volvió a pasar DESPUÉS de resolverlo y en una versión que ya traía el arreglo (un teléfono sin actualizar no cuenta).
        estado = case when c.estado = 'resuelto' and excluded.ultimo > c.resuelto and not public.cfx_error_version_antes(excluded.version, c.resuelto_version) then 'reaparecio' else c.estado end;
    perform public.cfx_error_reclasificar(f);
  end loop;
  return n;
end $$;
revoke all on function public.cfx_error_lote(jsonb) from public;
grant execute on function public.cfx_error_lote(jsonb) to anon, authenticated;

-- G214 parte 4 · SERVIDOR. Una falla atajada dentro de la base (exception when others) que antes se perdía: el proceso sigue igual, pero queda anotada.
-- Uso: exception when others then perform public.cfx_error_sql('nombre_de_la_funcion', sqlerrm, sqlstate); …   Apagado no hace nada; nunca lanza error.
create or replace function public.cfx_error_sql(p_donde text, p_mensaje text, p_estado text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.cfx_error_conf() ->> 'activo')::boolean then return; end if;
  perform public.cfx_error_lote(jsonb_build_array(jsonb_build_object('t', 'tarea', 'b', 'base', 'd', 'base ' || p_donde, 'm', '500 · ' || coalesce(nullif(p_estado, '') || ' · ', '') || coalesce(p_mensaje, 'sin detalle'))));
exception when others then null;  -- anotar nunca rompe lo que se estaba haciendo
end $$;
revoke all on function public.cfx_error_sql(text, text, text) from public, anon, authenticated;

-- Lo que corre solo (cada 5 min, solo con el capturador prendido): tareas cron que fallaron y llamadas de la base a una función que volvieron con error.
--   Recuperada = la misma tarea resultó después (una vuelta mala de una tarea de cada minuto no es grave). Una llamada que solo se demoró o no llegó: recuperada si otra posterior llegó bien.
--   Mira hasta hace 2 minutos (así ya se sabe si la vuelta siguiente resultó) y como mucho 1 día atrás. De pg_cron se guarda el error y dónde fue, nunca los datos de la fila (DETAIL).
create or replace function public.cfx_error_tareas() returns int
language plpgsql security definer set search_path = '' as $$
declare hasta timestamptz := now() - interval '2 minutes'; desde timestamptz; l jsonb; n int := 0;
begin
  if not (public.cfx_error_conf() ->> 'activo')::boolean then return 0; end if;
  desde := greatest(coalesce((select (valor ->> 'hasta')::timestamptz from public.cfx_salud where clave = 'tareas'), hasta - interval '1 hour'), hasta - interval '1 day');
  begin
    execute $q$
      with ok as (select jobid, max(start_time) t from cron.job_run_details where status = 'succeeded' group by jobid),
      x as (select coalesce(j.jobname, 'tarea ' || d.jobid) || coalesce(' · ' || substring(j.command from '^select public\.([a-z0-9_]+)\('), '') que,
          regexp_replace(split_part(trim(coalesce(d.return_message, '')), E'\n', 1), '^ERROR: *', '') m, substring(d.return_message from 'CONTEXT:[^\n]*') cx,
          coalesce(d.end_time, d.start_time) u, coalesce(d.start_time < ok.t, false) r
        from cron.job_run_details d left join cron.job j on j.jobid = d.jobid left join ok on ok.jobid = d.jobid
        where d.status = 'failed' and coalesce(d.end_time, d.start_time) > $1 and coalesce(d.end_time, d.start_time) <= $2)
      select jsonb_agg(jsonb_build_object('t', 'tarea', 'b', 'cron', 'm', m, 'd', d, 'n', n::text, 'r', r::text, 'u', (extract(epoch from u) * 1000)::bigint::text))
      from (select coalesce(nullif(m, ''), 'La tarea falló sin decir por qué') m, 'cron ' || que || coalesce(E'\n' || max(cx), '') d, count(*) n, count(*) filter (where r) r, max(u) u
        from x group by que, m order by max(u) desc limit 20) g $q$ into l using desde, hasta;
    if l is not null then n := n + public.cfx_error_lote(l); end if;
  exception when others then raise notice 'Tareas cron sin revisar (%).', sqlerrm;  -- sin pg_cron
  end;
  begin
    execute $q$
      with bien as (select max(created) t from net._http_response where status_code between 200 and 299),
      x as (select status_code st, created u, coalesce(status_code, 0) in (0, 502, 503, 504, 546) and created < (select t from bien) r,
          case when status_code is null then left(coalesce(nullif(error_msg, ''), 'sin respuesta'), 200)
            else coalesce(substring(content from '"(?:error|message|msg)" *: *"([^"]{1,200})'), 'sin detalle') end m
        from net._http_response where created > $1 and created <= $2 and (status_code >= 400 or status_code is null))
      select jsonb_agg(jsonb_build_object('t', 'tarea', 'b', 'pg_net', 'm', coalesce(st || ' · ', '') || m, 'd', 'la base llamó a una función (pg_net)', 'n', n::text, 'r', r::text, 'u', (extract(epoch from u) * 1000)::bigint::text))
      from (select st, m, count(*) n, count(*) filter (where r) r, max(u) u from x group by st, m order by max(u) desc limit 20) g $q$ into l using desde, hasta;
    if l is not null then n := n + public.cfx_error_lote(l); end if;
  exception when others then raise notice 'Llamadas de la base sin revisar (%).', sqlerrm;  -- sin pg_net
  end;
  perform public.cfx_salud_marca('tareas', jsonb_build_object('hasta', hasta));
  return n;
end $$;
revoke all on function public.cfx_error_tareas() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-errores';
  perform cron.schedule('cfx-errores', '*/5 * * * *', 'select public.cfx_error_tareas()');
exception when others then
  raise notice 'Revisión de tareas no programada (%).', sqlerrm;
end $$;

-- Marcar un error como resuelto (p_version = la versión que trae el arreglo; vacía = arreglo solo en la base: cuenta desde ahora) o volver a abrirlo.
create or replace function public.cfx_error_resolver(p_id bigint, p_resuelto boolean default true, p_version text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  perform <CHK>;
  update public.cfx_errores set estado = case when p_resuelto then 'resuelto' else 'nuevo' end, resuelto = case when p_resuelto then now() end,
    resuelto_version = case when p_resuelto then left(trim(coalesce(p_version, '')), 20) else '' end where id = p_id returning estado into r;
  if r is null then raise exception 'Ese error ya no está'; end if;
  perform public.cfx_anotar('error ' || r, '#' || p_id || coalesce(' · v' || nullif(trim(p_version), ''), ''));
  return r;
end $$;
revoke all on function public.cfx_error_resolver(bigint, boolean, text) from public, anon;
grant execute on function public.cfx_error_resolver(bigint, boolean, text) to authenticated;
-- ⬆️ Actualizar base trae reglas nuevas: se aplican también a lo ya anotado (solo donde el capturador está prendido).
do $$ begin
  if (public.cfx_error_conf() ->> 'activo')::boolean then perform public.cfx_error_reclasificar(); end if;
exception when others then raise notice 'Errores sin reclasificar (%).', sqlerrm;
end $$;

-- B13: sin cuenta también (la vitrina la abren clientes sin cuenta). Valores acotados, máximo 40 páginas por día y 1 fila por día y página.
create or replace function public.cfx_carga_anotar(p_pagina text, p_ms int, p_lcp int default null, p_cache boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare pg text := left(regexp_replace(lower(coalesce(p_pagina, '')), '[^a-z0-9/_.-]', '', 'g'), 60); m int := least(greatest(coalesce(p_ms, 0), 0), 60000);
  l int := least(greatest(coalesce(p_lcp, 0), 0), 60000);
begin
  if pg = '' or m = 0 then return; end if;
  if not exists (select 1 from public.cfx_cargas where dia = current_date and pagina = pg) then
    if (select count(*) from public.cfx_cargas where dia = current_date) >= 40 then return; end if;
    delete from public.cfx_cargas where dia < current_date - 30;
  end if;
  insert into public.cfx_cargas as c (dia, pagina, veces, ms, lcp, con_lcp, lentas, cache)
    values (current_date, pg, 1, m, l, (l > 0)::int, (m > 3000)::int, coalesce(p_cache, false)::int)
    on conflict (dia, pagina) do update set veces = c.veces + 1, ms = c.ms + excluded.ms, lcp = c.lcp + excluded.lcp, con_lcp = c.con_lcp + excluded.con_lcp,
      lentas = c.lentas + excluded.lentas, cache = c.cache + excluded.cache
    where c.veces < 100000;
end $$;
revoke all on function public.cfx_carga_anotar(text, int, int, boolean) from public;
grant execute on function public.cfx_carga_anotar(text, int, int, boolean) to anon, authenticated;

-- Marca de salud (solo la base: GitHub Actions la llama con la conexión del respaldo; ping la usa por dentro).
create or replace function public.cfx_salud_marca(p_clave text, p_valor jsonb default '{}') returns void
language sql security definer set search_path = '' as $$
  insert into public.cfx_salud (clave, valor, cuando) values (left(p_clave, 40), coalesce(p_valor, '{}'), now())
  on conflict (clave) do update set valor = excluded.valor, cuando = now()
$$;
revoke all on function public.cfx_salud_marca(text, jsonb) from public, anon, authenticated;

-- Ping anti-pausa: el plan gratis de Supabase pausa la base tras 7 días sin uso. GitHub Actions (SaaS: salud.yml) lo llama cada día.
create or replace function public.cfx_ping() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select cuando from public.cfx_salud where clave = 'ping'), '-infinity') < now() - interval '10 minutes' then
    perform public.cfx_salud_marca('ping', '{}');
  end if;
  return 'ok';
end $$;
grant execute on function public.cfx_ping() to anon, authenticated;

-- Centro de Mando → Control → 🩺 Salud.
create or replace function public.cfx_salud() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return jsonb_build_object(
    'ping', (select cuando from public.cfx_salud where clave = 'ping'),
    'respaldo', (select valor || jsonb_build_object('cuando', cuando) from public.cfx_salud where clave = 'respaldo'),
    'analisis', (select valor || jsonb_build_object('cuando', cuando) from public.cfx_salud where clave = 'analisis'),
    'carga', coalesce((select jsonb_agg(c order by c.veces desc) from (select pagina, sum(veces)::int veces, (sum(ms) / nullif(sum(veces), 0))::int ms,
        (sum(lcp) / nullif(sum(con_lcp), 0))::int lcp, sum(lentas)::int lentas, sum(cache)::int cache
      from public.cfx_cargas where dia > current_date - 7 group by pagina order by sum(veces) desc limit 20) c), '[]'),
    'errores_24h', (select coalesce(sum(veces), 0) from public.cfx_errores where ultimo > now() - interval '24 hours'),
    'errores', coalesce((select jsonb_agg(to_jsonb(e) - 'firma' - 'huella_p' - 'huella_n' order by e.ultimo desc)
      from (select * from public.cfx_errores order by (gravedad = 'grave' and estado <> 'resuelto') desc, ultimo desc limit 100) e), '[]'));
end $$;
revoke all on function public.cfx_salud() from public, anon;
grant execute on function public.cfx_salud() to authenticated;

create or replace function public.cfx_errores_borrar(p_id bigint default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform <CHK>;
  delete from public.cfx_errores where p_id is null or id = p_id;
  get diagnostics n = row_count;
  perform public.cfx_anotar('errores borrados', case when p_id is null then 'todos (' || n || ')' else '#' || p_id end);
  return n;
end $$;
revoke all on function public.cfx_errores_borrar(bigint) from public, anon;
grant execute on function public.cfx_errores_borrar(bigint) to authenticated;

-- ---------- G38 · 🔔 Alertas al celular del admin (vía Centro de Mando): negocio nuevo y errores nuevos ----------
-- Cada 15 minutos mira lo nuevo desde la última vez (la primera vez solo marca, no avisa de lo viejo). Un aviso por tipo y vuelta.
-- Los pagos ya avisan solos (💳 por revisar / ⚡ aprobado). La caída de una app la ve 🩺 salud diaria (GitHub) y el carrusel de servidores.
create or replace function public.cfx_alertas_revisar() returns int
language plpgsql security definer set search_path = '' as $$
declare v jsonb := (select valor from public.cfx_salud where clave = 'alertas'); h timestamptz := now(); desde timestamptz; cu jsonb := '[]';
        n int := 0; k int; t text;
begin
  if v is null or (v ->> 'desde') is null then perform public.cfx_salud_marca('alertas', jsonb_build_object('desde', h)); return 0; end if;
  desde := (v ->> 'desde')::timestamptz;
  if to_regprocedure('public.cfx_cuentas_app(text,text)') is not null then
    begin execute 'select coalesce(public.cfx_cuentas_app(''negocio'', ''''), ''[]''::jsonb)' into cu; exception when others then cu := '[]'; end;
    select count(*), min(coalesce(nullif(e ->> 'nombre', ''), e ->> 'email')) into k, t from jsonb_array_elements(cu) e
      where (e ->> 'creado')::timestamptz > desde and (e ->> 'creado')::timestamptz <= h;
    if k > 0 then perform public.cfx_al_cm('🆕 Negocio nuevo', coalesce(t, '') || case when k > 1 then ' y ' || (k - 1) || ' más' else '' end, 'negocio'); n := n + 1; end if;
  end if;
  select count(*), min(left(mensaje, 120)) into k, t from public.cfx_errores where creado > desde and creado <= h;
  if k > 0 then perform public.cfx_al_cm('🩺 ' || k || case when k = 1 then ' error nuevo' else ' errores nuevos' end, coalesce(t, ''), 'error'); n := n + 1; end if;
  perform public.cfx_salud_marca('alertas', jsonb_build_object('desde', h));
  return n;
end $$;
revoke all on function public.cfx_alertas_revisar() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-alertas';
  perform cron.schedule('cfx-alertas', '*/15 * * * *', 'select public.cfx_alertas_revisar()');
exception when others then
  raise notice 'Alertas no programadas (%).', sqlerrm;
end $$;
