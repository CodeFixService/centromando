-- ---------------------------------------------------------------------
-- G209 e 📅 ARRIENDOS (módulo 'arriendos', categoría operacion · UI: nucleo/arriendos.js = CFX_ARRIENDOS).
--   Ítems que el negocio arrienda (equipos, ropa, sillón/sala, bicis, estacionamiento mensual…) por hora, día o mes.
--   Calendario por ítem SIN choques (pedido/reservado/entregado ocupan; uno entregado y atrasado ocupa hasta que vuelve).
--   Precio por tramo (desde N unidades → otro precio por unidad), depósito en garantía, contrato aceptado en pantalla (firma con el dedo),
--   fotos al entregar y al devolver, atraso con recargo (por unidad, tras los minutos de gracia) y aviso solo (cron cada 15 min).
--   Página pública: ítems con su ocupación (sin datos de nadie) → el cliente pide, firma y queda "pedido" hasta que el negocio confirma.
--   Usa los ayudantes del local de garantias.sql (_cfx_loc_*). Ganchos opcionales de la app (to_regprocedure):
--     cfx_arriendos_caja_app(id uuid, monto int, medio text, tipo text)  tipo: arriendo | deposito | recargo | devolucion
--     cfx_arriendos_aviso_app(id uuid, tipo text) → bool                 tipo: pedido (al negocio) | confirmado (al cliente) | atraso
--   Re-ejecutable.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_arr_items (
  id         uuid primary key default gen_random_uuid(),
  negocio    uuid not null,
  nombre     text not null check (char_length(nombre) between 1 and 80),
  detalle    text not null default '' check (char_length(detalle) <= 300),
  foto       text not null default '' check (char_length(foto) <= 600),
  unidad     text not null default 'dia' check (unidad in ('hora', 'dia', 'mes')),
  precio     int  not null default 0 check (precio between 0 and 99999999),
  tramos     jsonb not null default '[]'::jsonb,
  deposito   int  not null default 0 check (deposito between 0 and 99999999),
  recargo    int  not null default 0 check (recargo between 0 and 99999999),
  minimo     int  not null default 1 check (minimo between 1 and 999),
  publico    boolean not null default true,
  activo     boolean not null default true,
  orden      int  not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cfx_arr_items_neg_idx on public.cfx_arr_items (negocio, orden);
alter table public.cfx_arr_items enable row level security;
revoke all on public.cfx_arr_items from anon, authenticated;

create table if not exists public.cfx_arriendos (
  id            uuid primary key default gen_random_uuid(),
  negocio       uuid not null,
  item_id       uuid not null references public.cfx_arr_items (id) on delete restrict,
  codigo        text not null unique,
  token         text not null unique default replace(gen_random_uuid()::text, '-', ''),
  estado        text not null default 'reservado' check (estado in ('pedido', 'reservado', 'entregado', 'devuelto', 'anulado')),
  origen        text not null default 'local' check (origen in ('local', 'publico')),
  cliente_uid   uuid,
  nombre        text not null default '' check (char_length(nombre) <= 80),
  telefono      text not null default '' check (char_length(telefono) <= 30),
  desde         timestamptz not null,
  hasta         timestamptz not null,
  unidades      int  not null default 1,
  precio        int  not null default 0 check (precio between 0 and 999999999),
  deposito      int  not null default 0 check (deposito between 0 and 99999999),
  pagado        int  not null default 0,
  deposito_est  text not null default '' check (deposito_est in ('', 'cobrado', 'devuelto', 'retenido')),
  deposito_dev  int  not null default 0,
  recargo       int  not null default 0 check (recargo between 0 and 99999999),
  contrato      text not null default '' check (char_length(contrato) <= 4000),
  firma         text not null default '' check (char_length(firma) <= 200000),
  firma_nombre  text not null default '' check (char_length(firma_nombre) <= 80),
  firmado_at    timestamptz,
  fotos_entrega jsonb not null default '[]'::jsonb,
  fotos_vuelta  jsonb not null default '[]'::jsonb,
  nota          text not null default '' check (char_length(nota) <= 300),
  nota_vuelta   text not null default '' check (char_length(nota_vuelta) <= 300),
  entregado_at  timestamptz,
  devuelto_at   timestamptz,
  atraso_aviso_at timestamptz,
  historial     jsonb not null default '[]'::jsonb,
  creado_por    uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (hasta > desde)
);
create index if not exists cfx_arriendos_item_idx on public.cfx_arriendos (item_id, desde);
create index if not exists cfx_arriendos_neg_idx on public.cfx_arriendos (negocio, estado, hasta);
create index if not exists cfx_arriendos_uid_idx on public.cfx_arriendos (cliente_uid) where cliente_uid is not null;
alter table public.cfx_arriendos enable row level security;
revoke all on public.cfx_arriendos from anon, authenticated;

create table if not exists public.cfx_arr_conf (
  negocio    uuid primary key,
  contrato   text not null default '' check (char_length(contrato) <= 4000),
  gracia     int  not null default 60 check (gracia between 0 and 1440),
  updated_at timestamptz not null default now()
);
alter table public.cfx_arr_conf enable row level security;
revoke all on public.cfx_arr_conf from anon, authenticated;

create or replace function public._cfx_arr_contrato_base() returns text
language sql immutable set search_path = '' as $$
  select '1. Recibo el ítem en buen estado (ver fotos de la entrega) y lo devuelvo igual, en la fecha y hora acordadas.' || chr(10) ||
         '2. El depósito en garantía se me devuelve al entregar el ítem sin daños; se descuentan daños o faltantes.' || chr(10) ||
         '3. Cada hora, día o mes de atraso (según el ítem) tiene el recargo indicado.' || chr(10) ||
         '4. Soy responsable por pérdida, robo o mal uso mientras lo tengo.' || chr(10) ||
         '5. Al firmar acepto estas condiciones.'
$$;

-- Texto local (Chile) → timestamptz: 'YYYY-MM-DD' (00:00) o 'YYYY-MM-DDTHH:MI'. Con zona (Z/+hh) se respeta.
create or replace function public._cfx_arr_ts(p text) returns timestamptz
language plpgsql stable set search_path = '' as $$
begin
  p := trim(coalesce(p, ''));
  if p ~ '^\d{4}-\d{2}-\d{2}$' then return p::timestamp at time zone 'America/Santiago'; end if;
  if p ~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$' then return replace(p, 'T', ' ')::timestamp at time zone 'America/Santiago'; end if;
  if p ~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}' then return p::timestamptz; end if;
  return null;
exception when others then return null;
end $$;

create or replace function public._cfx_arr_loc(t timestamptz) returns text
language sql stable set search_path = '' as $$ select to_char(t at time zone 'America/Santiago', 'YYYY-MM-DD"T"HH24:MI') $$;

-- Cuántas unidades (hora / día / mes) hay entre dos momentos (redondea hacia arriba).
create or replace function public._cfx_arr_unidades(p_unidad text, d timestamptz, h timestamptz) returns int
language plpgsql stable set search_path = '' as $$
declare s numeric := extract(epoch from (h - d)); a interval; m int;
begin
  if s <= 0 then return 0; end if;
  if p_unidad = 'hora' then return ceil(s / 3600)::int; end if;
  if p_unidad = 'dia' then return ceil(s / 86400)::int; end if;
  a := age(h at time zone 'America/Santiago', d at time zone 'America/Santiago');
  m := extract(year from a)::int * 12 + extract(month from a)::int;
  if extract(day from a) > 0 or extract(hour from a) > 0 or extract(minute from a) > 0 then m := m + 1; end if;
  return greatest(m, 1);
end $$;

-- Cotización: unidades (≥ mínimo) × precio del tramo que corresponda (el de "desde" más alto que se alcanza; si no, el precio base).
create or replace function public._cfx_arr_cotizar(it public.cfx_arr_items, d timestamptz, h timestamptz) returns jsonb
language plpgsql stable set search_path = '' as $$
declare u int := greatest(public._cfx_arr_unidades(it.unidad, d, h), it.minimo); pu int := it.precio; t jsonb;
begin
  for t in select x from jsonb_array_elements(coalesce(it.tramos, '[]')) x order by (x ->> 'desde')::int loop
    if (t ->> 'desde')::int <= u then pu := (t ->> 'precio')::int; end if;
  end loop;
  return jsonb_build_object('unidades', u, 'unidad', it.unidad, 'precio_u', pu, 'precio', least(u::bigint * pu, 999999999), 'deposito', it.deposito);
end $$;

-- ¿Choca con otro arriendo del mismo ítem? (pedido, reservado y entregado ocupan; el entregado atrasado ocupa hasta ahora).
create or replace function public._cfx_arr_choca(p_item uuid, d timestamptz, h timestamptz, p_menos uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.cfx_arriendos a where a.item_id = p_item and a.id is distinct from p_menos
    and a.estado in ('pedido', 'reservado', 'entregado')
    and tstzrange(a.desde, case when a.estado = 'entregado' then greatest(a.hasta, now()) else a.hasta end, '[)') && tstzrange(d, h, '[)'))
$$;

create or replace function public._cfx_arr_hito(p_est text, p_txt text default '') returns jsonb
language sql stable set search_path = '' as $$ select jsonb_build_array(jsonb_build_object('e', p_est, 't', now(), 'n', left(coalesce(p_txt, ''), 120), 'u', auth.uid())) $$;

create or replace function public._cfx_arr_medio(p text) returns text
language sql immutable set search_path = '' as $$ select case when p in ('efectivo', 'transferencia', 'tarjeta', 'debito', 'credito', 'mp', 'otro') then p else 'efectivo' end $$;

-- Fotos (data URL achicada en el teléfono o https): máx. 4, ~150 KB cada una.
create or replace function public._cfx_arr_fotos(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(x order by o), '[]') from (
    select x, o from jsonb_array_elements_text(case when jsonb_typeof(p) = 'array' then p else '[]' end) with ordinality as f(x, o)
    where (x ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$' and char_length(x) <= 200000) or (x ~ '^https://[^\s<>"]+$' and char_length(x) <= 600)
    limit 4) s
$$;

create or replace function public._cfx_arr_caja(p_id uuid, p_monto int, p_medio text, p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p_monto, 0) <= 0 or to_regprocedure('public.cfx_arriendos_caja_app(uuid,integer,text,text)') is null then return; end if;
  begin execute 'select public.cfx_arriendos_caja_app($1, $2, $3, $4)' using p_id, p_monto, public._cfx_arr_medio(p_medio), p_tipo;
  exception when others then perform public.cfx_error_sql('_cfx_arr_caja', sqlerrm, sqlstate); raise notice 'Arriendo: no se anotó en la caja (%).', sqlerrm; end;
end $$;

-- Aviso (gancho de la app o cfx_avisar): pedido → dueño · confirmado → cliente · atraso → dueño y cliente.
create or replace function public._cfx_arr_avisar(a public.cfx_arriendos, p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
declare ok boolean := false; it text; nom text;
begin
  if to_regprocedure('public.cfx_arriendos_aviso_app(uuid,text)') is not null then
    begin execute 'select public.cfx_arriendos_aviso_app($1, $2)' into ok using a.id, p_tipo; exception when others then ok := false; end;
  end if;
  if coalesce(ok, false) then return; end if;
  select nombre into it from public.cfx_arr_items where id = a.item_id;
  nom := public._cfx_loc_nombre(a.negocio);
  begin
    if p_tipo in ('pedido', 'atraso') and public.cfx_negocio_dueno(a.negocio) is not null and to_regprocedure('public.cfx_avisar(uuid,text,text)') is not null then
      perform public.cfx_avisar(public.cfx_negocio_dueno(a.negocio), case when p_tipo = 'pedido' then '📅 Pedido de arriendo' else '⏰ Arriendo atrasado' end,
        a.codigo || ' · ' || it || ' · ' || coalesce(nullif(a.nombre, ''), 'Cliente'));
    end if;
    if p_tipo in ('confirmado', 'atraso') then  -- G211 p5: canal de la app (cuenta o teléfono) o cfx_avisar a su cuenta
      perform public._cfx_loc_aviso(a.negocio, a.cliente_uid, a.telefono, case when p_tipo = 'confirmado' then '📅 Arriendo confirmado' else '⏰ Tu arriendo está atrasado' end,
        coalesce(nom || ' · ', '') || it || case when p_tipo = 'confirmado' then ' desde el ' || to_char(a.desde at time zone 'America/Santiago', 'DD/MM HH24:MI')
          else ': devuélvelo lo antes posible (tiene recargo)' end, 'arriendo=' || a.token);
    end if;
  exception when others then null; end;
end $$;

create or replace function public.cfx_arr_item_json(i public.cfx_arr_items) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', i.id, 'nombre', i.nombre, 'detalle', i.detalle, 'foto', i.foto, 'unidad', i.unidad, 'precio', i.precio, 'tramos', i.tramos,
    'deposito', i.deposito, 'recargo', i.recargo, 'minimo', i.minimo, 'publico', i.publico, 'activo', i.activo, 'orden', i.orden)
$$;

-- Lo que debe ahora: precio + recargo − pagado (el depósito va aparte).
create or replace function public.cfx_arriendo_json(a public.cfx_arriendos, p_privado boolean default true) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('codigo', a.codigo, 'estado', a.estado, 'item_id', a.item_id, 'item', (select nombre from public.cfx_arr_items where id = a.item_id),
    'unidad', (select unidad from public.cfx_arr_items where id = a.item_id),
    'desde', public._cfx_arr_loc(a.desde), 'hasta', public._cfx_arr_loc(a.hasta), 'unidades', a.unidades, 'precio', a.precio, 'deposito', a.deposito,
    'pagado', a.pagado, 'recargo', a.recargo, 'saldo', greatest(a.precio + a.recargo - a.pagado, 0), 'deposito_est', a.deposito_est, 'deposito_dev', a.deposito_dev,
    'atrasado', a.estado = 'entregado' and a.hasta < now(), 'contrato', a.contrato, 'firmado', a.firmado_at is not null, 'firma_nombre', a.firma_nombre,
    'firmado_at', a.firmado_at, 'fotos_entrega', a.fotos_entrega, 'fotos_vuelta', a.fotos_vuelta, 'entregado_at', a.entregado_at, 'devuelto_at', a.devuelto_at,
    'nombre', case when p_privado then a.nombre else split_part(a.nombre, ' ', 1) end, 'nota_vuelta', a.nota_vuelta)
  || case when p_privado then jsonb_build_object('id', a.id, 'token', a.token, 'telefono', a.telefono, 'nota', a.nota, 'origen', a.origen, 'firma', a.firma,
       'con_cuenta', a.cliente_uid is not null, 'historial', a.historial, 'created_at', a.created_at, 'atraso_aviso_at', a.atraso_aviso_at) else '{}'::jsonb end
$$;

-- Equipo: todo el panel (ítems, arriendos abiertos + los de los próximos/últimos días, contrato, cuentas).
create or replace function public.cfx_arriendo_panel(p_desde date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; d0 date := coalesce(p_desde, (now() at time zone 'America/Santiago')::date) - 7; c public.cfx_arr_conf;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('arriendos', n) then return jsonb_build_object('activo', false); end if;
  select * into c from public.cfx_arr_conf where negocio = n;
  return jsonb_build_object('activo', true, 'dueno', coalesce((y ->> 'dueno')::boolean, false), 'hoy', public._cfx_arr_loc(now()),
    'contrato', coalesce(nullif(c.contrato, ''), public._cfx_arr_contrato_base()), 'contrato_propio', coalesce(c.contrato, '') <> '', 'gracia', coalesce(c.gracia, 60),
    'items', (select coalesce(jsonb_agg(public.cfx_arr_item_json(i) order by i.activo desc, i.orden, i.nombre), '[]') from public.cfx_arr_items i where i.negocio = n),
    'cuenta', (select jsonb_build_object('en_curso', count(*) filter (where estado = 'entregado'), 'atrasados', count(*) filter (where estado = 'entregado' and hasta < now()),
                 'pedidos', count(*) filter (where estado = 'pedido'), 'reservados', count(*) filter (where estado = 'reservado'))
               from public.cfx_arriendos where negocio = n and estado in ('pedido', 'reservado', 'entregado')),
    'lista', (select coalesce(jsonb_agg(public.cfx_arriendo_json(a) order by a.desde), '[]') from (
                select * from public.cfx_arriendos a where a.negocio = n
                  and (a.estado in ('pedido', 'reservado', 'entregado') or a.hasta >= (d0::timestamp at time zone 'America/Santiago'))
                order by a.desde limit 600) a));
end $$;

-- Dueño: crear (sin id) o corregir un ítem. p: {id?, nombre, detalle, foto, unidad, precio, tramos:[{desde,precio}], deposito, recargo, minimo, publico, activo, orden}
create or replace function public.cfx_arriendo_item_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; i public.cfx_arr_items; iid uuid; u text; tr jsonb; num_ text;
  _int text := '^\s*[0-9]{1,9}\s*$';
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño arma los ítems para arrendar'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  if not public._cfx_loc_mod('arriendos', n) then raise exception '📅 Arriendos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), '') !~ '..' then raise exception 'Escribe el nombre del ítem (ej: Bici de ruta talla M)'; end if;
  u := coalesce(nullif(p ->> 'unidad', ''), 'dia');
  if u not in ('hora', 'dia', 'mes') then raise exception 'Elige si se arrienda por hora, día o mes'; end if;
  foreach num_ in array array['precio', 'deposito', 'recargo'] loop
    if coalesce(p ->> num_, '') <> '' and regexp_replace(p ->> num_, '[.$ ]', '', 'g') !~ _int then raise exception 'Revisa el monto de %', num_; end if;
  end loop;
  -- Tramos válidos (desde ≥ 2, sin repetir), ordenados; máx. 6.
  select coalesce(jsonb_agg(jsonb_build_object('desde', d, 'precio', pr) order by d), '[]') into tr from (
    select distinct on (d) d, pr from (
      select nullif(regexp_replace(x ->> 'desde', '\D', '', 'g'), '')::int d, nullif(regexp_replace(x ->> 'precio', '\D', '', 'g'), '')::int pr
      from jsonb_array_elements(case when jsonb_typeof(p -> 'tramos') = 'array' then p -> 'tramos' else '[]' end) x) s
    where d between 2 and 9999 and pr between 0 and 99999999 order by d limit 6) t;
  iid := nullif(p ->> 'id', '')::uuid;
  if iid is null then
    if (select count(*) from public.cfx_arr_items where negocio = n) >= 300 then raise exception 'Llegaste al máximo de 300 ítems'; end if;
    insert into public.cfx_arr_items (negocio, nombre, detalle, foto, unidad, precio, tramos, deposito, recargo, minimo, publico, activo, orden)
    values (n, public._cfx_loc_txt(p ->> 'nombre', 80), coalesce(public._cfx_loc_txt(p ->> 'detalle', 300), ''),
      case when coalesce(p ->> 'foto', '') ~ '^https://[^\s<>"]+$' then left(p ->> 'foto', 600) else '' end, u,
      coalesce(nullif(regexp_replace(coalesce(p ->> 'precio', ''), '\D', '', 'g'), '')::int, 0), tr,
      coalesce(nullif(regexp_replace(coalesce(p ->> 'deposito', ''), '\D', '', 'g'), '')::int, 0),
      coalesce(nullif(regexp_replace(coalesce(p ->> 'recargo', ''), '\D', '', 'g'), '')::int, 0),
      greatest(1, least(999, coalesce(nullif(regexp_replace(coalesce(p ->> 'minimo', ''), '\D', '', 'g'), '')::int, 1))),
      coalesce((p ->> 'publico')::boolean, true), true, coalesce(nullif(regexp_replace(coalesce(p ->> 'orden', ''), '[^0-9-]', '', 'g'), '')::int, 0))
    returning * into i;
  else
    update public.cfx_arr_items x set nombre = public._cfx_loc_txt(p ->> 'nombre', 80), detalle = coalesce(public._cfx_loc_txt(p ->> 'detalle', 300), ''),
      foto = case when coalesce(p ->> 'foto', '') ~ '^https://[^\s<>"]+$' then left(p ->> 'foto', 600) when p ? 'foto' then '' else x.foto end, unidad = u,
      precio = coalesce(nullif(regexp_replace(coalesce(p ->> 'precio', ''), '\D', '', 'g'), '')::int, 0), tramos = tr,
      deposito = coalesce(nullif(regexp_replace(coalesce(p ->> 'deposito', ''), '\D', '', 'g'), '')::int, 0),
      recargo = coalesce(nullif(regexp_replace(coalesce(p ->> 'recargo', ''), '\D', '', 'g'), '')::int, 0),
      minimo = greatest(1, least(999, coalesce(nullif(regexp_replace(coalesce(p ->> 'minimo', ''), '\D', '', 'g'), '')::int, 1))),
      publico = coalesce((p ->> 'publico')::boolean, x.publico), activo = coalesce((p ->> 'activo')::boolean, x.activo),
      orden = coalesce(nullif(regexp_replace(coalesce(p ->> 'orden', ''), '[^0-9-]', '', 'g'), '')::int, x.orden), updated_at = now()
    where x.id = iid and x.negocio = n returning * into i;
    if i.id is null then raise exception 'Ítem no encontrado'; end if;
  end if;
  return public.cfx_arr_item_json(i);
end $$;

-- Dueño: borrar un ítem. Si ya tiene arriendos (historial), se desactiva: nada se pierde.
create or replace function public.cfx_arriendo_item_borrar(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid;
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño puede borrar un ítem'; end if;
  n := (y ->> 'negocio')::uuid;
  if exists (select 1 from public.cfx_arriendos where item_id = p_id and negocio = n) then
    update public.cfx_arr_items set activo = false, updated_at = now() where id = p_id and negocio = n;
    return 'desactivado';
  end if;
  delete from public.cfx_arr_items where id = p_id and negocio = n;
  return 'borrado';
end $$;

-- Dueño: contrato propio (vacío = el de fábrica) y minutos de gracia antes del recargo.
create or replace function public.cfx_arriendo_conf_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; g int;
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño cambia el contrato'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  g := greatest(0, least(1440, coalesce(nullif(regexp_replace(coalesce(p ->> 'gracia', ''), '\D', '', 'g'), '')::int, 60)));
  insert into public.cfx_arr_conf (negocio, contrato, gracia) values (n, coalesce(left(regexp_replace(coalesce(p ->> 'contrato', ''), '[<>]', '', 'g'), 4000), ''), g)
  on conflict (negocio) do update set contrato = excluded.contrato, gracia = excluded.gracia, updated_at = now();
  return jsonb_build_object('contrato', coalesce(nullif(left(regexp_replace(coalesce(p ->> 'contrato', ''), '[<>]', '', 'g'), 4000), ''), public._cfx_arr_contrato_base()), 'gracia', g);
end $$;

-- Cotizar + ¿está libre? (equipo; y la página pública si el ítem es público).
create or replace function public.cfx_arriendo_cotizar(p_item uuid, p_desde text, p_hasta text, p_menos uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare i public.cfx_arr_items; d timestamptz := public._cfx_arr_ts(p_desde); h timestamptz := public._cfx_arr_ts(p_hasta); y jsonb := public._cfx_loc_yo();
begin
  select * into i from public.cfx_arr_items where id = p_item and activo;
  if i.id is null or not public._cfx_loc_mod('arriendos', i.negocio) then return null; end if;
  if not ((y ->> 'negocio')::uuid is not distinct from i.negocio and coalesce((y ->> 'staff')::boolean, false)) and not i.publico then return null; end if;
  if d is null or h is null or h <= d then return jsonb_build_object('error', 'Revisa las fechas'); end if;
  return public._cfx_arr_cotizar(i, d, h) || jsonb_build_object('libre', not public._cfx_arr_choca(i.id, d, h, p_menos));
end $$;

-- Equipo: arrendar (sin id → reservado) o corregir uno pedido/reservado.
-- p: {id?, item_id, desde, hasta, nombre, tel, nota, precio? (si no, el de la cotización), cobro?: {monto, medio}, deposito_cobrado?: {monto, medio}}
create or replace function public.cfx_arriendo_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; i public.cfx_arr_items; a public.cfx_arriendos; aid uuid; d timestamptz; h timestamptz; q jsonb; c text; t text;
  pr int; mc int; md int; ctr text;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  if not public._cfx_loc_mod('arriendos', n) then raise exception '📅 Arriendos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  select * into i from public.cfx_arr_items where id = nullif(p ->> 'item_id', '')::uuid and negocio = n;
  if i.id is null then raise exception 'Elige qué se arrienda'; end if;
  d := public._cfx_arr_ts(p ->> 'desde'); h := public._cfx_arr_ts(p ->> 'hasta');
  if d is null or h is null or h <= d then raise exception 'Revisa las fechas: "hasta" debe ser después de "desde"'; end if;
  if h - d > interval '400 days' then raise exception 'Un arriendo puede durar hasta 400 días'; end if;
  aid := nullif(p ->> 'id', '')::uuid;
  perform 1 from public.cfx_arr_items where id = i.id for update;  -- uno a la vez por ítem: sin choques
  if public._cfx_arr_choca(i.id, d, h, aid) then raise exception '📅 % ya está arrendado en esas fechas', i.nombre; end if;
  q := public._cfx_arr_cotizar(i, d, h);
  pr := case when coalesce(p ->> 'precio', '') ~ '^\s*[0-9]{1,9}\s*$' then (p ->> 'precio')::int else (q ->> 'precio')::int end;
  t := coalesce(public._cfx_loc_txt(regexp_replace(coalesce(p ->> 'tel', p ->> 'telefono', ''), '[^0-9+ ]', '', 'g'), 30), '');
  if aid is null then
    if coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), '') !~ '..' then raise exception 'Escribe el nombre del cliente'; end if;
    if (select count(*) from public.cfx_arriendos where negocio = n) >= 50000 then raise exception 'Llegaste al máximo de arriendos'; end if;
    select coalesce(nullif(contrato, ''), public._cfx_arr_contrato_base()) into ctr from public.cfx_arr_conf where negocio = n;
    loop
      c := 'AR' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
      exit when not exists (select 1 from public.cfx_arriendos where codigo = c);
    end loop;
    insert into public.cfx_arriendos (negocio, item_id, codigo, estado, origen, cliente_uid, nombre, telefono, desde, hasta, unidades, precio, deposito, contrato, nota, historial, creado_por)
    values (n, i.id, c, 'reservado', 'local', nullif(p ->> 'cliente_uid', '')::uuid, public._cfx_loc_txt(p ->> 'nombre', 80), t, d, h, (q ->> 'unidades')::int, pr,
      coalesce(nullif(regexp_replace(coalesce(p ->> 'deposito', ''), '\D', '', 'g'), '')::int, i.deposito),
      coalesce(ctr, public._cfx_arr_contrato_base()), coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''), public._cfx_arr_hito('reservado'), auth.uid())
    returning * into a;
  else
    select * into a from public.cfx_arriendos where id = aid and negocio = n for update;
    if a.id is null then raise exception 'Arriendo no encontrado'; end if;
    if a.estado not in ('pedido', 'reservado') then raise exception 'Solo se corrige antes de entregarlo'; end if;
    update public.cfx_arriendos set item_id = i.id, desde = d, hasta = h, unidades = (q ->> 'unidades')::int, precio = pr,
      nombre = coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), nombre), telefono = t,
      deposito = coalesce(nullif(regexp_replace(coalesce(p ->> 'deposito', ''), '\D', '', 'g'), '')::int, deposito),
      nota = coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''), historial = historial || public._cfx_arr_hito('corregido'), updated_at = now()
    where id = a.id returning * into a;
  end if;
  mc := coalesce(nullif(regexp_replace(coalesce(p -> 'cobro' ->> 'monto', ''), '\D', '', 'g'), '')::int, 0);
  if mc > 0 then
    update public.cfx_arriendos set pagado = pagado + mc, historial = historial || public._cfx_arr_hito('cobro', mc::text) where id = a.id returning * into a;
    perform public._cfx_arr_caja(a.id, mc, p -> 'cobro' ->> 'medio', 'arriendo');
  end if;
  md := coalesce(nullif(regexp_replace(coalesce(p -> 'deposito_cobrado' ->> 'monto', ''), '\D', '', 'g'), '')::int, 0);
  if md > 0 and a.deposito_est = '' then
    update public.cfx_arriendos set deposito = md, deposito_est = 'cobrado', historial = historial || public._cfx_arr_hito('deposito', md::text) where id = a.id returning * into a;
    perform public._cfx_arr_caja(a.id, md, p -> 'deposito_cobrado' ->> 'medio', 'deposito');
  end if;
  return public.cfx_arriendo_json(a);
end $$;

-- Equipo: cobrar (tipo arriendo = el saldo · deposito = el depósito en garantía · recargo).
create or replace function public.cfx_arriendo_cobrar(p_id uuid, p_monto int, p_medio text, p_tipo text default 'arriendo') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); a public.cfx_arriendos;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if coalesce(p_monto, 0) <= 0 or p_monto > 999999999 then raise exception 'Escribe el monto'; end if;
  if p_tipo not in ('arriendo', 'deposito', 'recargo') then raise exception 'Cobro no válido'; end if;
  select * into a from public.cfx_arriendos where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if a.id is null then raise exception 'Arriendo no encontrado'; end if;
  if a.estado = 'anulado' then raise exception 'El arriendo está anulado'; end if;
  if p_tipo = 'deposito' then
    if a.deposito_est <> '' then raise exception 'El depósito ya se cobró'; end if;
    update public.cfx_arriendos set deposito = p_monto, deposito_est = 'cobrado', historial = historial || public._cfx_arr_hito('deposito', p_monto::text), updated_at = now()
    where id = a.id returning * into a;
  else
    update public.cfx_arriendos set pagado = pagado + p_monto, historial = historial || public._cfx_arr_hito('cobro', p_monto::text), updated_at = now()
    where id = a.id returning * into a;
  end if;
  perform public._cfx_arr_caja(a.id, p_monto, p_medio, p_tipo);
  return public.cfx_arriendo_json(a);
end $$;

-- Equipo: mover el estado.
--   reservado (confirma un pedido; avisa al cliente) · entregado (p: {fotos, nota}) · anulado (solo dueño; devuelve el depósito si se cobró)
--   devuelto (p: {fotos, nota, recargo? (si no, el calculado), devolver? (cuánto del depósito se devuelve; si no, todo), medio})
create or replace function public.cfx_arriendo_estado(p_id uuid, p_estado text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); a public.cfx_arriendos; i public.cfx_arr_items; g int; tarde int; rc int; dv int;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  p := coalesce(p, '{}');
  select * into a from public.cfx_arriendos where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if a.id is null then raise exception 'Arriendo no encontrado'; end if;
  if not public._cfx_loc_mod('arriendos', a.negocio) then raise exception '📅 Arriendos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  select * into i from public.cfx_arr_items where id = a.item_id;
  if p_estado = 'reservado' then
    if a.estado <> 'pedido' then raise exception 'Solo se confirma un pedido'; end if;
    update public.cfx_arriendos set estado = 'reservado', historial = historial || public._cfx_arr_hito('reservado'), updated_at = now() where id = a.id returning * into a;
    perform public._cfx_arr_avisar(a, 'confirmado');
  elsif p_estado = 'entregado' then
    if a.estado not in ('pedido', 'reservado') then raise exception 'Este arriendo ya se entregó'; end if;
    update public.cfx_arriendos set estado = 'entregado', entregado_at = now(), fotos_entrega = public._cfx_arr_fotos(p -> 'fotos'),
      nota = coalesce(public._cfx_loc_txt(p ->> 'nota', 300), nota), historial = historial || public._cfx_arr_hito('entregado'), updated_at = now()
    where id = a.id returning * into a;
  elsif p_estado = 'devuelto' then
    if a.estado <> 'entregado' then raise exception 'Primero márcalo como entregado'; end if;
    select coalesce((select gracia from public.cfx_arr_conf where negocio = a.negocio), 60) into g;
    tarde := case when now() > a.hasta + make_interval(mins => g) then public._cfx_arr_unidades(i.unidad, a.hasta + make_interval(mins => g), now()) else 0 end;
    rc := case when coalesce(p ->> 'recargo', '') ~ '^\s*[0-9]{1,8}\s*$' then (p ->> 'recargo')::int else least(tarde::bigint * i.recargo, 99999999)::int end;
    dv := case when a.deposito_est <> 'cobrado' then 0 when coalesce(p ->> 'devolver', '') ~ '^\s*[0-9]{1,8}\s*$' then least((p ->> 'devolver')::int, a.deposito) else a.deposito end;
    update public.cfx_arriendos set estado = 'devuelto', devuelto_at = now(), fotos_vuelta = public._cfx_arr_fotos(p -> 'fotos'), recargo = rc,
      nota_vuelta = coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''), deposito_dev = dv,
      deposito_est = case when a.deposito_est = 'cobrado' then case when dv >= a.deposito then 'devuelto' else 'retenido' end else a.deposito_est end,
      historial = historial || public._cfx_arr_hito('devuelto', case when rc > 0 then 'recargo ' || rc else '' end), updated_at = now()
    where id = a.id returning * into a;
    if dv > 0 then perform public._cfx_arr_caja(a.id, dv, p ->> 'medio', 'devolucion'); end if;
  elsif p_estado = 'anulado' then
    if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño puede anular un arriendo'; end if;
    if a.estado not in ('pedido', 'reservado') then raise exception 'Un arriendo entregado se cierra con "Recibir"'; end if;
    dv := case when a.deposito_est = 'cobrado' then a.deposito else 0 end;
    update public.cfx_arriendos set estado = 'anulado', deposito_dev = dv, deposito_est = case when dv > 0 then 'devuelto' else deposito_est end,
      nota_vuelta = coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''), historial = historial || public._cfx_arr_hito('anulado'), updated_at = now()
    where id = a.id returning * into a;
    if dv > 0 then perform public._cfx_arr_caja(a.id, dv, p ->> 'medio', 'devolucion'); end if;
  else
    raise exception 'Estado no válido';
  end if;
  return public.cfx_arriendo_json(a);
end $$;

-- Firmar el contrato con el dedo (el cliente desde su link, o en el teléfono del negocio). Una sola vez.
create or replace function public.cfx_arriendo_firmar(p_token text, p_firma text, p_nombre text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.cfx_arriendos;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return jsonb_build_object('ok', false, 'error', 'Arriendo no encontrado'); end if;
  if coalesce(p_firma, '') !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or char_length(p_firma) > 200000 or char_length(p_firma) < 200 then
    return jsonb_build_object('ok', false, 'error', 'Firma con el dedo en el recuadro'); end if;
  if coalesce(public._cfx_loc_txt(p_nombre, 80), '') !~ '..' then return jsonb_build_object('ok', false, 'error', 'Escribe tu nombre'); end if;
  select * into a from public.cfx_arriendos where token = p_token for update;
  if a.id is null or a.estado in ('anulado', 'devuelto') then return jsonb_build_object('ok', false, 'error', 'Este arriendo ya no está activo'); end if;
  if a.firmado_at is not null then return jsonb_build_object('ok', false, 'error', 'El contrato ya está firmado'); end if;
  update public.cfx_arriendos set firma = p_firma, firma_nombre = public._cfx_loc_txt(p_nombre, 80), firmado_at = now(),
    historial = historial || public._cfx_arr_hito('firmado'), updated_at = now() where id = a.id;
  return jsonb_build_object('ok', true);
end $$;

-- Pública: catálogo del local con la ocupación de los próximos 120 días (sin nombres ni teléfonos). null = no arrienda.
create or replace function public.cfx_arriendos_publico(p_llave text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public._cfx_loc_llave(p_llave);
begin
  if n is null or not public._cfx_loc_mod('arriendos', n) then return null; end if;
  if not exists (select 1 from public.cfx_arr_items where negocio = n and activo and publico) then return null; end if;
  return jsonb_build_object('negocio', public._cfx_loc_nombre(n),
    'contrato', coalesce((select nullif(contrato, '') from public.cfx_arr_conf where negocio = n), public._cfx_arr_contrato_base()),
    'items', (select coalesce(jsonb_agg(public.cfx_arr_item_json(i) - 'publico' - 'activo' - 'orden' order by i.orden, i.nombre), '[]')
              from public.cfx_arr_items i where i.negocio = n and i.activo and i.publico),
    'ocupado', (select coalesce(jsonb_agg(jsonb_build_object('item', a.item_id, 'desde', public._cfx_arr_loc(a.desde),
                  'hasta', public._cfx_arr_loc(case when a.estado = 'entregado' then greatest(a.hasta, now()) else a.hasta end)) order by a.desde), '[]')
                from public.cfx_arriendos a join public.cfx_arr_items i on i.id = a.item_id and i.publico and i.activo
                where a.negocio = n and a.estado in ('pedido', 'reservado', 'entregado') and a.hasta > now() - interval '1 day' and a.desde < now() + interval '120 days'));
end $$;

-- Pública: pedir un arriendo con el contrato firmado. Sin cuenta exige la verificación humana (si el CM la activó) + topes por día.
-- p: {item_id, desde, hasta, nombre, tel, nota, firma}. Devuelve {codigo, token} (token = su link).
create or replace function public.cfx_arriendo_pedir(p_llave text, p jsonb, p_humano text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n uuid := public._cfx_loc_llave(p_llave); i public.cfx_arr_items; a public.cfx_arriendos; d timestamptz; h timestamptz; q jsonb; c text; t text; ctr text;
begin
  if n is null or not public._cfx_loc_mod('arriendos', n) then raise exception 'Este negocio no recibe arriendos'; end if;
  if auth.uid() is null and not public.cfx_humano_ok(p_humano) then raise exception 'Confirma que no eres un robot'; end if;
  p := coalesce(p, '{}');
  select * into i from public.cfx_arr_items where id = nullif(p ->> 'item_id', '')::uuid and negocio = n and activo and publico;
  if i.id is null then raise exception 'Elige qué quieres arrendar'; end if;
  d := public._cfx_arr_ts(p ->> 'desde'); h := public._cfx_arr_ts(p ->> 'hasta');
  if d is null or h is null or h <= d then raise exception 'Revisa las fechas'; end if;
  if d < now() - interval '1 hour' then raise exception 'Elige una fecha desde hoy en adelante'; end if;
  if h - d > interval '400 days' or d > now() + interval '1 year' then raise exception 'Elige fechas más cercanas'; end if;
  t := public._cfx_loc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+]', '', 'g'), 20);
  if coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), '') !~ '..' then raise exception 'Escribe tu nombre'; end if;
  if coalesce(t, '') !~ '^\+?[0-9]{8,15}$' then raise exception 'Escribe tu WhatsApp (para confirmarte)'; end if;
  if coalesce(p ->> 'firma', '') !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or char_length(p ->> 'firma') > 200000 or char_length(p ->> 'firma') < 200 then
    raise exception 'Firma el contrato con el dedo'; end if;
  if (select count(*) from public.cfx_arriendos where negocio = n and origen = 'publico' and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Este negocio recibió muchos pedidos hoy: escríbele directo'; end if;
  if (select count(*) from public.cfx_arriendos where negocio = n and telefono = t and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Ya enviaste 3 pedidos hoy'; end if;
  perform 1 from public.cfx_arr_items where id = i.id for update;
  if public._cfx_arr_choca(i.id, d, h, null) then raise exception '📅 Ya está arrendado en esas fechas: elige otras'; end if;
  q := public._cfx_arr_cotizar(i, d, h);
  select coalesce(nullif(contrato, ''), public._cfx_arr_contrato_base()) into ctr from public.cfx_arr_conf where negocio = n;
  loop
    c := 'AR' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.cfx_arriendos where codigo = c);
  end loop;
  insert into public.cfx_arriendos (negocio, item_id, codigo, estado, origen, cliente_uid, nombre, telefono, desde, hasta, unidades, precio, deposito, contrato,
    firma, firma_nombre, firmado_at, nota, historial)
  values (n, i.id, c, 'pedido', 'publico', auth.uid(), public._cfx_loc_txt(p ->> 'nombre', 80), t, d, h, (q ->> 'unidades')::int, (q ->> 'precio')::int, i.deposito,
    coalesce(ctr, public._cfx_arr_contrato_base()), p ->> 'firma', public._cfx_loc_txt(p ->> 'nombre', 80), now(), coalesce(public._cfx_loc_txt(p ->> 'nota', 300), ''),
    public._cfx_arr_hito('pedido') || public._cfx_arr_hito('firmado'))
  returning * into a;
  perform public._cfx_arr_avisar(a, 'pedido');
  return jsonb_build_object('codigo', a.codigo, 'token', a.token);
end $$;

-- Pública: el cliente ve su arriendo con su link (sin teléfono, notas internas ni la imagen de la firma).
create or replace function public.cfx_arriendo_ver(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare a public.cfx_arriendos;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into a from public.cfx_arriendos where token = p_token;
  if a.id is null then return null; end if;
  return public.cfx_arriendo_json(a, false) || jsonb_build_object('negocio', public._cfx_loc_nombre(a.negocio),
    'recargo_u', (select recargo from public.cfx_arr_items where id = a.item_id));
end $$;

-- Cron (cada 15 min): arriendos entregados que pasaron su hora + gracia → aviso al negocio y al cliente, UNA vez.
create or replace function public.cfx_arriendo_revisar() returns int
language plpgsql security definer set search_path = '' as $$
declare a public.cfx_arriendos; k int := 0;
begin
  for a in select x.* from public.cfx_arriendos x left join public.cfx_arr_conf c on c.negocio = x.negocio
           where x.estado = 'entregado' and x.atraso_aviso_at is null and x.hasta + make_interval(mins => coalesce(c.gracia, 60)) < now() limit 200 loop
    update public.cfx_arriendos set atraso_aviso_at = now(), historial = historial || public._cfx_arr_hito('atraso') where id = a.id;
    perform public._cfx_arr_avisar(a, 'atraso');
    k := k + 1;
  end loop;
  return k;
end $$;
revoke all on function public.cfx_arriendo_revisar() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-arriendos';
  perform cron.schedule('cfx-arriendos', '*/15 * * * *', 'select public.cfx_arriendo_revisar()');
exception when others then
  raise notice 'Aviso de arriendos atrasados no programado (%).', sqlerrm;
end $$;

revoke all on function public._cfx_arr_contrato_base(), public._cfx_arr_ts(text), public._cfx_arr_loc(timestamptz), public._cfx_arr_unidades(text, timestamptz, timestamptz),
  public._cfx_arr_cotizar(public.cfx_arr_items, timestamptz, timestamptz), public._cfx_arr_choca(uuid, timestamptz, timestamptz, uuid), public._cfx_arr_hito(text, text),
  public._cfx_arr_medio(text), public._cfx_arr_fotos(jsonb), public._cfx_arr_caja(uuid, int, text, text), public._cfx_arr_avisar(public.cfx_arriendos, text),
  public.cfx_arr_item_json(public.cfx_arr_items), public.cfx_arriendo_json(public.cfx_arriendos, boolean) from public, anon, authenticated;
revoke all on function public.cfx_arriendo_panel(date), public.cfx_arriendo_item_guardar(jsonb), public.cfx_arriendo_item_borrar(uuid), public.cfx_arriendo_conf_guardar(jsonb),
  public.cfx_arriendo_cotizar(uuid, text, text, uuid), public.cfx_arriendo_guardar(jsonb), public.cfx_arriendo_cobrar(uuid, int, text, text),
  public.cfx_arriendo_estado(uuid, text, jsonb), public.cfx_arriendo_firmar(text, text, text), public.cfx_arriendos_publico(text),
  public.cfx_arriendo_pedir(text, jsonb, text), public.cfx_arriendo_ver(text) from public, anon;
grant execute on function public.cfx_arriendo_panel(date), public.cfx_arriendo_item_guardar(jsonb), public.cfx_arriendo_item_borrar(uuid), public.cfx_arriendo_conf_guardar(jsonb),
  public.cfx_arriendo_guardar(jsonb), public.cfx_arriendo_cobrar(uuid, int, text, text), public.cfx_arriendo_estado(uuid, text, jsonb) to authenticated;
grant execute on function public.cfx_arriendo_cotizar(uuid, text, text, uuid), public.cfx_arriendo_firmar(text, text, text), public.cfx_arriendos_publico(text),
  public.cfx_arriendo_pedir(text, jsonb, text), public.cfx_arriendo_ver(text) to anon, authenticated;
do $$ begin
  if to_regprocedure('public.cfx_arriendos_caja_app(uuid,integer,text,text)') is not null then revoke all on function public.cfx_arriendos_caja_app(uuid, int, text, text) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_arriendos_aviso_app(uuid,text)') is not null then revoke all on function public.cfx_arriendos_aviso_app(uuid, text) from public, anon, authenticated; end if;
end $$;
