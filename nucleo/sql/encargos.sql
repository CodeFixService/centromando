-- ---------------------------------------------------------------------
-- G209 c 📦 ENCARGOS CON ABONO (módulo 'encargos', categoría ventas · UI: nucleo/encargos.js = CFX_ENCARGOS).
--   El cliente pide algo que no hay (producto, repuesto, bici…) desde la página pública, o el negocio lo anota.
--   Abono opcional (se cobra con la venta universal CFX_VENTA) → estados: pedido · encargado (al proveedor) · llego · entregado · anulado.
--   Anular devuelve lo abonado · "Llegó" avisa solo al cliente (aviso de la app si tiene cuenta; el panel abre el WhatsApp con su link).
--   El cliente ve su encargo con su link (token) sin cuenta: cfx_encargo_ver.
--   negocio = el "local". Por defecto cfx_negocio_cuenta(cuenta); la app puede decir otro con ganchos opcionales (to_regprocedure):
--     cfx_encargos_yo_app() → jsonb {negocio uuid, dueno bool, staff bool}   (quién llama: el equipo anota y cambia estados; anular = dueño)
--     cfx_encargos_modulo_app(negocio uuid) → bool                           (si el local tiene el módulo; por defecto cfx_modulo_de)
--     cfx_encargos_caja_app(id uuid, monto int, medio text, tipo text) → void (anotar en la caja de la app: tipo abono | saldo | devolucion)
--     cfx_encargos_aviso_app(id uuid) → bool                                 (avisar "llegó" por el canal de la app; true = avisado)
--     cfx_encargos_proveedores_app(negocio uuid) → jsonb ['nombre', …]       (proveedores que ya tiene la app: 📦 stock/proveedores)
--     cfx_encargos_llave_app(llave text) → uuid                              (página pública: código/slug del local → negocio; sin gancho = el uuid)
--     cfx_encargos_nombre_app(negocio uuid) → text                           (nombre del negocio en el link del cliente; si no, cfx_negocio_nombre_app)
--   Re-ejecutable: create … if not exists / create or replace.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_encargos (
  id              uuid primary key default gen_random_uuid(),
  negocio         uuid not null,
  codigo          text not null unique,
  token           text not null unique default replace(gen_random_uuid()::text, '-', ''),
  que             text not null check (char_length(que) between 2 and 200),
  cant            int not null default 1 check (cant between 1 and 999),
  precio          int check (precio is null or precio between 0 and 99999999),
  abono           int not null default 0 check (abono >= 0),
  pagado          int not null default 0 check (pagado >= 0),
  devuelto        int not null default 0 check (devuelto >= 0),
  medio           text,
  cliente_nombre  text not null check (char_length(cliente_nombre) between 2 and 60),
  cliente_tel     text,
  cliente_uid     uuid,
  proveedor       text,
  para            date,
  nota            text,
  estado          text not null default 'pedido' check (estado in ('pedido', 'encargado', 'llego', 'entregado', 'anulado')),
  origen          text not null default 'negocio' check (origen in ('negocio', 'publico')),
  historial       jsonb not null default '[]',
  avisado_at      timestamptz,
  creado_por      uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists cfx_encargos_negocio_idx on public.cfx_encargos (negocio, created_at desc);
create index if not exists cfx_encargos_uid_idx on public.cfx_encargos (cliente_uid) where cliente_uid is not null;
alter table public.cfx_encargos enable row level security;
revoke all on public.cfx_encargos from anon, authenticated;

-- ¿El local tiene el módulo?
create or replace function public._cfx_enc_modulo(p_negocio uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare r boolean;
begin
  if p_negocio is null then return false; end if;
  if to_regprocedure('public.cfx_encargos_modulo_app(uuid)') is not null then
    execute 'select public.cfx_encargos_modulo_app($1)' into r using p_negocio; return coalesce(r, false);
  end if;
  return public.cfx_modulo_de('encargos', p_negocio);
end $$;

-- Quién llama: {negocio, dueno, staff, modulo} ({} = nadie).
create or replace function public._cfx_enc_yo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; n uuid;
begin
  if auth.uid() is null then return '{}'; end if;
  if to_regprocedure('public.cfx_encargos_yo_app()') is not null then
    execute 'select public.cfx_encargos_yo_app()' into r;
  else
    n := public.cfx_negocio_cuenta(auth.uid());
    if n is not null then r := jsonb_build_object('negocio', n, 'dueno', public.cfx_negocio_dueno(n) = auth.uid(), 'staff', true); end if;
  end if;
  if r is null or r ->> 'negocio' is null then return '{}'; end if;
  return r || jsonb_build_object('modulo', public._cfx_enc_modulo((r ->> 'negocio')::uuid));
end $$;

create or replace function public._cfx_enc_txt(p text, p_max int) returns text
language sql immutable set search_path = '' as $$ select left(nullif(trim(regexp_replace(coalesce(p, ''), '[<>]', '', 'g')), ''), p_max) $$;
create or replace function public._cfx_enc_medio(p text) returns text
language sql immutable set search_path = '' as $$ select case when p in ('efectivo', 'tarjeta', 'transferencia') then p else 'efectivo' end $$;
create or replace function public._cfx_enc_hito(p_estado text, p_nota text default null) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('estado', p_estado, 'at', now(), 'nota', left(nullif(trim(coalesce(p_nota, '')), ''), 120))))
$$;

-- privado = el panel del negocio (con teléfono y notas); false = lo que ve el cliente en su link.
create or replace function public.cfx_encargo_json(e public.cfx_encargos, p_privado boolean default true) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', case when p_privado then e.id end, 'codigo', e.codigo, 'que', e.que, 'cant', e.cant, 'precio', e.precio,
    'abono', e.abono - e.devuelto, 'pagado', e.pagado, 'devuelto', e.devuelto,
    'saldo', case when e.precio is null then null else greatest(0, e.precio - (e.abono - e.devuelto) - e.pagado) end,
    'estado', e.estado, 'para', e.para, 'created_at', e.created_at, 'updated_at', e.updated_at,
    'historial', (select coalesce(jsonb_agg(case when p_privado then h else h - 'nota' end), '[]') from jsonb_array_elements(e.historial) h),
    'nombre', case when p_privado then e.cliente_nombre else split_part(e.cliente_nombre, ' ', 1) end)
  || case when p_privado then jsonb_build_object('tel', e.cliente_tel, 'proveedor', e.proveedor, 'nota', e.nota, 'origen', e.origen,
       'token', e.token, 'avisado_at', e.avisado_at, 'con_cuenta', e.cliente_uid is not null, 'medio', e.medio) else '{}'::jsonb end
$$;

create or replace function public._cfx_enc_caja(p_id uuid, p_monto int, p_medio text, p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p_monto, 0) <= 0 then return; end if;
  if to_regprocedure('public.cfx_encargos_caja_app(uuid,integer,text,text)') is not null then
    execute 'select public.cfx_encargos_caja_app($1, $2, $3, $4)' using p_id, p_monto, public._cfx_enc_medio(p_medio), p_tipo;
  end if;
end $$;

-- Equipo: anotar un encargo nuevo (p.id vacío) o corregir uno abierto (p.id). Campos: que, cant, precio, abono, medio, nombre, tel, proveedor, para, nota.
create or replace function public.cfx_encargo_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_enc_yo(); n uuid; e public.cfx_encargos; c text; ab bigint; pr bigint;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if not (y ->> 'modulo')::boolean then raise exception '📦 Encargos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  n := (y ->> 'negocio')::uuid; p := coalesce(p, '{}');
  pr := nullif(regexp_replace(coalesce(p ->> 'precio', ''), '\D', '', 'g'), '')::bigint;
  if pr is not null and pr > 99999999 then raise exception 'Precio muy alto'; end if;
  if coalesce(public._cfx_enc_txt(p ->> 'que', 200), '') !~ '..' then raise exception 'Escribe qué encargó el cliente'; end if;
  if coalesce(public._cfx_enc_txt(p ->> 'nombre', 60), '') !~ '..' then raise exception 'Escribe el nombre del cliente'; end if;
  if nullif(p ->> 'id', '') is not null then
    select * into e from public.cfx_encargos where id = (p ->> 'id')::uuid and negocio = n for update;
    if e.id is null then raise exception 'Encargo no encontrado'; end if;
    if e.estado in ('entregado', 'anulado') then raise exception 'Este encargo ya está cerrado'; end if;
    update public.cfx_encargos set que = public._cfx_enc_txt(p ->> 'que', 200), cant = greatest(1, least(999, coalesce(nullif(p ->> 'cant', '')::int, cant))),
      precio = pr, cliente_nombre = public._cfx_enc_txt(p ->> 'nombre', 60), cliente_tel = public._cfx_enc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+ ]', '', 'g'), 20),
      proveedor = public._cfx_enc_txt(p ->> 'proveedor', 60), para = nullif(p ->> 'para', '')::date, nota = public._cfx_enc_txt(p ->> 'nota', 300), updated_at = now()
    where id = e.id returning * into e;
    return public.cfx_encargo_json(e);
  end if;
  if (select count(*) from public.cfx_encargos where negocio = n and created_at > now() - interval '1 day') >= 200 then raise exception 'Máximo 200 encargos por día'; end if;
  ab := coalesce(nullif(regexp_replace(coalesce(p ->> 'abono', ''), '\D', '', 'g'), '')::bigint, 0);
  if ab > 99999999 then raise exception 'Abono muy alto'; end if;
  if pr is not null and ab > pr then raise exception 'El abono no puede ser más que el precio'; end if;
  loop
    c := 'EN' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.cfx_encargos where codigo = c);
  end loop;
  insert into public.cfx_encargos (negocio, codigo, que, cant, precio, abono, medio, cliente_nombre, cliente_tel, proveedor, para, nota, historial, creado_por)
  values (n, c, public._cfx_enc_txt(p ->> 'que', 200), greatest(1, least(999, coalesce(nullif(p ->> 'cant', '')::int, 1))), pr, ab,
          case when ab > 0 then public._cfx_enc_medio(p ->> 'medio') end, public._cfx_enc_txt(p ->> 'nombre', 60),
          public._cfx_enc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+ ]', '', 'g'), 20), public._cfx_enc_txt(p ->> 'proveedor', 60),
          nullif(p ->> 'para', '')::date, public._cfx_enc_txt(p ->> 'nota', 300),
          public._cfx_enc_hito('pedido', case when ab > 0 then 'Abono $' || ab end), auth.uid()) returning * into e;
  perform public._cfx_enc_caja(e.id, ab::int, e.medio, 'abono');
  return public.cfx_encargo_json(e);
end $$;

-- Equipo: los encargos del local (abiertos primero), cuántos hay por estado, lo abonado que está en juego y los proveedores de la app.
create or replace function public.cfx_encargo_lista(p_estado text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare y jsonb := public._cfx_enc_yo(); n uuid; pv jsonb := '[]';
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if to_regprocedure('public.cfx_encargos_proveedores_app(uuid)') is not null then
    begin execute 'select public.cfx_encargos_proveedores_app($1)' into pv using n; exception when others then pv := '[]'; end;
  end if;
  return jsonb_build_object('activo', (y ->> 'modulo')::boolean, 'dueno', coalesce((y ->> 'dueno')::boolean, false),
    'lista', (select coalesce(jsonb_agg(public.cfx_encargo_json(e) order by (e.estado in ('entregado', 'anulado')), e.created_at desc), '[]') from
      (select * from public.cfx_encargos where negocio = n and (p_estado is null or estado = p_estado)
       order by (estado in ('entregado', 'anulado')), created_at desc limit 200) e),
    'cuenta', (select coalesce(jsonb_object_agg(estado, k), '{}') from (select estado, count(*) k from public.cfx_encargos where negocio = n group by estado) x),
    'abonos', (select coalesce(sum(abono - devuelto), 0) from public.cfx_encargos where negocio = n and estado in ('pedido', 'encargado', 'llego')),
    'proveedores', coalesce(pv, '[]'));
end $$;

-- Equipo: sumar abono a un encargo abierto (entra a la caja de la app).
create or replace function public.cfx_encargo_abonar(p_id uuid, p_monto int, p_medio text default 'efectivo') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_enc_yo(); e public.cfx_encargos;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if not (y ->> 'modulo')::boolean then raise exception '📦 Encargos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  select * into e from public.cfx_encargos where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if e.id is null then raise exception 'Encargo no encontrado'; end if;
  if e.estado in ('entregado', 'anulado') then raise exception 'Este encargo ya está cerrado'; end if;
  if coalesce(p_monto, 0) <= 0 then raise exception 'Escribe cuánto abona'; end if;
  if e.precio is not null and e.abono - e.devuelto + e.pagado + p_monto > e.precio then raise exception 'Con eso pasa del precio ($%)', e.precio; end if;
  update public.cfx_encargos set abono = abono + p_monto, medio = public._cfx_enc_medio(p_medio), updated_at = now(),
    historial = historial || public._cfx_enc_hito(estado, 'Abono $' || p_monto) where id = e.id returning * into e;
  perform public._cfx_enc_caja(e.id, p_monto, p_medio, 'abono');
  return public.cfx_encargo_json(e);
end $$;

-- Equipo: cambiar el estado. entregado → p_cobro = lo que paga al retirar (entra a la caja) · anulado (solo dueño) → devuelve lo abonado ·
-- llego → aviso al cliente (gancho de la app, o aviso de la app a su cuenta si pidió con cuenta). Devuelve el encargo + 'avisado'.
create or replace function public.cfx_encargo_estado(p_id uuid, p_estado text, p_cobro int default 0, p_medio text default 'efectivo', p_nota text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_enc_yo(); e public.cfx_encargos; dev int := 0; av boolean := false; ok boolean;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if not (y ->> 'modulo')::boolean then raise exception '📦 Encargos es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if p_estado not in ('pedido', 'encargado', 'llego', 'entregado', 'anulado') then raise exception 'Estado no válido'; end if;
  select * into e from public.cfx_encargos where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if e.id is null then raise exception 'Encargo no encontrado'; end if;
  if e.estado in ('entregado', 'anulado') then raise exception 'Este encargo ya está cerrado'; end if;
  if e.estado = p_estado then return public.cfx_encargo_json(e) || jsonb_build_object('avisado', false); end if;
  if p_estado = 'anulado' and not coalesce((y ->> 'dueno')::boolean, false) then raise exception 'Solo el dueño anula (devuelve el abono)'; end if;
  if coalesce(p_cobro, 0) < 0 then raise exception 'Monto no válido'; end if;
  if p_estado = 'entregado' and e.precio is not null and coalesce(p_cobro, 0) > greatest(0, e.precio - (e.abono - e.devuelto) - e.pagado) then  -- G226 2/6: igual que al abonar
    raise exception 'Con eso pasa del precio ($%)', e.precio; end if;
  if p_estado = 'anulado' then dev := e.abono - e.devuelto; end if;
  update public.cfx_encargos set estado = p_estado, updated_at = now(),
    devuelto = devuelto + dev,
    pagado = pagado + case when p_estado = 'entregado' then coalesce(p_cobro, 0) else 0 end,
    medio = case when p_estado = 'entregado' and coalesce(p_cobro, 0) > 0 then public._cfx_enc_medio(p_medio) else medio end,
    historial = historial || public._cfx_enc_hito(p_estado, coalesce(nullif(trim(coalesce(p_nota, '')), ''),
      case when dev > 0 then 'Devuelto $' || dev when p_estado = 'entregado' and coalesce(p_cobro, 0) > 0 then 'Pagó $' || p_cobro end))
  where id = e.id returning * into e;
  if p_estado = 'entregado' then perform public._cfx_enc_caja(e.id, coalesce(p_cobro, 0), p_medio, 'saldo'); end if;
  if dev > 0 then perform public._cfx_enc_caja(e.id, dev, e.medio, 'devolucion'); end if;
  if p_estado = 'llego' then
    if to_regprocedure('public.cfx_encargos_aviso_app(uuid)') is not null then
      begin execute 'select public.cfx_encargos_aviso_app($1)' into ok using e.id; av := coalesce(ok, false); exception when others then av := false; end;
    end if;
    if not av then  -- G211 p5: canal de la app (cuenta o teléfono) o cfx_avisar a su cuenta
      av := public._cfx_loc_aviso(e.negocio, e.cliente_uid, e.cliente_tel, '📦 Tu encargo llegó', e.que || ' ya está en el local. Código ' || e.codigo ||
          case when e.precio is not null and e.precio - (e.abono - e.devuelto) - e.pagado > 0
               then '. Saldo por pagar: $' || replace(to_char(e.precio - (e.abono - e.devuelto) - e.pagado, 'FM999,999,999'), ',', '.') else '' end, 'encargo=' || e.token);
    end if;
    if av then update public.cfx_encargos set avisado_at = now() where id = e.id returning * into e; end if;
  end if;
  return public.cfx_encargo_json(e) || jsonb_build_object('avisado', av);
end $$;

-- Equipo: anotar que se avisó por WhatsApp (el panel lo abre al marcar "Llegó").
create or replace function public.cfx_encargo_avisado(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_enc_yo();
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  update public.cfx_encargos set avisado_at = now() where id = p_id and negocio = (y ->> 'negocio')::uuid;
end $$;

-- Página pública: la llave (código o slug que ya va en el link del local) → negocio. Sin gancho de la app, la llave es el uuid del negocio.
create or replace function public._cfx_enc_local(p_llave text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare n uuid;
begin
  if coalesce(p_llave, '') = '' or length(p_llave) > 80 then return null; end if;
  if to_regprocedure('public.cfx_encargos_llave_app(text)') is not null then
    begin execute 'select public.cfx_encargos_llave_app($1)' into n using p_llave; exception when others then n := null; end;
    if n is not null then return n; end if;
  end if;
  if p_llave ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return p_llave::uuid; end if;
  return null;
end $$;

-- Página pública: el cliente pide algo que no hay. Sin cuenta exige la verificación humana (si el CM la activó) y hay topes por día.
-- p: {que, cant, nombre, tel, nota}. Devuelve {codigo, token} (token = su link para ver cómo va).
drop function if exists public.cfx_encargo_pedir(uuid, jsonb, text);
create or replace function public.cfx_encargo_pedir(p_llave text, p jsonb, p_humano text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.cfx_encargos; c text; t text; p_negocio uuid := public._cfx_enc_local(p_llave);
begin
  if not public._cfx_enc_modulo(p_negocio) then raise exception 'Este negocio no recibe encargos'; end if;
  if auth.uid() is null and not public.cfx_humano_ok(p_humano) then raise exception 'Confirma que no eres un robot'; end if;
  p := coalesce(p, '{}');
  t := public._cfx_enc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+]', '', 'g'), 20);
  if coalesce(public._cfx_enc_txt(p ->> 'que', 200), '') !~ '..' then raise exception 'Escribe qué necesitas'; end if;
  if coalesce(public._cfx_enc_txt(p ->> 'nombre', 60), '') !~ '..' then raise exception 'Escribe tu nombre'; end if;
  if coalesce(t, '') !~ '^\+?[0-9]{8,15}$' then raise exception 'Escribe tu WhatsApp (para avisarte cuando llegue)'; end if;
  if (select count(*) from public.cfx_encargos where negocio = p_negocio and origen = 'publico' and created_at > now() - interval '1 day') >= 40 then
    raise exception 'Este negocio recibió muchos encargos hoy: escríbele directo'; end if;
  if (select count(*) from public.cfx_encargos where negocio = p_negocio and cliente_tel = t and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Ya enviaste 3 encargos hoy'; end if;
  loop
    c := 'EN' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.cfx_encargos where codigo = c);
  end loop;
  insert into public.cfx_encargos (negocio, codigo, que, cant, cliente_nombre, cliente_tel, cliente_uid, nota, origen, historial)
  values (p_negocio, c, public._cfx_enc_txt(p ->> 'que', 200), greatest(1, least(999, coalesce(nullif(regexp_replace(coalesce(p ->> 'cant', ''), '\D', '', 'g'), '')::int, 1))),
          public._cfx_enc_txt(p ->> 'nombre', 60), t, auth.uid(), public._cfx_enc_txt(p ->> 'nota', 300), 'publico', public._cfx_enc_hito('pedido')) returning * into e;
  if to_regprocedure('public.cfx_avisar(uuid,text,text)') is not null and public.cfx_negocio_dueno(p_negocio) is not null then
    begin perform public.cfx_avisar(public.cfx_negocio_dueno(p_negocio), '📦 Encargo nuevo', e.cliente_nombre || ' pide: ' || e.que); exception when others then null; end;
  end if;
  return jsonb_build_object('codigo', e.codigo, 'token', e.token);
end $$;

-- Página pública: ¿este negocio recibe encargos? (para mostrar o no el botón "Encárgalo").
drop function if exists public.cfx_encargos_abierto(uuid);
create or replace function public.cfx_encargos_abierto(p_llave text) returns boolean
language sql stable security definer set search_path = '' as $$ select public._cfx_enc_modulo(public._cfx_enc_local(p_llave)) $$;

-- El cliente ve su encargo con su link (sin teléfono ni notas internas).
create or replace function public.cfx_encargo_ver(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e public.cfx_encargos; nom text;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into e from public.cfx_encargos where token = p_token;
  if e.id is null then return null; end if;
  if to_regprocedure('public.cfx_encargos_nombre_app(uuid)') is not null then
    begin execute 'select public.cfx_encargos_nombre_app($1)' into nom using e.negocio; exception when others then nom := null; end;
  elsif to_regprocedure('public.cfx_negocio_nombre_app(uuid)') is not null then
    begin execute 'select public.cfx_negocio_nombre_app($1)' into nom using e.negocio; exception when others then nom := null; end;
  end if;
  return public.cfx_encargo_json(e, false) || jsonb_build_object('negocio', nom);
end $$;

revoke all on function public._cfx_enc_modulo(uuid), public._cfx_enc_yo(), public._cfx_enc_txt(text, int), public._cfx_enc_medio(text), public._cfx_enc_hito(text, text),
  public.cfx_encargo_json(public.cfx_encargos, boolean), public._cfx_enc_caja(uuid, int, text, text), public._cfx_enc_local(text) from public, anon, authenticated;
revoke all on function public.cfx_encargo_guardar(jsonb), public.cfx_encargo_lista(text), public.cfx_encargo_abonar(uuid, int, text),
  public.cfx_encargo_estado(uuid, text, int, text, text), public.cfx_encargo_avisado(uuid), public.cfx_encargo_pedir(text, jsonb, text), public.cfx_encargo_ver(text), public.cfx_encargos_abierto(text) from public, anon;
grant execute on function public.cfx_encargo_guardar(jsonb), public.cfx_encargo_lista(text), public.cfx_encargo_abonar(uuid, int, text),
  public.cfx_encargo_estado(uuid, text, int, text, text), public.cfx_encargo_avisado(uuid) to authenticated;
grant execute on function public.cfx_encargo_pedir(text, jsonb, text), public.cfx_encargo_ver(text), public.cfx_encargos_abierto(text) to anon, authenticated;
do $$ begin
  if to_regprocedure('public.cfx_encargos_yo_app()') is not null then revoke all on function public.cfx_encargos_yo_app() from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_modulo_app(uuid)') is not null then revoke all on function public.cfx_encargos_modulo_app(uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_caja_app(uuid,integer,text,text)') is not null then revoke all on function public.cfx_encargos_caja_app(uuid, int, text, text) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_aviso_app(uuid)') is not null then revoke all on function public.cfx_encargos_aviso_app(uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_proveedores_app(uuid)') is not null then revoke all on function public.cfx_encargos_proveedores_app(uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_llave_app(text)') is not null then revoke all on function public.cfx_encargos_llave_app(text) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_encargos_nombre_app(uuid)') is not null then revoke all on function public.cfx_encargos_nombre_app(uuid) from public, anon, authenticated; end if;
end $$;
