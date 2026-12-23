-- ---------------------------------------------------------------------
-- G209 d 🧩 AYUDANTES DEL "LOCAL" (los usan 🛡️ garantías, 📋 ficha técnica y 📏 guía de tallas).
--   Quién llama, qué local es, si tiene el módulo, la llave de su página pública y su nombre. Ganchos opcionales de la app (to_regprocedure):
--     cfx_local_yo_app() → jsonb {negocio uuid, dueno bool, staff bool}   (si no existe: cfx_encargos_yo_app(); si no: cfx_negocio_cuenta)
--     cfx_local_modulo_app(clave text, negocio uuid) → bool              (si no existe: cfx_modulo_de(clave, negocio))
--     cfx_local_llave_app(llave text) → uuid                             (si no existe: cfx_encargos_llave_app(); si no: la llave es el uuid)
--     cfx_local_nombre_app(negocio uuid) → text                          (si no existe: cfx_encargos_nombre_app(); si no: cfx_negocio_nombre_app)
--   Re-ejecutable.
-- ---------------------------------------------------------------------
create or replace function public._cfx_loc_mod(p_clave text, p_negocio uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare r boolean;
begin
  if p_negocio is null then return false; end if;
  if to_regprocedure('public.cfx_local_modulo_app(text,uuid)') is not null then
    begin execute 'select public.cfx_local_modulo_app($1, $2)' into r using p_clave, p_negocio; exception when others then r := false; end;
    return coalesce(r, false);
  end if;
  return coalesce(public.cfx_modulo_de(p_clave, p_negocio), false);
end $$;

-- Quién llama: {negocio, dueno, staff} ({} = nadie del equipo).
create or replace function public._cfx_loc_yo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; n uuid;
begin
  if auth.uid() is null then return '{}'; end if;
  if to_regprocedure('public.cfx_local_yo_app()') is not null then
    execute 'select public.cfx_local_yo_app()' into r;
  elsif to_regprocedure('public.cfx_encargos_yo_app()') is not null then
    execute 'select public.cfx_encargos_yo_app()' into r;
  else
    n := public.cfx_negocio_cuenta(auth.uid());
    if n is not null then r := jsonb_build_object('negocio', n, 'dueno', public.cfx_negocio_dueno(n) = auth.uid(), 'staff', true); end if;
  end if;
  if r is null or r ->> 'negocio' is null then return '{}'; end if;
  return r;
end $$;

-- Página pública: llave (código/slug que ya va en el link del local) → negocio.
create or replace function public._cfx_loc_llave(p_llave text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare n uuid;
begin
  if coalesce(p_llave, '') = '' or length(p_llave) > 80 then return null; end if;
  if to_regprocedure('public.cfx_local_llave_app(text)') is not null then
    begin execute 'select public.cfx_local_llave_app($1)' into n using p_llave; exception when others then n := null; end;
  elsif to_regprocedure('public.cfx_encargos_llave_app(text)') is not null then
    begin execute 'select public.cfx_encargos_llave_app($1)' into n using p_llave; exception when others then n := null; end;
  end if;
  if n is not null then return n; end if;
  if p_llave ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return p_llave::uuid; end if;
  return null;
end $$;

create or replace function public._cfx_loc_nombre(p_negocio uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare nom text;
begin
  if p_negocio is null then return null; end if;
  if to_regprocedure('public.cfx_local_nombre_app(uuid)') is not null then
    begin execute 'select public.cfx_local_nombre_app($1)' into nom using p_negocio; exception when others then nom := null; end;
  elsif to_regprocedure('public.cfx_encargos_nombre_app(uuid)') is not null then
    begin execute 'select public.cfx_encargos_nombre_app($1)' into nom using p_negocio; exception when others then nom := null; end;
  elsif to_regprocedure('public.cfx_negocio_nombre_app(uuid)') is not null then
    begin execute 'select public.cfx_negocio_nombre_app($1)' into nom using p_negocio; exception when others then nom := null; end;
  end if;
  return nom;
end $$;

create or replace function public._cfx_loc_txt(p text, p_max int) returns text
language sql immutable set search_path = '' as $$ select left(nullif(trim(regexp_replace(coalesce(p, ''), '[<>]', '', 'g')), ''), p_max) $$;

-- G211 p5 📲 Aviso al CLIENTE por el canal de la app (lo usan 📦 encargos, 🛡️ garantías, 💬 ofertas y 📅 arriendos cuando no hay gancho propio del módulo).
--   Gancho de la app: cfx_aviso_cliente_app(negocio uuid, cuenta uuid, tel text, titulo text, cuerpo text, ref text) → bool (true = avisado)
--     cuenta = cliente_uid (puede venir null: el cliente no se registró) · tel = el que dejó · ref = 'encargo=<token>' | 'garantia=…' | 'oferta=…' | 'arriendo=…'
--     La app busca su cuenta por teléfono (o su ficha del portal, Billetera) y avisa con el link a su página. Sin gancho: cfx_avisar a su cuenta (si tiene).
create or replace function public._cfx_loc_aviso(p_negocio uuid, p_cuenta uuid, p_tel text, p_titulo text, p_cuerpo text, p_ref text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean := false;
begin
  if to_regprocedure('public.cfx_aviso_cliente_app(uuid,uuid,text,text,text,text)') is not null then
    begin execute 'select public.cfx_aviso_cliente_app($1, $2, $3, $4, $5, $6)' into ok using p_negocio, p_cuenta, nullif(trim(coalesce(p_tel, '')), ''), p_titulo, p_cuerpo, p_ref;
    exception when others then ok := false; end;
    if coalesce(ok, false) then return true; end if;
  end if;
  if p_cuenta is null or to_regprocedure('public.cfx_avisar(uuid,text,text)') is null then return false; end if;
  begin perform public.cfx_avisar(p_cuenta, p_titulo, p_cuerpo); return true; exception when others then return false; end;
end $$;

-- Teléfono → 9 dígitos finales (para buscar la cuenta del cliente; '' si no alcanza).
create or replace function public._cfx_loc_tel9(p text) returns text
language sql immutable set search_path = '' as $$ select case when length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) >= 8 then right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9) else '' end $$;

revoke all on function public._cfx_loc_mod(text, uuid), public._cfx_loc_yo(), public._cfx_loc_llave(text), public._cfx_loc_nombre(uuid), public._cfx_loc_txt(text, int),
  public._cfx_loc_aviso(uuid, uuid, text, text, text, text), public._cfx_loc_tel9(text) from public, anon, authenticated;
do $$ begin
  if to_regprocedure('public.cfx_local_yo_app()') is not null then revoke all on function public.cfx_local_yo_app() from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_local_modulo_app(text,uuid)') is not null then revoke all on function public.cfx_local_modulo_app(text, uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_local_llave_app(text)') is not null then revoke all on function public.cfx_local_llave_app(text) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_local_nombre_app(uuid)') is not null then revoke all on function public.cfx_local_nombre_app(uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_aviso_cliente_app(uuid,uuid,text,text,text,text)') is not null then revoke all on function public.cfx_aviso_cliente_app(uuid, uuid, text, text, text, text) from public, anon, authenticated; end if;
end $$;

-- ---------------------------------------------------------------------
-- G209 d 🛡️ GARANTÍAS (módulo 'garantias', categoría clientes · UI: nucleo/garantias.js = CFX_GARANTIAS).
--   De cualquier venta o servicio: qué cubre (trabajo · repuestos · todo · producto · servicio · bici), meses, desde → vence sola.
--   El cliente la ve con su link (token, sin cuenta) y la "usa" en 1 toque (reclamo) → el negocio responde: resuelto / rechazado.
--   ref_tipo/ref_id = de dónde viene (reserva, orden, venta, usada…; opcional) → cfx_garantia_de(tipo, id) para la pantalla de esa orden.
--   Ganchos opcionales de la app (to_regprocedure):
--     cfx_garantias_reclamo_app(id uuid) → bool          (avisar al negocio que usaron una garantía; si no: cfx_avisar al dueño)
--     cfx_garantias_aviso_app(id uuid, estado text) → bool (avisar al cliente la respuesta; si no: _cfx_loc_aviso → cfx_aviso_cliente_app o cfx_avisar a su cuenta)
--   BiciTaller (antes tabla propia public.garantias) copia sus filas aquí con el mismo id y token: los links viejos siguen sirviendo.
--   Re-ejecutable.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_garantias (
  id           uuid primary key default gen_random_uuid(),
  negocio      uuid not null,
  ref_tipo     text not null default '' check (char_length(ref_tipo) <= 20),
  ref_id       text check (ref_id is null or char_length(ref_id) <= 64),
  cliente_uid  uuid,
  nombre       text not null default '' check (char_length(nombre) <= 80),
  telefono     text not null default '' check (char_length(telefono) <= 30),
  tel_norm     text not null default '',
  que          text not null default '' check (char_length(que) <= 120),
  cubre        text not null default 'trabajo' check (cubre in ('trabajo', 'repuestos', 'todo', 'bici', 'producto', 'servicio')),
  detalle      text not null default '' check (char_length(detalle) <= 300),
  meses        int  not null default 3 check (meses between 1 and 36),
  desde        date not null default current_date,
  hasta        date not null default current_date,
  token        text not null unique default replace(gen_random_uuid()::text, '-', ''),
  reclamo      text not null default '' check (reclamo in ('', 'abierto', 'resuelto', 'rechazado')),
  reclamo_nota text not null default '' check (char_length(reclamo_nota) <= 300),
  reclamo_at   timestamptz,
  respuesta    text not null default '' check (char_length(respuesta) <= 300),
  resuelto_at  timestamptz,
  creado_por   uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index if not exists cfx_garantias_ref_idx on public.cfx_garantias (negocio, ref_tipo, ref_id) where ref_id is not null;
create index if not exists cfx_garantias_neg_idx on public.cfx_garantias (negocio, hasta);
create index if not exists cfx_garantias_uid_idx on public.cfx_garantias (cliente_uid) where cliente_uid is not null;
alter table public.cfx_garantias enable row level security;
revoke all on public.cfx_garantias from anon, authenticated;

create or replace function public._cfx_gar_tel(p text) returns text
language sql immutable set search_path = '' as $$ select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9) $$;

-- privado = panel del negocio (con teléfono); false = lo que ve el cliente en su link.
create or replace function public.cfx_garantia_json(g public.cfx_garantias, p_privado boolean default true) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('que', g.que, 'cubre', g.cubre, 'detalle', g.detalle, 'meses', g.meses, 'desde', g.desde, 'hasta', g.hasta,
    'dias', g.hasta - (now() at time zone 'America/Santiago')::date, 'reclamo', g.reclamo, 'reclamo_nota', g.reclamo_nota, 'reclamo_at', g.reclamo_at, 'respuesta', g.respuesta,
    'resuelto_at', g.resuelto_at, 'nombre', case when p_privado then g.nombre else split_part(g.nombre, ' ', 1) end)
  || case when p_privado then jsonb_build_object('id', g.id, 'ref_tipo', g.ref_tipo, 'ref_id', g.ref_id, 'telefono', g.telefono, 'token', g.token,
       'con_cuenta', g.cliente_uid is not null, 'created_at', g.created_at) else '{}'::jsonb end
$$;

-- Equipo: lista (reclamos abiertos primero, luego las que vencen antes) + cuántas vigentes / por vencer (30 días) / reclamos.
create or replace function public.cfx_garantia_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('garantias', n) then return jsonb_build_object('activo', false, 'lista', '[]'::jsonb); end if;
  return jsonb_build_object('activo', true, 'dueno', coalesce((y ->> 'dueno')::boolean, false),
    'cuenta', (select jsonb_build_object('vigentes', count(*) filter (where hasta >= (now() at time zone 'America/Santiago')::date), 'vencen', count(*) filter (where hasta between (now() at time zone 'America/Santiago')::date and (now() at time zone 'America/Santiago')::date + 30),
                 'reclamos', count(*) filter (where reclamo = 'abierto')) from public.cfx_garantias where negocio = n),
    'lista', (select coalesce(jsonb_agg(public.cfx_garantia_json(g) order by (g.reclamo = 'abierto') desc, (g.hasta < (now() at time zone 'America/Santiago')::date), g.hasta), '[]')
              from (select * from public.cfx_garantias where negocio = n order by (reclamo = 'abierto') desc, created_at desc limit 500) g));
end $$;

-- Equipo: la garantía de una orden/venta (null si no tiene).
create or replace function public.cfx_garantia_de(p_tipo text, p_ref text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); g public.cfx_garantias;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  select * into g from public.cfx_garantias where negocio = (y ->> 'negocio')::uuid and ref_tipo = coalesce(p_tipo, '') and ref_id = p_ref;
  if g.id is null then return null; end if;
  return public.cfx_garantia_json(g);
end $$;

-- Equipo: dar (p.id vacío) o corregir (p.id) una garantía. p: {id?, ref_tipo?, ref_id?, cliente_uid?, nombre, tel, que, cubre, detalle, meses, desde?}
-- Con ref_tipo+ref_id que ya tiene garantía → la corrige (una por orden/venta).
create or replace function public.cfx_garantia_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; g public.cfx_garantias; gid uuid; m int; cu text; d date; tel text; rt text; ri text;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  if not public._cfx_loc_mod('garantias', n) then raise exception '🛡️ Garantías es un módulo 🧩: actívalo en Más → Módulos'; end if;
  m := coalesce(nullif(regexp_replace(coalesce(p ->> 'meses', ''), '\D', '', 'g'), '')::int, 3);
  if m < 1 or m > 36 then raise exception 'La garantía va de 1 a 36 meses'; end if;
  cu := coalesce(nullif(p ->> 'cubre', ''), 'trabajo');
  if cu not in ('trabajo', 'repuestos', 'todo', 'bici', 'producto', 'servicio') then raise exception 'Elige qué cubre la garantía'; end if;
  if coalesce(public._cfx_loc_txt(p ->> 'que', 120), '') !~ '..' then raise exception 'Escribe qué cubre (el producto, la bici, el trabajo…)'; end if;
  rt := coalesce(public._cfx_loc_txt(p ->> 'ref_tipo', 20), ''); ri := public._cfx_loc_txt(p ->> 'ref_id', 64);
  tel := coalesce(public._cfx_loc_txt(regexp_replace(coalesce(p ->> 'tel', p ->> 'telefono', ''), '[^0-9+ ]', '', 'g'), 30), '');
  gid := nullif(p ->> 'id', '')::uuid;
  if gid is null and ri is not null then select id into gid from public.cfx_garantias where negocio = n and ref_tipo = rt and ref_id = ri; end if;
  d := nullif(p ->> 'desde', '')::date;
  if gid is null then
    if (select count(*) from public.cfx_garantias where negocio = n) >= 20000 then raise exception 'Llegaste al máximo de 20.000 garantías'; end if;
    d := coalesce(d, (now() at time zone 'America/Santiago')::date);
    insert into public.cfx_garantias (negocio, ref_tipo, ref_id, cliente_uid, nombre, telefono, tel_norm, que, cubre, detalle, meses, desde, hasta, creado_por)
    values (n, rt, ri, nullif(p ->> 'cliente_uid', '')::uuid, coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), ''), tel, public._cfx_gar_tel(tel),
      public._cfx_loc_txt(p ->> 'que', 120), cu, coalesce(public._cfx_loc_txt(p ->> 'detalle', 300), ''), m, d, (d + make_interval(months => m))::date, auth.uid())
    returning * into g;
  else
    update public.cfx_garantias x set nombre = coalesce(public._cfx_loc_txt(p ->> 'nombre', 80), x.nombre), telefono = tel, tel_norm = public._cfx_gar_tel(tel),
      que = public._cfx_loc_txt(p ->> 'que', 120), cubre = cu, detalle = coalesce(public._cfx_loc_txt(p ->> 'detalle', 300), ''), meses = m,
      desde = coalesce(d, x.desde), hasta = (coalesce(d, x.desde) + make_interval(months => m))::date, updated_at = now()
    where x.id = gid and x.negocio = n returning * into g;
    if g.id is null then raise exception 'Garantía no encontrada'; end if;
  end if;
  return public.cfx_garantia_json(g);
end $$;

-- Dueño: borrar (el link del cliente deja de funcionar).
create or replace function public.cfx_garantia_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo();
begin
  if not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño puede borrar una garantía'; end if;
  delete from public.cfx_garantias where id = p_id and negocio = (y ->> 'negocio')::uuid;
end $$;

-- Equipo: responder el reclamo (resuelto = la arreglaste · rechazado = no lo cubre). Avisa al cliente.
create or replace function public.cfx_garantia_resolver(p_id uuid, p_estado text, p_resp text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); g public.cfx_garantias; ok boolean := false; nom text;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if not public._cfx_loc_mod('garantias', (y ->> 'negocio')::uuid) then raise exception '🛡️ Garantías es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if p_estado not in ('resuelto', 'rechazado') then raise exception 'Estado no válido'; end if;
  select * into g from public.cfx_garantias where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if g.id is null then raise exception 'Garantía no encontrada'; end if;
  if g.reclamo <> 'abierto' then raise exception 'Esta garantía no tiene un reclamo abierto'; end if;
  update public.cfx_garantias set reclamo = p_estado, respuesta = coalesce(public._cfx_loc_txt(p_resp, 300), ''), resuelto_at = now(), updated_at = now()
  where id = g.id returning * into g;
  if to_regprocedure('public.cfx_garantias_aviso_app(uuid,text)') is not null then
    begin execute 'select public.cfx_garantias_aviso_app($1, $2)' into ok using g.id, p_estado; exception when others then ok := false; end;
  end if;
  if not coalesce(ok, false) then  -- G211 p5: canal de la app (cuenta o teléfono) o cfx_avisar a su cuenta
    nom := public._cfx_loc_nombre(g.negocio);
    perform public._cfx_loc_aviso(g.negocio, g.cliente_uid, g.telefono, case when p_estado = 'resuelto' then '🛡️ Garantía: listo' else '🛡️ Garantía: respuesta' end,
      coalesce(nom || ' · ', '') || coalesce(nullif(g.respuesta, ''), case when p_estado = 'resuelto' then 'Tu reclamo quedó resuelto' else 'Tu reclamo no lo cubre la garantía' end),
      'garantia=' || g.token);
  end if;
  return public.cfx_garantia_json(g);
end $$;

-- Pública: la garantía del link del cliente (sin teléfono).
create or replace function public.cfx_garantia_ver(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g public.cfx_garantias;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{20,40}$' then return null; end if;
  select * into g from public.cfx_garantias where token = p_token;
  if g.id is null or not public._cfx_loc_mod('garantias', g.negocio) then return null; end if;
  return public.cfx_garantia_json(g, false) || jsonb_build_object('negocio', public._cfx_loc_nombre(g.negocio));
end $$;

-- Pública: el cliente "usa" su garantía (vigente y sin otro reclamo abierto) → aviso al negocio.
create or replace function public.cfx_garantia_reclamar(p_token text, p_nota text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g public.cfx_garantias; nt text := coalesce(public._cfx_loc_txt(p_nota, 300), ''); ok boolean := false;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{20,40}$' then return jsonb_build_object('ok', false, 'error', 'Garantía no encontrada'); end if;
  select * into g from public.cfx_garantias where token = p_token for update;
  if g.id is null then return jsonb_build_object('ok', false, 'error', 'Garantía no encontrada'); end if;
  if not public._cfx_loc_mod('garantias', g.negocio) then return jsonb_build_object('ok', false, 'error', 'El negocio ya no tiene las garantías activas'); end if;
  if g.hasta < (now() at time zone 'America/Santiago')::date then return jsonb_build_object('ok', false, 'error', 'Esta garantía ya venció'); end if;
  if g.reclamo = 'abierto' then return jsonb_build_object('ok', false, 'error', 'Ya enviaste un reclamo: el negocio te va a contactar'); end if;
  if char_length(nt) < 3 then return jsonb_build_object('ok', false, 'error', 'Cuéntanos qué pasó'); end if;
  update public.cfx_garantias set reclamo = 'abierto', reclamo_nota = nt, reclamo_at = now(), respuesta = '', resuelto_at = null, updated_at = now() where id = g.id;
  if to_regprocedure('public.cfx_garantias_reclamo_app(uuid)') is not null then
    begin execute 'select public.cfx_garantias_reclamo_app($1)' into ok using g.id; exception when others then ok := false; end;
  end if;
  if not coalesce(ok, false) and to_regprocedure('public.cfx_avisar(uuid,text,text)') is not null and public.cfx_negocio_dueno(g.negocio) is not null then
    begin perform public.cfx_avisar(public.cfx_negocio_dueno(g.negocio), '🛡️ Usaron una garantía', coalesce(nullif(g.nombre, ''), 'Un cliente') || ' · ' || g.que || ' · ' || nt);
    exception when others then null; end;
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._cfx_gar_tel(text), public.cfx_garantia_json(public.cfx_garantias, boolean) from public, anon, authenticated;
revoke all on function public.cfx_garantia_lista(), public.cfx_garantia_de(text, text), public.cfx_garantia_guardar(jsonb), public.cfx_garantia_borrar(uuid),
  public.cfx_garantia_resolver(uuid, text, text), public.cfx_garantia_ver(text), public.cfx_garantia_reclamar(text, text) from public, anon;
grant execute on function public.cfx_garantia_lista(), public.cfx_garantia_de(text, text), public.cfx_garantia_guardar(jsonb), public.cfx_garantia_borrar(uuid),
  public.cfx_garantia_resolver(uuid, text, text) to authenticated;
grant execute on function public.cfx_garantia_ver(text), public.cfx_garantia_reclamar(text, text) to anon, authenticated;
do $$ begin
  if to_regprocedure('public.cfx_garantias_reclamo_app(uuid)') is not null then revoke all on function public.cfx_garantias_reclamo_app(uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_garantias_aviso_app(uuid,text)') is not null then revoke all on function public.cfx_garantias_aviso_app(uuid, text) from public, anon, authenticated; end if;
end $$;
