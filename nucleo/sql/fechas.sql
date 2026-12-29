-- =====================================================================
-- G235 parte 6 · 🎉 CAMPAÑAS DE TEMPORADA DEL NEGOCIO (módulo 'fechas', llega apagado · UI: nucleo/fechas.js = CFX_FECHAS).
--   El dueño elige la fecha, su descuento y a qué clientes avisar; sale como tarjeta en la app de sus clientes y al teléfono, y ve cuánto vendió.
--   Es una promo (cfx_anuncios) con su ficha en cfx_fechas_camp (tablas y cfx_promo_para en anuncios.sql): usa el turno único de avisos y el push de promos.
--   No le quita nada al módulo 'promos'. Sin el módulo: 1 campaña gratis por negocio (máx. 15 días). El descuento lo aplica el negocio al cobrar: aquí no cambia precios.
--   Ganchos de cada app con clientes (sin ellos no se ofrece): cfx_promo_clientes_app(n) → (cuenta, ultima compra) · cfx_promo_ventas_app(n, desde) → (cuenta, at, monto).
-- =====================================================================
create or replace function public.cfx_promo_clientes(n uuid) returns table (cuenta uuid, ultima timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if n is null or to_regprocedure('public.cfx_promo_clientes_app(uuid)') is null then return; end if;
  return query execute 'select c.cuenta, max(c.ultima) from public.cfx_promo_clientes_app($1) c where c.cuenta is not null and c.cuenta <> $1 group by 1' using n;
end $$;
create or replace function public.cfx_promo_ventas(n uuid, p_desde timestamptz) returns table (cuenta uuid, at timestamptz, monto bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if n is null or to_regprocedure('public.cfx_promo_ventas_app(uuid,timestamptz)') is null then return; end if;
  return query execute 'select v.cuenta, v.at, v.monto::bigint from public.cfx_promo_ventas_app($1, $2) v where v.cuenta is not null' using n, p_desde;
end $$;
-- ¿Tiene el módulo? (con la venta de módulos apagada: el plan de pago, igual que 📣 promos).
create or replace function public.cfx_fechas_puede(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select n is not null and to_regprocedure('public.cfx_promo_clientes_app(uuid)') is not null and public.cfx_modulo_de('fechas', n) and (public.cfx_venta_on() or public.cfx_negocio_premium(n))
$$;
-- ¿Le queda su campaña gratis? Solo con el módulo ya lanzado.
create or replace function public.cfx_fechas_gratis_queda(n uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select n is not null and to_regprocedure('public.cfx_promo_clientes_app(uuid)') is not null and public.cfx_modulo('fechas') and public.cfx_modulo_ve('fechas', n) and public.cfx_venta_on()
    and not public.cfx_fechas_puede(n) and not exists (select 1 from public.cfx_fechas_gratis g where g.negocio = n)
$$;
-- Para el ☰ Más del dueño: puede usarla, le queda la gratis, o tiene campañas que mirar.
create or replace function public.cfx_fechas_menu(n uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if n is null or public.cfx_negocio_dueno(n) is distinct from auth.uid() then return null; end if;
  if public.cfx_fechas_puede(n) then return '{"_fechas": "si"}'; end if;
  if public.cfx_fechas_gratis_queda(n) then return '{"_fechas": "gratis"}'; end if;
  if exists (select 1 from public.cfx_fechas_camp f where f.negocio = n) then return '{"_fechas": "ver"}'; end if;
  return null;
exception when others then return null;
end $$;
-- Negocios con una campaña al aire hoy que avisa al teléfono.
create or replace function public.cfx_fechas_avisar() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct f.negocio from public.cfx_fechas_camp f join public.cfx_anuncios a on a.id = f.anuncio
  where f.avisar and a.activo and public.cfx_modulos_hoy() between a.desde and a.hasta and (f.gratis or public.cfx_fechas_puede(f.negocio))
$$;

-- {puede, gratis, hoy, clientes: {todos, recientes, dormidos}, fechas: [{clave, nombre, ico, color, desde, hasta, texto}], lista: [...]}
create or replace function public.cfx_fechas_mias() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public.cfx_promo_mi_negocio(); hoy date := public.cfx_modulos_hoy(); de timestamptz;
begin
  if n is null then raise exception 'Solo el dueño del negocio'; end if;
  select min(f.creado) into de from public.cfx_fechas_camp f where f.negocio = n;
  return jsonb_build_object('puede', public.cfx_fechas_puede(n), 'gratis', public.cfx_fechas_gratis_queda(n), 'hoy', hoy,
    'clientes', (select jsonb_build_object('todos', count(*), 'recientes', count(*) filter (where c.ultima > now() - interval '60 days'), 'dormidos', count(*) filter (where c.ultima <= now() - interval '60 days')) from public.cfx_promo_clientes(n) c),
    'fechas', coalesce((select jsonb_agg(jsonb_build_object('clave', k.clave, 'nombre', k.nombre, 'ico', k.ico, 'color', k.color, 'desde', greatest(f.desde, hoy), 'hasta', f.hasta, 'texto', k.texto_cliente) order by f.desde)
      from public.cfx_temporadas_catalogo() k
      cross join lateral (select y.desde, y.hasta from (
          select t.desde, t.hasta, 0 o from public.cfx_temporadas t where t.clave = k.clave and t.hasta >= hoy  -- la fecha que Josué corrigió manda
          union all select x.desde, x.hasta, 1 from generate_series(extract(year from hoy)::int, extract(year from hoy)::int + 1) a cross join lateral public.cfx_temporada_fechas(k.clave, a) x where x.hasta >= hoy) y
        order by y.o, y.desde limit 1) f
      where k.tipo = 'temporada' and k.clave = any(public.cfx_temporadas_claves())), '[]'),
    'lista', coalesce((with ve as materialized (select v.* from public.cfx_promo_ventas(n, de) v)
      select jsonb_agg(jsonb_build_object('id', a.id, 'clave', f.clave, 'titulo', a.titulo, 'texto', a.texto, 'imagen', a.imagen, 'boton', a.boton, 'link', a.link, 'desde', a.desde, 'hasta', a.hasta, 'activo', a.activo,
          'pct', f.pct, 'a_quien', f.a_quien, 'avisar', f.avisar, 'gratis', f.gratis, 'avisados', q.avisados, 'vistas', q.vistas, 'clics', q.clics, 'compras', w.compras, 'vendido', w.vendido) order by a.hasta desc, f.creado desc)
      from public.cfx_fechas_camp f join public.cfx_anuncios a on a.id = f.anuncio
      cross join lateral (select (select count(*) from public.cfx_avisos_push p where p.clave = 'promo:' || a.id) avisados,
          count(*) vistas, count(*) filter (where v.clic is not null) clics from public.cfx_anuncio_vistos v where v.anuncio = a.id) q
      -- Vendido = lo que compraron, dentro de la campaña, quienes la vieron o recibieron el aviso ANTES de comprar.
      cross join lateral (select count(*) compras, coalesce(sum(v.monto), 0) vendido from ve v
          join (select z.cuenta, min(z.at) at from (select x.cuenta, x.visto at from public.cfx_anuncio_vistos x where x.anuncio = a.id
              union all select p.cuenta, p.at from public.cfx_avisos_push p where p.clave = 'promo:' || a.id) z group by 1) e on e.cuenta = v.cuenta and v.at >= e.at
          where (v.at at time zone 'America/Santiago')::date between a.desde and a.hasta) w
      where f.negocio = n), '[]'));
end $$;

-- Crear o corregir. p = {id, clave, titulo, texto, imagen, boton, link, desde, hasta, pct, a_quien, avisar, activo}
create or replace function public.cfx_fecha_guardar(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n uuid := public.cfx_promo_mi_negocio(); i uuid := nullif(p ->> 'id', '')::uuid; f public.cfx_fechas_camp; a public.cfx_anuncios; hoy date := public.cfx_modulos_hoy(); puede boolean; gra boolean := false;
  de date := nullif(p ->> 'desde', '')::date; ha date := nullif(p ->> 'hasta', '')::date; lk text := trim(coalesce(p ->> 'link', '')); act boolean := coalesce((p ->> 'activo')::boolean, true);
  ti text := left(trim(coalesce(p ->> 'titulo', '')), 60); im text := trim(coalesce(p ->> 'imagen', '')); aq text := coalesce(nullif(p ->> 'a_quien', ''), 'todos'); pc int; bo text;
begin
  if n is null then raise exception 'Solo el dueño del negocio'; end if;
  perform pg_advisory_xact_lock(hashtext('cfx_fechas:' || n));
  puede := public.cfx_fechas_puede(n);
  if i is not null then
    select * into f from public.cfx_fechas_camp x where x.anuncio = i and x.negocio = n;
    if f.anuncio is null then raise exception 'Campaña no encontrada'; end if;
    select * into a from public.cfx_anuncios x where x.id = i;
    gra := f.gratis;
    if not puede and not gra then raise exception '🎉 Campañas de temporada es un módulo 🧩: actívalo en Mi plan y módulos'; end if;
    if gra and not puede and a.hasta < hoy then raise exception 'Tu campaña gratis ya terminó: activa el módulo 🧩 para hacer más'; end if;
    if gra and not puede and a.desde <= hoy then de := a.desde; end if;  -- ya partió: no se corre la fecha para alargarla
  elsif not puede then
    if not public.cfx_fechas_gratis_queda(n) then raise exception '🎉 Campañas de temporada es un módulo 🧩: actívalo en Mi plan y módulos'; end if;
    gra := true;
  end if;
  if ti = '' then raise exception 'Escribe el título de la campaña'; end if;
  if coalesce(p ->> 'clave', '') <> 'propia' and not exists (select 1 from public.cfx_temporadas_catalogo() k where k.tipo = 'temporada' and k.clave = p ->> 'clave') then raise exception 'Elige una fecha'; end if;
  if de is null or ha is null then raise exception 'Faltan las fechas'; end if;
  if ha < de or ha < hoy then raise exception 'La fecha de término ya pasó o es antes del inicio'; end if;
  if ha - de > (case when gra and not puede then 14 else 44 end) then raise exception 'Máximo % días', case when gra and not puede then 15 else 45 end; end if;
  if nullif(p ->> 'pct', '') is not null then
    if not ((p ->> 'pct') ~ '^\d{1,2}$' and (p ->> 'pct')::int between 1 and 90) then raise exception 'El descuento va de 1 a 90 %%'; end if;
    pc := (p ->> 'pct')::int;
  end if;
  if aq not in ('todos', 'recientes', 'dormidos') then raise exception 'Elige a quién avisar'; end if;
  if lk <> '' and (lk !~ '^https://' or length(lk) > 500) then raise exception 'El link debe partir con https://'; end if;
  if length(im) > 90000 then raise exception 'La imagen es muy pesada: usa una más chica'; end if;
  if i is null and (select count(*) from public.cfx_fechas_camp x where x.negocio = n) >= 20 then raise exception 'Máximo 20 campañas guardadas: borra alguna'; end if;
  if act and (select count(*) from public.cfx_fechas_camp x join public.cfx_anuncios y on y.id = x.anuncio where x.negocio = n and y.activo and y.hasta >= hoy and y.id is distinct from i) >= 3 then
    raise exception 'Máximo 3 campañas activas a la vez: pausa alguna'; end if;
  bo := case when lk = '' then '' else left(trim(coalesce(nullif(p ->> 'boton', ''), 'Ver')), 30) end;
  if i is null then
    if gra then insert into public.cfx_fechas_gratis (negocio) values (n); end if;
    insert into public.cfx_anuncios (id, campana, negocio, publico, titulo, texto, imagen, boton, link, desde, hasta, activo)
    values (gen_random_uuid(), gen_random_uuid(), n, 'clientes', ti, left(trim(coalesce(p ->> 'texto', '')), 240), im, bo, lk, de, ha, act) returning id into i;
    insert into public.cfx_fechas_camp (anuncio, negocio, clave, pct, a_quien, avisar, gratis) values (i, n, p ->> 'clave', pc, aq, coalesce((p ->> 'avisar')::boolean, true), gra);
  else
    update public.cfx_anuncios set titulo = ti, texto = left(trim(coalesce(p ->> 'texto', '')), 240), imagen = im, boton = bo, link = lk, desde = de, hasta = ha, activo = act where id = i;
    update public.cfx_fechas_camp set clave = p ->> 'clave', pct = pc, a_quien = aq, avisar = coalesce((p ->> 'avisar')::boolean, true) where anuncio = i;
  end if;
  return i;
end $$;
create or replace function public.cfx_fecha_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n uuid := public.cfx_promo_mi_negocio();
begin
  if n is null then raise exception 'Solo el dueño del negocio'; end if;
  delete from public.cfx_anuncios a where a.id = p_id and a.negocio = n and exists (select 1 from public.cfx_fechas_camp f where f.anuncio = a.id);
end $$;
-- 🔕 El cliente deja de recibir promos y campañas de ESE negocio (desde la tarjeta) · se vuelve atrás en ☰ Más → 📣 Promos y novedades.
create or replace function public.cfx_promo_silenciar(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid;
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  select a.negocio into n from public.cfx_anuncios a where a.id = p_id;
  if n is null then return false; end if;
  insert into public.cfx_promo_silencio (cuenta, negocio) values (u, n) on conflict do nothing;
  return true;
end $$;
create or replace function public.cfx_promo_escuchar(p_negocio uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  delete from public.cfx_promo_silencio where cuenta = auth.uid() and negocio = p_negocio;
  return public.cfx_avisos_pref();
end $$;
revoke all on function public.cfx_promo_clientes(uuid), public.cfx_promo_ventas(uuid, timestamptz), public.cfx_fechas_puede(uuid), public.cfx_fechas_gratis_queda(uuid), public.cfx_fechas_menu(uuid), public.cfx_fechas_avisar() from public, anon, authenticated;
revoke all on function public.cfx_fechas_mias(), public.cfx_fecha_guardar(jsonb), public.cfx_fecha_borrar(uuid), public.cfx_promo_silenciar(uuid), public.cfx_promo_escuchar(uuid) from public, anon;
grant execute on function public.cfx_fechas_mias(), public.cfx_fecha_guardar(jsonb), public.cfx_fecha_borrar(uuid), public.cfx_promo_silenciar(uuid), public.cfx_promo_escuchar(uuid) to authenticated;
