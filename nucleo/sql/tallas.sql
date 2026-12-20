-- ---------------------------------------------------------------------
-- G209 d 📏 GUÍA DE TALLAS (módulo 'tallas', categoría ventas · UI: nucleo/tallas.js = CFX_TALLAS).
--   Plantillas en tallas.js: 🚲 bici (altura + entrepierna → talla del cuadro, según tipo: montaña / ruta / urbana), 👕 ropa (pecho), 👟 zapatos (largo del pie).
--   El negocio elige cuáles muestra, puede corregir los rangos de cada tabla y dejar una nota. El cliente pone sus medidas en la página pública y ve su talla.
--   Usa los ayudantes del local (garantias.sql: _cfx_loc_*). Re-ejecutable.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_tallas_cfg (
  negocio     uuid primary key,
  guias       text[] not null default array['bici', 'ropa', 'zapatos'],
  tablas      jsonb not null default '{}',
  nota        text not null default '' check (char_length(nota) <= 300),
  updated_at  timestamptz not null default now()
);
alter table public.cfx_tallas_cfg enable row level security;
revoke all on public.cfx_tallas_cfg from anon, authenticated;

-- Tablas propias válidas: {guia: [[talla (máx. 12), desde, hasta], …máx. 15]} con guia ∈ bici_mtb|bici_ruta|bici_urbana|ropa|zapatos y números 0..300.
create or replace function public._cfx_tallas_tablas(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(g, filas), '{}') from (
    select g, jsonb_agg(jsonb_build_array(left(trim(regexp_replace(f ->> 0, '[<>]', '', 'g')), 12), (f ->> 1)::numeric, (f ->> 2)::numeric) order by (f ->> 1)::numeric) filas
    from jsonb_each(case when jsonb_typeof(p) = 'object' then p else '{}' end) t(g, v),
         lateral (select f from jsonb_array_elements(case when jsonb_typeof(v) = 'array' then v else '[]' end) with ordinality a(f, o) where o <= 15) x
    where g in ('bici_mtb', 'bici_ruta', 'bici_urbana', 'ropa', 'zapatos') and jsonb_typeof(f) = 'array'
      and coalesce(trim(f ->> 0), '') <> '' and coalesce(f ->> 1, '') ~ '^\d{1,3}(\.\d+)?$' and coalesce(f ->> 2, '') ~ '^\d{1,3}(\.\d+)?$'
      and (f ->> 1)::numeric <= 300 and (f ->> 2)::numeric <= 300 and (f ->> 1)::numeric <= (f ->> 2)::numeric
    group by g
  ) z
$$;

-- Equipo: configuración del local.
create or replace function public.cfx_tallas_cfg() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; c public.cfx_tallas_cfg;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  select * into c from public.cfx_tallas_cfg where negocio = n;
  return jsonb_build_object('activo', public._cfx_loc_mod('tallas', n), 'dueno', coalesce((y ->> 'dueno')::boolean, false),
    'guias', to_jsonb(coalesce(c.guias, array['bici', 'ropa', 'zapatos'])), 'tablas', coalesce(c.tablas, '{}'::jsonb), 'nota', coalesce(c.nota, ''));
end $$;

-- Dueño: qué guías muestra, tablas propias (vacío = la de fábrica) y nota.
create or replace function public.cfx_tallas_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; gs text[];
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño cambia la guía de tallas'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  if not public._cfx_loc_mod('tallas', n) then raise exception '📏 Guía de tallas es un módulo 🧩: actívalo en Más → Módulos'; end if;
  select coalesce(array_agg(distinct g), '{}') into gs from jsonb_array_elements_text(case when jsonb_typeof(p -> 'guias') = 'array' then p -> 'guias' else '[]' end) g
  where g in ('bici', 'ropa', 'zapatos');
  if cardinality(gs) = 0 then raise exception 'Elige al menos una guía'; end if;
  insert into public.cfx_tallas_cfg (negocio, guias, tablas, nota) values (n, gs, public._cfx_tallas_tablas(p -> 'tablas'), coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''))
  on conflict (negocio) do update set guias = excluded.guias, tablas = excluded.tablas, nota = excluded.nota, updated_at = now();
  return public.cfx_tallas_cfg();
end $$;

-- Pública: la guía del local (null si no tiene el módulo). Sin configurar = las 3 de fábrica.
create or replace function public.cfx_tallas_ver(p_llave text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public._cfx_loc_llave(p_llave); c public.cfx_tallas_cfg;
begin
  if n is null or not public._cfx_loc_mod('tallas', n) then return null; end if;
  select * into c from public.cfx_tallas_cfg where negocio = n;
  return jsonb_build_object('guias', to_jsonb(coalesce(c.guias, array['bici', 'ropa', 'zapatos'])), 'tablas', coalesce(c.tablas, '{}'::jsonb), 'nota', coalesce(c.nota, ''),
    'negocio', public._cfx_loc_nombre(n));
end $$;

revoke all on function public._cfx_tallas_tablas(jsonb) from public, anon, authenticated;
revoke all on function public.cfx_tallas_cfg(), public.cfx_tallas_guardar(jsonb), public.cfx_tallas_ver(text) from public, anon;
grant execute on function public.cfx_tallas_cfg(), public.cfx_tallas_guardar(jsonb) to authenticated;
grant execute on function public.cfx_tallas_ver(text) to anon, authenticated;
