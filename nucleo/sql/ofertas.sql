-- ---------------------------------------------------------------------
-- G209 f 💬 OFERTAS CON PLAZO (módulo 'ofertas', categoría ventas · UI: nucleo/ofertas.js = CFX_OFERTAS).
--   El cliente ofrece un precio por un producto o un usado (desde la página pública, o el negocio la anota).
--   El negocio tiene 3 días para ✅ aceptar, ❌ rechazar o 🔁 contraofertar; si contraoferta, el cliente tiene 3 días para aceptarla.
--   Si nadie responde a tiempo, la oferta VENCE SOLA (al leerla y con el cron 'cfx-ofertas' cada hora, que avisa al cliente con cuenta).
--   Estados: pendiente · contra · aceptada · rechazada · vencida · retirada (el cliente la retiró).
--   El cliente sigue su oferta con su link (token), sin cuenta: cfx_oferta_ver / cfx_oferta_cliente.
--   Usa los ayudantes del local de garantias.sql (_cfx_loc_*). Ganchos opcionales de la app (to_regprocedure):
--     cfx_ofertas_aviso_app(id uuid, tipo text) → bool   (avisar al cliente por el canal de la app: tipo aceptada | rechazada | contra | vencida; true = avisado)
--   Re-ejecutable: create … if not exists / create or replace.
-- ---------------------------------------------------------------------
create table if not exists public.cfx_ofertas (
  id              uuid primary key default gen_random_uuid(),
  negocio         uuid not null,
  codigo          text not null unique,
  token           text not null unique default replace(gen_random_uuid()::text, '-', ''),
  que             text not null check (char_length(que) between 2 and 200),
  ref             text,
  precio          int check (precio is null or precio between 1 and 99999999),
  oferta          int not null check (oferta between 1 and 99999999),
  contra          int check (contra is null or contra between 1 and 99999999),
  final           int,
  estado          text not null default 'pendiente' check (estado in ('pendiente', 'contra', 'aceptada', 'rechazada', 'vencida', 'retirada')),
  cliente_nombre  text not null check (char_length(cliente_nombre) between 2 and 60),
  cliente_tel     text,
  cliente_uid     uuid,
  nota            text,
  respuesta       text,
  origen          text not null default 'publico' check (origen in ('negocio', 'publico')),
  vence_at        timestamptz not null default now() + interval '3 days',
  historial       jsonb not null default '[]',
  avisado_at      timestamptz,
  creado_por      uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists cfx_ofertas_negocio_idx on public.cfx_ofertas (negocio, created_at desc);
create index if not exists cfx_ofertas_vence_idx on public.cfx_ofertas (vence_at) where estado in ('pendiente', 'contra');
alter table public.cfx_ofertas enable row level security;
revoke all on public.cfx_ofertas from anon, authenticated;

create or replace function public._cfx_of_hito(p_estado text, p_nota text default null) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('estado', p_estado, 'at', now(), 'nota', left(nullif(trim(coalesce(p_nota, '')), ''), 120))))
$$;
create or replace function public._cfx_of_monto(p text) returns int
language sql immutable set search_path = '' as $$
  select case when length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) between 1 and 8 then regexp_replace(p, '\D', '', 'g')::int end
$$;
create or replace function public._cfx_of_plata(p int) returns text
language sql immutable set search_path = '' as $$ select '$' || replace(to_char(coalesce(p, 0), 'FM999,999,999'), ',', '.') $$;

-- privado = el panel del negocio (con teléfono y nota); false = lo que ve el cliente en su link.
create or replace function public.cfx_oferta_json(o public.cfx_ofertas, p_privado boolean default true) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', case when p_privado then o.id end, 'codigo', o.codigo, 'que', o.que, 'ref', o.ref, 'precio', o.precio, 'oferta', o.oferta,
    'contra', o.contra, 'final', o.final, 'estado', o.estado, 'respuesta', o.respuesta, 'vence_at', o.vence_at, 'created_at', o.created_at, 'updated_at', o.updated_at,
    'historial', (select coalesce(jsonb_agg(case when p_privado then h else h - 'nota' end), '[]') from jsonb_array_elements(o.historial) h),
    'nombre', case when p_privado then o.cliente_nombre else split_part(o.cliente_nombre, ' ', 1) end)
  || case when p_privado then jsonb_build_object('tel', o.cliente_tel, 'nota', o.nota, 'origen', o.origen, 'token', o.token, 'avisado_at', o.avisado_at,
       'con_cuenta', o.cliente_uid is not null) else '{}'::jsonb end
$$;

-- Avisar al cliente: gancho de la app, o aviso de la app a su cuenta (si ofertó con cuenta). true = avisado.
create or replace function public._cfx_of_avisar(o public.cfx_ofertas, p_tipo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean := false; t text; c text;
begin
  if to_regprocedure('public.cfx_ofertas_aviso_app(uuid,text)') is not null then
    begin execute 'select public.cfx_ofertas_aviso_app($1, $2)' into ok using o.id, p_tipo; exception when others then ok := false; end;
    if coalesce(ok, false) then return true; end if;
  end if;
  if o.cliente_uid is null or to_regprocedure('public.cfx_avisar(uuid,text,text)') is null then return false; end if;
  t := case p_tipo when 'aceptada' then '✅ Aceptaron tu oferta' when 'rechazada' then '❌ Tu oferta no fue aceptada'
                   when 'contra' then '🔁 Te hicieron una contraoferta' else '⌛ Tu oferta venció' end;
  c := o.que || ' · ' || case p_tipo when 'aceptada' then 'precio ' || public._cfx_of_plata(coalesce(o.final, o.oferta))
                                    when 'contra' then 'te lo dejan en ' || public._cfx_of_plata(o.contra) || ' (tienes 3 días para aceptar)'
                                    else 'código ' || o.codigo end;
  begin perform public.cfx_avisar(o.cliente_uid, t, c); return true; exception when others then return false; end;
end $$;

-- Vencer las que pasaron su plazo (de un local, o de todos con null). Devuelve cuántas vencieron.
create or replace function public._cfx_of_vencer(p_negocio uuid default null) returns int
language plpgsql security definer set search_path = '' as $$
declare o public.cfx_ofertas; k int := 0;
begin
  for o in update public.cfx_ofertas set estado = 'vencida', updated_at = now(), historial = historial || public._cfx_of_hito('vencida')
           where estado in ('pendiente', 'contra') and vence_at < now() and (p_negocio is null or negocio = p_negocio) returning * loop
    perform public._cfx_of_avisar(o, 'vencida');
    k := k + 1;
  end loop;
  return k;
end $$;

-- Equipo: las ofertas del local (por responder primero), cuántas hay por estado.
create or replace function public.cfx_oferta_lista(p_estado text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  perform public._cfx_of_vencer(n);
  return jsonb_build_object('activo', public._cfx_loc_mod('ofertas', n), 'dueno', coalesce((y ->> 'dueno')::boolean, false),
    'lista', (select coalesce(jsonb_agg(public.cfx_oferta_json(o) order by (o.estado <> 'pendiente'), (o.estado <> 'contra'), o.created_at desc), '[]') from
      (select * from public.cfx_ofertas where negocio = n and (p_estado is null or estado = p_estado)
       order by (estado not in ('pendiente', 'contra')), created_at desc limit 200) o),
    'cuenta', (select coalesce(jsonb_object_agg(estado, k), '{}') from (select estado, count(*) k from public.cfx_ofertas where negocio = n group by estado) x),
    'aceptado', (select coalesce(sum(final), 0) from public.cfx_ofertas where negocio = n and estado = 'aceptada' and updated_at > now() - interval '30 days'));
end $$;

-- Equipo: anotar una oferta que llegó por otro lado (WhatsApp, en persona). p: {que, ref, precio, oferta, nombre, tel, nota}.
create or replace function public.cfx_oferta_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); n uuid; o public.cfx_ofertas; c text; pr int; ofe int;
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  n := (y ->> 'negocio')::uuid;
  if not public._cfx_loc_mod('ofertas', n) then raise exception '💬 Ofertas es un módulo 🧩: actívalo en Más → Módulos'; end if;
  p := coalesce(p, '{}');
  pr := public._cfx_of_monto(p ->> 'precio'); ofe := public._cfx_of_monto(p ->> 'oferta');
  if coalesce(public._cfx_loc_txt(p ->> 'que', 200), '') !~ '..' then raise exception 'Escribe qué producto es'; end if;
  if coalesce(public._cfx_loc_txt(p ->> 'nombre', 60), '') !~ '..' then raise exception 'Escribe el nombre del cliente'; end if;
  if coalesce(ofe, 0) <= 0 then raise exception 'Escribe cuánto ofrece'; end if;
  if (select count(*) from public.cfx_ofertas where negocio = n and created_at > now() - interval '1 day') >= 200 then raise exception 'Máximo 200 ofertas por día'; end if;
  loop
    c := 'OF' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.cfx_ofertas where codigo = c);
  end loop;
  insert into public.cfx_ofertas (negocio, codigo, que, ref, precio, oferta, cliente_nombre, cliente_tel, nota, origen, historial, creado_por)
  values (n, c, public._cfx_loc_txt(p ->> 'que', 200), public._cfx_loc_txt(p ->> 'ref', 80), pr, ofe, public._cfx_loc_txt(p ->> 'nombre', 60),
          public._cfx_loc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+ ]', '', 'g'), 20), public._cfx_loc_txt(p ->> 'nota', 300), 'negocio',
          public._cfx_of_hito('pendiente', 'Ofrece ' || public._cfx_of_plata(ofe)), auth.uid()) returning * into o;
  return public.cfx_oferta_json(o);
end $$;

-- Equipo: responder. p_accion: aceptar | rechazar | contra (p_monto = la contraoferta; el cliente tiene 3 días). Devuelve la oferta + 'avisado'.
create or replace function public.cfx_oferta_responder(p_id uuid, p_accion text, p_monto int default null, p_nota text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo(); o public.cfx_ofertas; av boolean := false; nt text := public._cfx_loc_txt(p_nota, 200);
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  if not public._cfx_loc_mod('ofertas', (y ->> 'negocio')::uuid) then raise exception '💬 Ofertas es un módulo 🧩: actívalo en Más → Módulos'; end if;
  if p_accion not in ('aceptar', 'rechazar', 'contra') then raise exception 'Acción no válida'; end if;
  perform public._cfx_of_vencer((y ->> 'negocio')::uuid);
  select * into o from public.cfx_ofertas where id = p_id and negocio = (y ->> 'negocio')::uuid for update;
  if o.id is null then raise exception 'Oferta no encontrada'; end if;
  if o.estado = 'contra' then raise exception 'Ya hiciste una contraoferta: espera la respuesta del cliente'; end if;
  if o.estado <> 'pendiente' then raise exception 'Esta oferta ya está cerrada (%)', o.estado; end if;
  if p_accion = 'contra' then
    if coalesce(p_monto, 0) <= o.oferta then raise exception 'La contraoferta debe ser mayor que la oferta (%)', public._cfx_of_plata(o.oferta); end if;
    if p_monto > 99999999 then raise exception 'Monto muy alto'; end if;
    update public.cfx_ofertas set estado = 'contra', contra = p_monto, respuesta = nt, vence_at = now() + interval '3 days', updated_at = now(),
      historial = historial || public._cfx_of_hito('contra', 'Contraoferta ' || public._cfx_of_plata(p_monto)) where id = o.id returning * into o;
  else
    update public.cfx_ofertas set estado = case when p_accion = 'aceptar' then 'aceptada' else 'rechazada' end,
      final = case when p_accion = 'aceptar' then oferta end, respuesta = nt, updated_at = now(),
      historial = historial || public._cfx_of_hito(case when p_accion = 'aceptar' then 'aceptada' else 'rechazada' end, nt) where id = o.id returning * into o;
  end if;
  av := public._cfx_of_avisar(o, o.estado);
  if av then update public.cfx_ofertas set avisado_at = now() where id = o.id returning * into o; end if;
  return public.cfx_oferta_json(o) || jsonb_build_object('avisado', av);
end $$;

-- Equipo: anotar que se avisó por WhatsApp.
create or replace function public.cfx_oferta_avisado(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare y jsonb := public._cfx_loc_yo();
begin
  if not coalesce((y ->> 'staff')::boolean, false) then raise exception 'Sin permiso'; end if;
  update public.cfx_ofertas set avisado_at = now() where id = p_id and negocio = (y ->> 'negocio')::uuid;
end $$;

-- Página pública: ¿este negocio recibe ofertas?
create or replace function public.cfx_ofertas_abierto(p_llave text) returns boolean
language sql stable security definer set search_path = '' as $$ select public._cfx_loc_mod('ofertas', public._cfx_loc_llave(p_llave)) $$;

-- Página pública: el cliente ofrece. Sin cuenta exige la verificación humana (si el CM la activó) y hay topes por día.
-- p: {que, ref, precio (el publicado), oferta, nombre, tel, nota}. Devuelve {codigo, token, vence_at}.
create or replace function public.cfx_oferta_pedir(p_llave text, p jsonb, p_humano text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.cfx_ofertas; c text; t text; n uuid := public._cfx_loc_llave(p_llave); pr int; ofe int; r text;
begin
  if n is null or not public._cfx_loc_mod('ofertas', n) then raise exception 'Este negocio no recibe ofertas'; end if;
  if auth.uid() is null and not public.cfx_humano_ok(p_humano) then raise exception 'Confirma que no eres un robot'; end if;
  p := coalesce(p, '{}');
  pr := public._cfx_of_monto(p ->> 'precio'); ofe := public._cfx_of_monto(p ->> 'oferta'); r := public._cfx_loc_txt(p ->> 'ref', 80);
  t := public._cfx_loc_txt(regexp_replace(coalesce(p ->> 'tel', ''), '[^0-9+]', '', 'g'), 20);
  if coalesce(public._cfx_loc_txt(p ->> 'que', 200), '') !~ '..' then raise exception 'Escribe qué producto quieres'; end if;
  if coalesce(public._cfx_loc_txt(p ->> 'nombre', 60), '') !~ '..' then raise exception 'Escribe tu nombre'; end if;
  if coalesce(t, '') !~ '^\+?[0-9]{8,15}$' then raise exception 'Escribe tu WhatsApp (para avisarte la respuesta)'; end if;
  if coalesce(ofe, 0) <= 0 then raise exception 'Escribe cuánto ofreces'; end if;
  if pr is not null and ofe >= pr then raise exception 'Tu oferta es igual o mayor al precio: cómpralo directo'; end if;
  if (select count(*) from public.cfx_ofertas where negocio = n and origen = 'publico' and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Este negocio recibió muchas ofertas hoy: escríbele directo'; end if;
  if (select count(*) from public.cfx_ofertas where negocio = n and cliente_tel = t and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Ya enviaste 3 ofertas hoy'; end if;
  if r is not null and exists (select 1 from public.cfx_ofertas where negocio = n and cliente_tel = t and ref = r and estado in ('pendiente', 'contra') and vence_at > now()) then
    raise exception 'Ya tienes una oferta esperando respuesta por este producto'; end if;
  loop
    c := 'OF' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.cfx_ofertas where codigo = c);
  end loop;
  insert into public.cfx_ofertas (negocio, codigo, que, ref, precio, oferta, cliente_nombre, cliente_tel, cliente_uid, nota, origen, historial)
  values (n, c, public._cfx_loc_txt(p ->> 'que', 200), r, pr, ofe, public._cfx_loc_txt(p ->> 'nombre', 60), t, auth.uid(), public._cfx_loc_txt(p ->> 'nota', 300), 'publico',
          public._cfx_of_hito('pendiente', 'Ofrece ' || public._cfx_of_plata(ofe))) returning * into o;
  if to_regprocedure('public.cfx_avisar(uuid,text,text)') is not null and public.cfx_negocio_dueno(n) is not null then
    begin perform public.cfx_avisar(public.cfx_negocio_dueno(n), '💬 Oferta nueva', o.cliente_nombre || ' ofrece ' || public._cfx_of_plata(ofe) || ' por ' || o.que || ' · tienes 3 días'); exception when others then null; end;
  end if;
  return jsonb_build_object('codigo', o.codigo, 'token', o.token, 'vence_at', o.vence_at);
end $$;

-- El cliente ve su oferta con su link (sin teléfono ni nota interna).
create or replace function public.cfx_oferta_ver(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.cfx_ofertas;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into o from public.cfx_ofertas where token = p_token;
  if o.id is null then return null; end if;
  if o.estado in ('pendiente', 'contra') and o.vence_at < now() then perform public._cfx_of_vencer(o.negocio); select * into o from public.cfx_ofertas where id = o.id; end if;
  return public.cfx_oferta_json(o, false) || jsonb_build_object('negocio', public._cfx_loc_nombre(o.negocio));
end $$;

-- El cliente responde con su link: aceptar | rechazar (la contraoferta) · retirar (su oferta pendiente).
create or replace function public.cfx_oferta_cliente(p_token text, p_accion text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.cfx_ofertas; e text;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then raise exception 'Link no válido'; end if;
  if p_accion not in ('aceptar', 'rechazar', 'retirar') then raise exception 'Acción no válida'; end if;
  select * into o from public.cfx_ofertas where token = p_token for update;
  if o.id is null then raise exception 'Link no válido'; end if;
  if o.estado in ('pendiente', 'contra') and o.vence_at < now() then
    update public.cfx_ofertas set estado = 'vencida', updated_at = now(), historial = historial || public._cfx_of_hito('vencida') where id = o.id;
    raise exception 'Esta oferta ya venció';
  end if;
  if p_accion = 'retirar' then
    if o.estado <> 'pendiente' then raise exception 'Solo puedes retirar una oferta que espera respuesta'; end if;
    e := 'retirada';
  else
    if o.estado <> 'contra' then raise exception 'No hay una contraoferta para responder'; end if;
    e := case when p_accion = 'aceptar' then 'aceptada' else 'rechazada' end;
  end if;
  update public.cfx_ofertas set estado = e, final = case when e = 'aceptada' then contra end, updated_at = now(),
    historial = historial || public._cfx_of_hito(e, 'Respondió el cliente') where id = o.id returning * into o;
  if to_regprocedure('public.cfx_avisar(uuid,text,text)') is not null and public.cfx_negocio_dueno(o.negocio) is not null then
    begin perform public.cfx_avisar(public.cfx_negocio_dueno(o.negocio),
      case e when 'aceptada' then '✅ Aceptaron tu contraoferta' when 'rechazada' then '❌ No aceptaron tu contraoferta' else '💬 Retiraron una oferta' end,
      o.cliente_nombre || ' · ' || o.que || case when e = 'aceptada' then ' · ' || public._cfx_of_plata(o.final) else '' end); exception when others then null; end;
  end if;
  return public.cfx_oferta_json(o, false) || jsonb_build_object('negocio', public._cfx_loc_nombre(o.negocio));
end $$;

-- Cron cada hora: vence las que pasaron su plazo y avisa al cliente con cuenta.
create or replace function public.cfx_oferta_revisar() returns int
language sql security definer set search_path = '' as $$ select public._cfx_of_vencer(null) $$;
revoke all on function public.cfx_oferta_revisar() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-ofertas';
  perform cron.schedule('cfx-ofertas', '7 * * * *', 'select public.cfx_oferta_revisar()');
exception when others then
  raise notice 'Vencimiento de ofertas no programado (%): vencen igual al abrirlas.', sqlerrm;
end $$;

revoke all on function public._cfx_of_hito(text, text), public._cfx_of_monto(text), public._cfx_of_plata(int), public.cfx_oferta_json(public.cfx_ofertas, boolean),
  public._cfx_of_avisar(public.cfx_ofertas, text), public._cfx_of_vencer(uuid) from public, anon, authenticated;
revoke all on function public.cfx_oferta_lista(text), public.cfx_oferta_guardar(jsonb), public.cfx_oferta_responder(uuid, text, int, text), public.cfx_oferta_avisado(uuid),
  public.cfx_ofertas_abierto(text), public.cfx_oferta_pedir(text, jsonb, text), public.cfx_oferta_ver(text), public.cfx_oferta_cliente(text, text) from public, anon;
grant execute on function public.cfx_oferta_lista(text), public.cfx_oferta_guardar(jsonb), public.cfx_oferta_responder(uuid, text, int, text), public.cfx_oferta_avisado(uuid) to authenticated;
grant execute on function public.cfx_ofertas_abierto(text), public.cfx_oferta_pedir(text, jsonb, text), public.cfx_oferta_ver(text), public.cfx_oferta_cliente(text, text) to anon, authenticated;
do $$ begin
  if to_regprocedure('public.cfx_ofertas_aviso_app(uuid,text)') is not null then revoke all on function public.cfx_ofertas_aviso_app(uuid, text) from public, anon, authenticated; end if;
end $$;
