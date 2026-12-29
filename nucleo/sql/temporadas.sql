
-- =====================================================================
-- G235 parte 4 · 🎉 PRECIO DE TEMPORADA y pago automático (las tablas están en modulos_venta.sql y las columnas en pagos.sql).
--   Solo módulo suelto al MES, a quien no lo haya pagado en 90 días. No se suma con nada: cfx_modulo_precio_neg cobra el camino más bajo.
--   Vale por 3 PAGOS aprobados (se cuentan pagos, no meses); con 🔁 automático se mantiene mientras siga activo. Atraso mayor a cfx_gracia() días → se pierde.
--   Falló NO es desactivó: pausada o cancelada por falla conserva módulo y precio esos mismos días. Vale el precio del momento en que se PIDIÓ el pago.
--   Los descuentos parten APAGADOS: cfx_config 'temporadas' {"descuentos": true} los prende (parte 5). Apagarlos no le quita el precio a quien ya lo tiene.
-- =====================================================================
insert into public.cfx_config (clave, valor) values ('temporadas', '{"descuentos": false}') on conflict (clave) do nothing;

create or replace function public.cfx_con_cargo(p_monto int) returns int
language sql stable security definer set search_path = '' as $$
  select (p_monto + ceil(p_monto * coalesce((select (valor ->> 'comision_pct')::numeric from public.cfx_config where clave = 'pagos'), 0) / 100))::int
$$;
-- La temporada con descuento que corre HOY para el módulo (hasta las 23:59 de Chile de su último día): la de mayor %.
create or replace function public.cfx_temporada_de(p_modulo text) returns public.cfx_temporadas
language sql stable security definer set search_path = '' as $$
  select t.* from public.cfx_temporadas t
  where t.activa and t.pct is not null and public.cfx_modulos_hoy() between t.desde and t.hasta and (coalesce(cardinality(t.items), 0) = 0 or p_modulo = any(t.items))
    and coalesce((select (valor ->> 'descuentos')::boolean from public.cfx_config where clave = 'temporadas'), false)
  order by t.pct desc, t.hasta, t.id limit 1
$$;
-- Pagos que cuentan entre los 3: aprobados, con días, no regalos ni devueltos.
create or replace function public.cfx_temporada_pagos(p_id bigint) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.cfx_pagos p where p.temp = p_id and p.estado = 'aprobado' and coalesce(p.dias, 0) > 0 and not coalesce(p.regalo, false) and p.devuelto is null
$$;
-- El precio de temporada que este negocio YA tiene (null = no tiene o lo perdió): {id, nombre, precio, pagos, quedan, auto, mia, limite}.
create or replace function public.cfx_temporada_viva(p_modulo text, p_negocio uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'nombre', t.nombre, 'precio', t.precio, 'pagos', x.n, 'quedan', greatest(0, 3 - x.n), 'auto', a.viva, 'mia', true, 'limite', m.hasta + make_interval(days => public.cfx_gracia()))
  from public.cfx_modulos_temporada t
  join public.cfx_modulos_negocio m on m.negocio = t.negocio and m.modulo = t.modulo and m.hasta >= now() - make_interval(days => public.cfx_gracia())
  cross join lateral (select public.cfx_temporada_pagos(t.id) n) x
  cross join lateral (select exists (select 1 from public.cfx_mp_subs s where s.temp = t.id and (s.estado = 'activa' or s.falla_hasta >= now())) viva) a
  where t.negocio = p_negocio and t.modulo = p_modulo and t.fin is null and x.n > 0 and (x.n < 3 or a.viva)
  order by t.id desc limit 1
$$;
-- ¿Lo pagó (suelto o en un combo) en los últimos 90 días, o lo tiene pagado y vigente?
create or replace function public.cfx_temporada_pago_antes(p_modulo text, p_negocio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cfx_modulos_negocio m where m.negocio = p_negocio and m.modulo = p_modulo and m.origen = 'pago' and m.hasta > now()
      and exists (select 1 from public.cfx_pagos g where g.producto is not null and g.estado = 'aprobado' and g.devuelto is null and not coalesce(g.regalo, false) and g.hasta > now()
        and p_modulo = any(public.cfx_venta_modulos(g.producto)) and public.cfx_negocio_cuenta(g.cuenta) = p_negocio))
    or exists (select 1 from public.cfx_pagos g where g.producto is not null and g.estado = 'aprobado' and g.devuelto is null and not coalesce(g.regalo, false) and coalesce(g.dias, 0) > 0
        and coalesce(g.resuelto, g.creado) > now() - interval '90 days' and p_modulo = any(public.cfx_venta_modulos(g.producto)) and public.cfx_negocio_cuenta(g.cuenta) = p_negocio)
$$;
-- El camino de temporada (null = no aplica): primero el precio que ya tiene; si no, la oferta de hoy. p_normal = el camino normal ya calculado.
create or replace function public.cfx_temporada_precio(p_modulo text, p_negocio uuid, p_normal jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb; t public.cfx_temporadas; l int := (p_normal ->> 'lista')::int; pr int; tp int;
begin
  if p_negocio is null or public.cfx_equipos_n(p_modulo) is not null or (public.cfx_venta() #> array['packs', p_modulo]) is not null then return null; end if;
  v := public.cfx_temporada_viva(p_modulo, p_negocio);
  if v is not null then return v; end if;
  t := public.cfx_temporada_de(p_modulo);
  if t.id is null or l < 2 or not public.cfx_venta_activa(p_modulo) then return null; end if;
  -- Con precio de lanzamiento (vigente, conservado o anunciado) no entra en temporada: a nadie se le cambia el que ya tiene.
  tp := public.cfx_modulo_tope(p_modulo);
  if jsonb_typeof(p_normal -> 'lanzamiento') = 'object' or jsonb_typeof(p_normal -> 'conserva') = 'object' or tp < l then return null; end if;
  if public.cfx_temporada_pago_antes(p_modulo, p_negocio) then return null; end if;
  pr := greatest(1, round(l * (100 - least(30, t.pct)) / 100.0))::int;
  return jsonb_build_object('temporada', t.id, 'nombre', t.nombre, 'pct', least(30, t.pct), 'hasta', t.hasta, 'precio', pr, 'pagos', 0, 'quedan', 3, 'auto', false, 'mia', false);
end $$;
-- 💳 El precio (al mes, sin cargo) del automático que FALLÓ, mientras le quede plazo: {precio, total, periodo, hasta}.
create or replace function public.cfx_auto_falla(p_item text, p_negocio uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('precio', s.neto, 'total', s.monto, 'periodo', s.periodo, 'hasta', s.falla_hasta)
  from public.cfx_mp_subs s
  where p_negocio is not null and s.producto = p_item and s.estado in ('pausada', 'cancelada') and s.falla_hasta >= now() and s.neto > 0 and public.cfx_negocio_cuenta(s.cuenta) = p_negocio
  order by s.falla_hasta desc limit 1
$$;

-- Al PEDIR el pago o la 🔁 renovación: queda anotado el precio de ese momento (si se aprueba después, vale igual). Nunca frena un pago.
create or replace function public.cfx_temporada_pedir_t() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n uuid; t jsonb; i bigint; am int;
begin
  if new.producto is null or public.cfx_equipos_n(new.producto) is not null then return new; end if;
  if tg_table_name = 'cfx_mp_subs' then
    am := case when new.periodo = 'anual' then greatest(1, least(12, coalesce((public.cfx_venta() ->> 'anual_meses')::int, 10))) else 1 end;
    new.neto := round(floor(new.monto / (1 + coalesce((select (valor ->> 'comision_pct')::numeric from public.cfx_config where clave = 'pagos'), 0) / 100)) / am);
  end if;
  if new.temp is not null or new.periodo <> 'mensual' then return new; end if;
  if tg_table_name = 'cfx_pagos' then
    if coalesce((to_jsonb(new) ->> 'regalo')::boolean, false) or new.nota = '🔁 Renovación automática' then return new; end if;
  end if;
  n := public.cfx_negocio_cuenta(new.cuenta);
  t := public.cfx_modulo_precio_neg(new.producto, n, case when tg_table_name = 'cfx_pagos' then to_jsonb(new) ->> 'cupon' end) -> 'temporada';
  if jsonb_typeof(t) is distinct from 'object' then return new; end if;
  i := (t ->> 'id')::bigint;
  if i is null then
    insert into public.cfx_modulos_temporada as x (negocio, modulo, temporada, nombre, precio) values (n, new.producto, (t ->> 'temporada')::bigint, t ->> 'nombre', (t ->> 'precio')::int)
    on conflict (negocio, modulo, temporada) do update set nombre = excluded.nombre returning x.id into i;
  end if;
  new.temp := i; new.temp_precio := (t ->> 'precio')::int;
  return new;
exception when others then perform public.cfx_error_sql('cfx_temporada_pedir_t', sqlerrm, sqlstate); return new;
end $$;
drop trigger if exists cfx_temporada_pedir_t on public.cfx_pagos;
create trigger cfx_temporada_pedir_t before insert on public.cfx_pagos for each row execute function public.cfx_temporada_pedir_t();
drop trigger if exists cfx_temporada_pedir_t on public.cfx_mp_subs;
create trigger cfx_temporada_pedir_t before insert on public.cfx_mp_subs for each row execute function public.cfx_temporada_pedir_t();
-- Las 🔁 de antes de G235: su precio sin cargo (para conservarlo si falla el cobro).
update public.cfx_mp_subs set neto = round(floor(monto / (1 + coalesce((select (valor ->> 'comision_pct')::numeric from public.cfx_config where clave = 'pagos'), 0) / 100))
  / case when periodo = 'anual' then greatest(1, least(12, coalesce((public.cfx_venta() ->> 'anual_meses')::int, 10))) else 1 end) where neto is null;

-- Al aprobarse: el primer pago fija el precio; uno pedido a tiempo y aprobado tarde lo recupera.
create or replace function public.cfx_temporada_pago_t() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado <> 'aprobado' or old.estado = 'aprobado' or new.temp is null or coalesce(new.dias, 0) <= 0 or coalesce(new.regalo, false) then return new; end if;
  update public.cfx_modulos_temporada t set fin = null,
    precio = case when coalesce(new.temp_precio, 0) > 0 and public.cfx_temporada_pagos(t.id) <= 1 then new.temp_precio else t.precio end where t.id = new.temp;
  return new;
exception when others then perform public.cfx_error_sql('cfx_temporada_pago_t', sqlerrm, sqlstate); return new;
end $$;
drop trigger if exists cfx_temporada_pago_t on public.cfx_pagos;
create trigger cfx_temporada_pago_t after update of estado on public.cfx_pagos for each row execute function public.cfx_temporada_pago_t();

-- Atraso mayor a los días de gracia (o se lo quitaron): el precio de temporada se pierde aunque después lo vuelva a tener.
create or replace function public.cfx_temporada_pierde_t() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or (old.hasta < now() - make_interval(days => public.cfx_gracia()) and new.hasta > old.hasta) then
    update public.cfx_modulos_temporada set fin = now() where negocio = old.negocio and modulo = old.modulo and fin is null;
  end if;
  return null;
exception when others then perform public.cfx_error_sql('cfx_temporada_pierde_t', sqlerrm, sqlstate); return null;
end $$;
drop trigger if exists cfx_temporada_pierde_t on public.cfx_modulos_negocio;
create trigger cfx_temporada_pierde_t after update of hasta or delete on public.cfx_modulos_negocio for each row execute function public.cfx_temporada_pierde_t();

-- 🔁 Pausada o cancelada por falla: plazo fijo para arreglarlo (lo pagado + los días de gracia). Volvió a cobrar o la apagó la persona: sin plazo.
create or replace function public.cfx_auto_falla_t() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado in ('pausada', 'cancelada') and new.baja = 'falla' then
    if new.falla_hasta is null and new.producto is not null and public.cfx_equipos_n(new.producto) is null then
      select max(m.hasta) + make_interval(days => public.cfx_gracia()) into new.falla_hasta from public.cfx_modulos_negocio m
      where m.negocio = public.cfx_negocio_cuenta(new.cuenta) and m.modulo = any(public.cfx_venta_modulos(new.producto)) and m.origen = 'pago' and m.hasta <> 'infinity'::timestamptz;
    end if;
  else new.falla_hasta := null; if new.estado = 'activa' then new.baja := null; end if; end if;
  return new;
exception when others then perform public.cfx_error_sql('cfx_auto_falla_t', sqlerrm, sqlstate); return new;
end $$;
drop trigger if exists cfx_auto_falla_t on public.cfx_mp_subs;
create trigger cfx_auto_falla_t before update of estado on public.cfx_mp_subs for each row execute function public.cfx_auto_falla_t();

-- 💲 Lo que muestra la ventana de pago (= lo que cobra cfx_mp_monto, antes del cargo). sin / con = sin y con el cupón · regalo = para otra cuenta.
create or replace function public.cfx_modulo_cotizar(p_item text, p_cupon text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public.cfx_negocio_cuenta(auth.uid()); am int := greatest(1, least(12, coalesce((public.cfx_venta() ->> 'anual_meses')::int, 10))); s jsonb; c jsonb; r jsonb;
begin
  if n is null or public.cfx_negocio_dueno(n) is distinct from auth.uid() then raise exception 'Solo el dueño del negocio'; end if;
  if public.cfx_equipos_n(p_item) is not null or not public.cfx_venta_item_ok(coalesce(p_item, '')) then return null; end if;
  s := public.cfx_modulo_precio_neg(p_item, n, null); r := public.cfx_modulo_precio_normal(p_item, n, null);
  if nullif(trim(coalesce(p_cupon, '')), '') is not null then c := public.cfx_modulo_precio_neg(p_item, n, p_cupon); end if;
  return jsonb_build_object('sin', jsonb_build_object('mensual', s -> 'precio', 'anual', (s ->> 'anual')::int * am),
    'con', case when c is not null then jsonb_build_object('mensual', c -> 'precio', 'anual', (c ->> 'anual')::int * am) end,
    'regalo', jsonb_build_object('mensual', r -> 'precio', 'anual', (r ->> 'precio')::int * am),
    'lista', s -> 'lista', 'normal', s -> 'normal', 'temporada', s -> 'temporada', 'falla', s -> 'falla', 'cupon_no', c is not null and jsonb_typeof(c -> 'temporada') = 'object');
end $$;
-- Antes de quitar la 🔁: qué precio pierde y desde cuándo (totales con el cargo). {hoy, despues, normal, quedan, desde, periodo}; null = no tiene.
create or replace function public.cfx_modulo_quitar_ver(p_item text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public.cfx_negocio_cuenta(auth.uid()); s public.cfx_mp_subs; am int := 1; nor int; t jsonb; q int := 0; d int; h timestamptz;
begin
  select * into s from public.cfx_mp_subs where cuenta = auth.uid() and producto = p_item and estado in ('activa', 'pausada') order by created_at desc limit 1;
  if s.id is null or n is null or public.cfx_equipos_n(p_item) is not null then return null; end if;
  if s.periodo = 'anual' then am := greatest(1, least(12, coalesce((public.cfx_venta() ->> 'anual_meses')::int, 10))); end if;
  nor := (public.cfx_modulo_precio_normal(p_item, n) ->> 'precio')::int * am; d := nor;
  if s.periodo = 'mensual' then
    t := public.cfx_temporada_viva(p_item, n);
    if (t ->> 'quedan')::int > 0 and (t ->> 'precio')::int < nor then q := (t ->> 'quedan')::int; d := (t ->> 'precio')::int; end if;
  end if;
  select max(hasta) into h from public.cfx_modulos_negocio where negocio = n and modulo = any(public.cfx_venta_modulos(p_item));
  return jsonb_build_object('hoy', s.monto, 'despues', public.cfx_con_cargo(d), 'normal', public.cfx_con_cargo(nor), 'quedan', q, 'desde', h, 'periodo', s.periodo);
end $$;

-- ---------- Centro de Mando ----------
-- Lo que cobraría hoy esta 🔁 al precio normal (lista + cargo). El monto en Mercado Pago es fijo: si bajas el precio, sigue cobrando el de antes.
create or replace function public.cfx_mp_sub_normal(s public.cfx_mp_subs) returns int
language plpgsql stable security definer set search_path = '' as $$
declare b int; c jsonb;
begin
  if s.producto is not null then b := public.cfx_venta_precio(s.producto) * case when s.periodo = 'anual' then greatest(1, least(12, coalesce((public.cfx_venta() ->> 'anual_meses')::int, 10))) else 1 end;
  else
    select valor into c from public.cfx_config where clave = 'pagos';
    b := (c #>> array[case when s.rol = 'cliente' then 'cliente' else 'negocio' end, s.periodo])::int;
  end if;
  return public.cfx_con_cargo(nullif(b, 0));
exception when others then return null;
end $$;
-- ↩️ Marcar un pago como devuelto (el reembolso se hace en Mercado Pago, Flow o el banco): deja de contar entre los 3. No quita días.
create or replace function public.cfx_pago_devuelto(p_id uuid, p_si boolean default true) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  update public.cfx_pagos set devuelto = case when p_si then coalesce(devuelto, now()) end where id = p_id and estado = 'aprobado';
  if not found then raise exception 'Solo un pago aprobado se marca como devuelto'; end if;
  perform public.cfx_anotar('pago', case when p_si then 'devuelto ' else 'ya no devuelto ' end || p_id);
  return p_si;
end $$;
-- Tarea diaria (desde cfx_modulos_avisar): cierra los precios perdidos, pregunta a Mercado Pago por devoluciones y avisa las 🔁 más caras que el precio normal.
create or replace function public.cfx_temporada_diario() returns void
language plpgsql security definer set search_path = '' as $$
declare g record; r jsonb; tk text; k int := 0;
begin
  update public.cfx_modulos_temporada t set fin = now() where t.fin is null and public.cfx_temporada_pagos(t.id) > 0
    and not exists (select 1 from public.cfx_modulos_negocio m where m.negocio = t.negocio and m.modulo = t.modulo and m.hasta >= now() - make_interval(days => public.cfx_gracia()));
  if public.cfx_mp_on() then
    tk := public.cfx_secreto((select valor ->> 'token' from public.cfx_config where clave = 'mp'));
    for g in select p.id, p.mp_pago from public.cfx_pagos p join public.cfx_modulos_temporada t on t.id = p.temp and t.fin is null
             where p.estado = 'aprobado' and p.medio = 'mp' and p.mp_pago ~ '^\d+$' and p.devuelto is null and p.resuelto > now() - interval '100 days' order by p.resuelto desc limit 50 loop
      r := public.cfx_mp_api(tk, 'GET', '/v1/payments/' || g.mp_pago);
      exit when coalesce((r ->> 'status')::int, 0) = 0;
      if r #>> '{body,status}' in ('refunded', 'charged_back') then update public.cfx_pagos set devuelto = now() where id = g.id; end if;
    end loop;
  end if;
  for g in select s.id, public.cfx_mp_sub_normal(s) nor from public.cfx_mp_subs s where s.estado = 'activa' loop
    if exists (select 1 from public.cfx_mp_subs s where s.id = g.id and s.monto > g.nor and s.caro_avisado is distinct from g.nor) then
      k := k + 1; update public.cfx_mp_subs set caro_avisado = g.nor where id = g.id; end if;
  end loop;
  if k > 0 then
    perform public.cfx_al_cm('💸 Renovaciones más caras que el precio normal', k || case when k = 1 then ' persona paga' else ' personas pagan' end || ' más que el precio de hoy: en Mercado Pago el monto es fijo. Míralas en Pagos → 🔁 Renovaciones automáticas.', 'pago');
  end if;
exception when others then perform public.cfx_error_sql('cfx_temporada_diario', sqlerrm, sqlstate);
end $$;

revoke all on function public.cfx_con_cargo(int), public.cfx_temporada_de(text), public.cfx_temporada_pagos(bigint), public.cfx_temporada_viva(text, uuid), public.cfx_temporada_pago_antes(text, uuid),
  public.cfx_temporada_precio(text, uuid, jsonb), public.cfx_auto_falla(text, uuid), public.cfx_temporada_pedir_t(), public.cfx_temporada_pago_t(), public.cfx_temporada_pierde_t(),
  public.cfx_auto_falla_t(), public.cfx_mp_sub_normal(public.cfx_mp_subs), public.cfx_temporada_diario() from public, anon, authenticated;
revoke all on function public.cfx_modulo_cotizar(text, text), public.cfx_modulo_quitar_ver(text), public.cfx_pago_devuelto(uuid, boolean) from public, anon;
grant execute on function public.cfx_modulo_cotizar(text, text), public.cfx_modulo_quitar_ver(text), public.cfx_pago_devuelto(uuid, boolean) to authenticated;
