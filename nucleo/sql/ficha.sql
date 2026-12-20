-- ---------------------------------------------------------------------
-- G209 d 📋 FICHA TÉCNICA PROPIA (módulo 'ficha', categoría operacion · UI: nucleo/ficha.js = CFX_FICHA).
--   El negocio elige los campos de lo que atiende (plantillas en ficha.js: e-bike = motor, batería, ciclos, km · auto = patente, modelo, año, km · ropa · celular · mascota…)
--   y los llena en la orden / reserva / producto (ref_tipo + ref_id). Una ficha por cosa. Productos: el cliente la ve en la página pública (cfx_ficha_publica).
--   Usa los ayudantes del local (garantias.sql: _cfx_loc_*). Re-ejecutable.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_fichas_cfg (
  negocio     uuid primary key,
  plantilla   text not null default '' check (char_length(plantilla) <= 30),
  campos      jsonb not null default '[]',
  updated_at  timestamptz not null default now()
);
create table if not exists public.cfx_fichas (
  id          uuid primary key default gen_random_uuid(),
  negocio     uuid not null,
  ref_tipo    text not null default '' check (char_length(ref_tipo) <= 20),
  ref_id      text not null check (char_length(ref_id) between 1 and 64),
  titulo      text not null default '' check (char_length(titulo) <= 120),
  datos       jsonb not null default '{}',
  creado_por  uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists cfx_fichas_ref_idx on public.cfx_fichas (negocio, ref_tipo, ref_id);
create index if not exists cfx_fichas_neg_idx on public.cfx_fichas (negocio, updated_at desc);
alter table public.cfx_fichas_cfg enable row level security;
alter table public.cfx_fichas enable row level security;
revoke all on public.cfx_fichas_cfg, public.cfx_fichas from anon, authenticated;

-- Campos válidos: máx. 20 · {k: a-z0-9_ (máx. 24), t: nombre (máx. 40), tipo: texto|numero|opcion|fecha|si, u?: unidad (máx. 8), op?: [máx. 12 opciones de 30]}.
create or replace function public._cfx_ficha_campos(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(c order by o), '[]') from (
    select distinct on (lower(x ->> 'k')) o, jsonb_strip_nulls(jsonb_build_object('k', lower(x ->> 'k'), 't', left(trim(regexp_replace(x ->> 't', '[<>]', '', 'g')), 40),
      'tipo', case when x ->> 'tipo' in ('texto', 'numero', 'opcion', 'fecha', 'si') then x ->> 'tipo' else 'texto' end,
      'u', nullif(left(trim(regexp_replace(coalesce(x ->> 'u', ''), '[<>]', '', 'g')), 8), ''),
      'op', case when x ->> 'tipo' = 'opcion' and jsonb_typeof(x -> 'op') = 'array' then
        (select jsonb_agg(left(trim(regexp_replace(v, '[<>]', '', 'g')), 30)) from (select jsonb_array_elements_text(x -> 'op') v limit 12) q where trim(v) <> '') end)) c
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]' end) with ordinality a(x, o)
    where coalesce(x ->> 'k', '') ~ '^[a-zA-Z0-9_]{1,24}$' and coalesce(trim(x ->> 't'), '') <> ''
    order by lower(x ->> 'k'), o
  ) z where o <= 40
  -- (máx. 20 se revisa en cfx_ficha_cfg_guardar)
$$;

-- Datos válidos: solo las claves de los campos, texto de máx. 120.
create or replace function public._cfx_ficha_datos(p_campos jsonb, p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(c ->> 'k', left(trim(regexp_replace(p ->> (c ->> 'k'), '[<>]', '', 'g')), 120)), '{}')
  from jsonb_array_elements(p_campos) c
  where jsonb_typeof(p) = 'object' and coalesce(trim(p ->> (c ->> 'k')), '') <> ''
$$;

-- Equipo: la configuración (plantilla y campos) del local.
create or replace function public.cfx_ficha_cfg() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; c public.cfx_fichas_cfg;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  select * into c from public.cfx_fichas_cfg where negocio = n;
  return jsonb_build_object('activo', public._cfx_loc_mod('ficha', n), 'dueno', coalesce((y ->> 'dueno')::boolean, false),
    'plantilla', coalesce(c.plantilla, ''), 'campos', coalesce(c.campos, '[]'::jsonb),
    'total', (select count(*) from public.cfx_fichas where negocio = n));
end $$;

-- Dueño: guardar plantilla + campos. Los datos ya escritos NO se borran (si quitas un campo, vuelve a verse al ponerlo de nuevo).
create or replace function public.cfx_ficha_cfg_guardar(p_plantilla text, p_campos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; cs jsonb := public._cfx_ficha_campos(p_campos);
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño elige los campos de la ficha'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('ficha', n) then raise exception '📋 Ficha técnica es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if jsonb_array_length(cs) = 0 then raise exception 'Elige al menos 1 campo'; end if;
  if jsonb_array_length(cs) > 20 then raise exception 'Máximo 20 campos'; end if;
  insert into public.cfx_fichas_cfg (negocio, plantilla, campos) values (n, coalesce(public._cfx_loc_txt(p_plantilla, 30), ''), cs)
  on conflict (negocio) do update set plantilla = excluded.plantilla, campos = excluded.campos, updated_at = now();
  return public.cfx_ficha_cfg();
end $$;

-- Equipo: la ficha de una orden/reserva/producto (campos del local + lo escrito; ficha null si aún no tiene).
create or replace function public.cfx_ficha_ver(p_tipo text, p_ref text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; f public.cfx_fichas;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('ficha', n) then return jsonb_build_object('activo', false); end if;
  select * into f from public.cfx_fichas where negocio = n and ref_tipo = coalesce(p_tipo, '') and ref_id = p_ref;
  return jsonb_build_object('activo', true, 'campos', coalesce((select campos from public.cfx_fichas_cfg where negocio = n), '[]'::jsonb),
    'ficha', case when f.id is null then null else jsonb_build_object('id', f.id, 'titulo', f.titulo, 'datos', f.datos, 'updated_at', f.updated_at) end);
end $$;

-- Equipo: guardar la ficha (crea o reemplaza lo de los campos actuales; lo de campos quitados se conserva).
create or replace function public.cfx_ficha_guardar(p_tipo text, p_ref text, p_titulo text, p_datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; cs jsonb; d jsonb; f public.cfx_fichas; ref text := public._cfx_loc_txt(p_ref, 64);
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('ficha', n) then raise exception '📋 Ficha técnica es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if ref is null then raise exception 'Falta a qué va la ficha'; end if;
  cs := coalesce((select campos from public.cfx_fichas_cfg where negocio = n), '[]'::jsonb);
  if jsonb_array_length(cs) = 0 then raise exception 'Primero elige los campos de tu ficha (Más → Ficha técnica)'; end if;
  d := public._cfx_ficha_datos(cs, p_datos);
  select * into f from public.cfx_fichas where negocio = n and ref_tipo = coalesce(public._cfx_loc_txt(p_tipo, 20), '') and ref_id = ref;
  if f.id is null then
    if (select count(*) from public.cfx_fichas where negocio = n) >= 50000 then raise exception 'Llegaste al máximo de 50.000 fichas'; end if;
    insert into public.cfx_fichas (negocio, ref_tipo, ref_id, titulo, datos, creado_por)
    values (n, coalesce(public._cfx_loc_txt(p_tipo, 20), ''), ref, coalesce(public._cfx_loc_txt(p_titulo, 120), ''), d, auth.uid()) returning * into f;
  else
    -- Se reemplazan solo las claves de los campos actuales (lo de campos quitados queda guardado).
    update public.cfx_fichas set titulo = coalesce(public._cfx_loc_txt(p_titulo, 120), titulo),
      datos = (select coalesce(jsonb_object_agg(k, v), '{}') from jsonb_each(datos) e(k, v) where not exists (select 1 from jsonb_array_elements(cs) c where c ->> 'k' = e.k)) || d,
      updated_at = now()
    where id = f.id returning * into f;
  end if;
  return jsonb_build_object('id', f.id, 'titulo', f.titulo, 'datos', f.datos, 'updated_at', f.updated_at);
end $$;

-- Equipo: las últimas fichas del local (para buscar por patente, modelo, etc.).
create or replace function public.cfx_ficha_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('ficha', n) then return '[]'::jsonb; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ref_tipo', f.ref_tipo, 'ref_id', f.ref_id, 'titulo', f.titulo, 'datos', f.datos, 'updated_at', f.updated_at)
    order by f.updated_at desc), '[]') from (select * from public.cfx_fichas where negocio = n order by updated_at desc limit 300) f);
end $$;

-- Dueño: borrar una ficha.
create or replace function public.cfx_ficha_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo();
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño puede borrar una ficha'; end if;
  delete from public.cfx_fichas where id = p_id and negocio = (y ->> 'negocio')::uuid;
end $$;

-- Pública: ficha de un PRODUCTO en la página del local (solo ref_tipo 'producto'; sin el módulo = null).
--   p_ref null → {refs: [claves de productos que tienen ficha]} (la tienda muestra "📋 Ficha técnica" solo en esos).
create or replace function public.cfx_ficha_publica(p_llave text, p_ref text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public._cfx_loc_llave(p_llave); f public.cfx_fichas; cs jsonb;
begin
  if n is null or not public._cfx_loc_mod('ficha', n) then return null; end if;
  if p_ref is null then
    return jsonb_build_object('refs', (select coalesce(jsonb_agg(ref_id), '[]') from (select ref_id from public.cfx_fichas where negocio = n and ref_tipo = 'producto' and datos <> '{}' limit 2000) x));
  end if;
  select * into f from public.cfx_fichas where negocio = n and ref_tipo = 'producto' and ref_id = left(coalesce(p_ref, ''), 64);
  if f.id is null then return null; end if;
  cs := coalesce((select campos from public.cfx_fichas_cfg where negocio = n), '[]'::jsonb);
  return jsonb_build_object('campos', cs, 'datos', public._cfx_ficha_datos(cs, f.datos));
end $$;

revoke all on function public._cfx_ficha_campos(jsonb), public._cfx_ficha_datos(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.cfx_ficha_cfg(), public.cfx_ficha_cfg_guardar(text, jsonb), public.cfx_ficha_ver(text, text), public.cfx_ficha_guardar(text, text, text, jsonb),
  public.cfx_ficha_lista(), public.cfx_ficha_borrar(uuid), public.cfx_ficha_publica(text, text) from public, anon;
grant execute on function public.cfx_ficha_cfg(), public.cfx_ficha_cfg_guardar(text, jsonb), public.cfx_ficha_ver(text, text), public.cfx_ficha_guardar(text, text, text, jsonb),
  public.cfx_ficha_lista(), public.cfx_ficha_borrar(uuid) to authenticated;
grant execute on function public.cfx_ficha_publica(text, text) to anon, authenticated;
