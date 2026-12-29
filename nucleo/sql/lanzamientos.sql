
-- ═══════════ G210 🚀 POP-UP DE LANZAMIENTO (parte 3) ═══════════
-- Cuando Josué lanza un módulo (CM → Control → 🧩 Módulos → 🚀 Lanzamientos, o programado), los dueños y su equipo de ESTA app lo ven
-- en un pop-up al abrir la app (núcleo ayuda.js): G230 los 7 primeros días, hasta 2 al día con 4 horas entre uno y otro (el más nuevo), y deja de salir con
-- "Ver módulo" o "No mostrar más". Se cuenta por lanzamiento (si vuelve a espera y se relanza, parte de cero). Clientes: nunca.
create table if not exists public.cfx_lanzamientos (  -- historial: cada vez que se lanzó algo (para las métricas de la parte 5)
  id         bigserial primary key,
  modulo     text not null,
  lanzado_at timestamptz not null default now(),
  unique (modulo, lanzado_at)
);
create table if not exists public.cfx_lanzamiento_vistos (
  modulo     text not null,
  lanzado_at timestamptz not null,        -- a qué lanzamiento corresponde (cfx_modulos_registro.lanzado_at)
  cuenta     uuid not null,
  negocio    uuid,
  veces      int not null default 0,      -- cuántas veces lo vio (hasta G230: días distintos, máx. 3)
  ultimo_dia date,
  clic       timestamptz,                 -- tocó "Ver módulo"
  no_mas     timestamptz,                 -- tocó "No mostrar más"
  primera    timestamptz not null default now(),
  primary key (modulo, lanzado_at, cuenta)
);
alter table public.cfx_lanzamiento_vistos add column if not exists veces_dia int not null default 0;  -- G230: cuántas de ellas en ultimo_dia (máx. 2)
alter table public.cfx_lanzamiento_vistos add column if not exists ultima timestamptz;                -- G230: la última vez que salió (4 horas entre una y otra)
alter table public.cfx_lanzamientos enable row level security;
alter table public.cfx_lanzamiento_vistos enable row level security;
revoke all on public.cfx_lanzamientos, public.cfx_lanzamiento_vistos from anon, authenticated;
create index if not exists cfx_lanzamiento_vistos_cuenta on public.cfx_lanzamiento_vistos (cuenta);

-- Gancho que llama cfx_modulo_lanzar_ya (parte 2) al lanzar: deja el lanzamiento en el historial. El pop-up sale solo desde ahí.
create or replace function public.cfx_lanzamiento_aviso(p_clave text) returns void
language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  select lanzado_at into t from public.cfx_modulos_registro where clave = p_clave;
  if t is null then return; end if;
  insert into public.cfx_lanzamientos (modulo, lanzado_at) values (p_clave, t) on conflict do nothing;
end $$;
revoke all on function public.cfx_lanzamiento_aviso(text) from public, anon, authenticated;

-- El pop-up que le toca a esta cuenta ahora (o null): solo dueños/equipo de un negocio de ESTA app (cfx_negocio_cuenta), solo lo lanzado
-- hace ≤ 7 días que sigue activo y prendido, sin "Ver"/"No mostrar más". Primero el menos visto y, si empatan, el más nuevo.
-- G230 'precio' {precio, lista, lanzamiento, hasta} = lo que paga ESTE negocio (hasta = fin del precio de lanzamiento, o null). Null si ya lo usa, es gratis o no se vende.
-- G235: la lista completa (sin topes de cuántas al día) sirve a este pop-up y al turno único de avisos (avisos.sql).
create or replace function public.cfx_lanzamientos_vivos(u uuid, n uuid, p_desde timestamptz)
returns table (clave text, lanzado_at timestamptz, rubros text[], veces int, datos jsonb)
language sql stable security definer set search_path = '' as $$
  select g.clave, g.lanzado_at, g.rubros, coalesce(v.veces, 0),
    jsonb_build_object('clave', g.clave, 'nombre', coalesce(g.nombre, c.nombre, g.clave), 'detalle', coalesce(g.detalle, c.detalle, ''),
      'icono', g.icono, 'lanzado_at', g.lanzado_at, 'veces', coalesce(v.veces, 0), 'tiene', public.cfx_modulo_de(g.clave, n))
  from public.cfx_modulos_registro g
  left join public.cfx_modulos_catalogo() c on c.clave = g.clave
  left join public.cfx_lanzamiento_vistos v on v.modulo = g.clave and v.lanzado_at = g.lanzado_at and v.cuenta = u
  where g.estado = 'activo' and g.prendido and g.lanzado_at is not null and g.lanzado_at > p_desde
    and g.clave = any (public.cfx_modulos_de_app()) and public.cfx_modulo(g.clave)
    and (g.oculto is not true or public.cfx_modulo_ve(g.clave, n))  -- G216 🙈
    and not public.cfx_modulo_derecho(g.clave, n) and not public.cfx_modulo_plan(g.clave, n)  -- G229: a quien ya lo tiene no se le promociona
    and v.clic is null and v.no_mas is null
$$;
-- Lo que paga ESTE negocio por el módulo (o null: ya lo usa, es gratis o no se vende).
create or replace function public.cfx_lanzamiento_precio(k text, n uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p jsonb;
begin
  if public.cfx_modulo_de(k, n) or not public.cfx_venta_activa(k) or public.cfx_modulo_nota(k) is not null
     or public.cfx_campana_puede(k, n) or public.cfx_modulo_oferta_meses(k, n) is not null then return null; end if;
  p := public.cfx_modulo_precio_neg(k, n, null);
  if coalesce((p ->> 'precio')::int, 0) <= 0 then return null; end if;
  return jsonb_build_object('precio', p -> 'precio', 'lista', p -> 'lista', 'lanzamiento', jsonb_typeof(p -> 'lanzamiento') = 'object', 'hasta', nullif(p #>> '{lanzamiento,hasta}', ''));
end $$;
revoke all on function public.cfx_lanzamientos_vivos(uuid, uuid, timestamptz), public.cfx_lanzamiento_precio(text, uuid) from public, anon, authenticated;

create or replace function public.cfx_lanzamientos_para_mi() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid; hoy date := public.cfx_modulos_hoy(); r jsonb; p jsonb;
begin
  if u is null then return null; end if;
  n := public.cfx_negocio_cuenta(u);
  if n is null then return null; end if;
  -- Entre TODOS los lanzamientos: máx. 2 al día y 4 horas desde el último (dos módulos lanzados juntos no salen uno tras otro: se turnan).
  if exists (select 1 from public.cfx_lanzamiento_vistos w where w.cuenta = u
             having max(w.ultima) > now() - interval '4 hours' or sum(w.veces_dia) filter (where w.ultimo_dia = hoy) >= 2) then return null; end if;
  select l.datos into r from public.cfx_lanzamientos_vivos(u, n, now() - interval '7 days') l order by l.veces, l.lanzado_at desc limit 1;
  p := public.cfx_lanzamiento_precio(r ->> 'clave', n);
  if r is not null and p is not null then r := r || jsonb_build_object('precio', p); end if;
  return r;
end $$;

-- Lo que hizo con el pop-up: 'vista' (cuenta 1 vez cada 4 horas) · 'clic' (Ver módulo) · 'no_mas' (No mostrar más) · 'ahora_no' (solo la vista).
create or replace function public.cfx_lanzamiento_marcar(p_clave text, p_que text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid; t timestamptz; hoy date := public.cfx_modulos_hoy(); x int;
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  if p_que not in ('vista', 'clic', 'no_mas', 'ahora_no') then raise exception 'Acción no válida'; end if;
  n := public.cfx_negocio_cuenta(u);
  if n is null then return false; end if;
  select lanzado_at into t from public.cfx_modulos_registro where clave = p_clave and estado = 'activo' and lanzado_at is not null;
  if t is null then return false; end if;
  x := (p_que = 'vista' and not exists (select 1 from public.cfx_lanzamiento_vistos w where w.modulo = p_clave and w.lanzado_at = t and w.cuenta = u and w.ultima > now() - interval '4 hours'))::int;
  insert into public.cfx_lanzamiento_vistos as v (modulo, lanzado_at, cuenta, negocio, veces, veces_dia, ultimo_dia, ultima, clic, no_mas)
  values (p_clave, t, u, n, 1, 1, hoy, now(), case when p_que = 'clic' then now() end, case when p_que = 'no_mas' then now() end)
  on conflict (modulo, lanzado_at, cuenta) do update set
    veces = v.veces + x, ultima = case when x = 1 then now() else v.ultima end, ultimo_dia = case when x = 1 then hoy else v.ultimo_dia end,
    veces_dia = case when x = 0 then v.veces_dia when v.ultimo_dia is distinct from hoy then 1 else v.veces_dia + 1 end,
    clic = coalesce(v.clic, excluded.clic),
    no_mas = coalesce(v.no_mas, excluded.no_mas);
  return true;
end $$;
revoke all on function public.cfx_lanzamientos_para_mi(), public.cfx_lanzamiento_marcar(text, text) from public, anon;
grant execute on function public.cfx_lanzamientos_para_mi(), public.cfx_lanzamiento_marcar(text, text) to authenticated;

-- ⏰ Cron cada 10 min: lanza lo programado (lanzar_el <= ahora). Sin pg_cron: queda el botón 🚀 Lanzar del CM.
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-lanzamientos';
  perform cron.schedule('cfx-lanzamientos', '*/10 * * * *', 'select public.cfx_modulos_lanzar_programados()');
exception when others then
  raise notice 'Lanzamientos programados sin cron (%).', sqlerrm;
end $$;

-- ═══════════ G210 📊 MÉTRICAS POR LANZAMIENTO (parte 5) ═══════════
-- Por cada lanzamiento (cfx_lanzamientos): cuántas cuentas vieron el pop-up, cuántas vistas, "Ver módulo", "No mostrar más", y negocios
-- que lo probaron / compraron a 7 y 30 días (cfx_modulos_historial: origen 'prueba' / 'pago'). A los 7 días queda un aviso en el CM
-- (CM → Control → 🧩 Módulos → 🚀 Lanzamientos): "📊 <módulo> en <app>: resultados · ¿lanzas el siguiente?" hasta que Josué toca ✓ Visto.
alter table public.cfx_lanzamientos add column if not exists revisado timestamptz;  -- ✓ Visto (aviso de los 7 días)
create or replace function public.cfx_lanzamientos_metricas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  perform <CHK>;
  select jsonb_build_object(
      'lista', coalesce(jsonb_agg(x order by x.lanzado_at desc), '[]'),
      'avisos', coalesce(jsonb_agg(x order by x.lanzado_at) filter (where x.dias >= 7 and x.revisado is null), '[]'),
      'siguiente', (select jsonb_build_object('clave', g.clave, 'nombre', coalesce(g.nombre, g.clave), 'icono', g.icono, 'lanzar_el', g.lanzar_el)
                    from public.cfx_modulos_registro g where g.estado = 'espera' and g.oculto is not true
                    order by g.orden_lanzamiento nulls last, g.clave limit 1))
    into r
  from (
    select l.id, l.modulo, coalesce(g.nombre, l.modulo) nombre, g.icono, l.lanzado_at, l.revisado,
      floor(extract(epoch from now() - l.lanzado_at) / 86400)::int dias,
      (g.estado = 'activo' and g.lanzado_at = l.lanzado_at) vigente,
      coalesce(v.vieron, 0) vieron, coalesce(v.vistas, 0) vistas, coalesce(v.clics, 0) clics, coalesce(v.no_mas, 0) no_mas,
      coalesce(h.pruebas_7, 0) pruebas_7, coalesce(h.pruebas_30, 0) pruebas_30, coalesce(h.compras_7, 0) compras_7, coalesce(h.compras_30, 0) compras_30,
      coalesce(h.compras_popup, 0) compras_popup
    from (select * from public.cfx_lanzamientos order by lanzado_at desc limit 30) l
    left join public.cfx_modulos_registro g on g.clave = l.modulo
    left join lateral (select count(*) vieron, sum(t.veces) vistas, count(t.clic) clics, count(t.no_mas) no_mas
                       from public.cfx_lanzamiento_vistos t where t.modulo = l.modulo and t.lanzado_at = l.lanzado_at) v on true
    left join lateral (select
        count(distinct m.negocio) filter (where m.origen = 'prueba' and m.creado < l.lanzado_at + interval '7 days') pruebas_7,
        count(distinct m.negocio) filter (where m.origen = 'prueba') pruebas_30,
        count(distinct m.negocio) filter (where m.origen = 'pago' and m.creado < l.lanzado_at + interval '7 days') compras_7,
        count(distinct m.negocio) filter (where m.origen = 'pago') compras_30,
        count(distinct m.negocio) filter (where m.origen = 'pago' and exists (select 1 from public.cfx_lanzamiento_vistos t
          where t.modulo = l.modulo and t.lanzado_at = l.lanzado_at and t.negocio = m.negocio and t.clic is not null)) compras_popup
      from public.cfx_modulos_historial m
      where m.modulo = l.modulo and m.accion in ('alta', 'cambio')
        and m.creado >= l.lanzado_at and m.creado < l.lanzado_at + interval '30 days') h on true
  ) x;
  return r;
end $$;
revoke all on function public.cfx_lanzamientos_metricas() from public, anon;
grant execute on function public.cfx_lanzamientos_metricas() to authenticated;
-- ✓ Visto: el aviso de los 7 días deja de salir (las métricas quedan en 🚀 Lanzados).
create or replace function public.cfx_lanzamiento_revisado(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  update public.cfx_lanzamientos set revisado = now() where id = p_id and revisado is null;
  return public.cfx_modulos_cm();
end $$;
revoke all on function public.cfx_lanzamiento_revisado(bigint) from public, anon;
grant execute on function public.cfx_lanzamiento_revisado(bigint) to authenticated;

-- ═══════════ G233 📈 TU NEGOCIO CRECE: un consejo de compra cuando de verdad le sirve ═══════════
-- Solo al dueño. Dos casos: ⭐ va llegando al límite de su plan Free (80 % o más) → Pro; 🧩 su movimiento pide un módulo YA LANZADO que no tiene → ese módulo.
-- Lo apagado o en espera nunca se ofrece. Máx. 1 consejo cada 7 días, cada uno hasta 3 veces, nunca el mismo día que un 🚀 lanzamiento, y "No mostrar más" lo apaga.
-- Gancho de la app: cfx_crece_app(negocio) → {"uso": [{"t": "clientes", "n": 45, "de": 50}], "senales": [{"modulo": "sellos", "motivo": "Ya tienes 30 clientes"}]}
-- (uso solo importa en Free; señales en orden: la primera manda). Sin gancho: nada.
create table if not exists public.cfx_crece_vistos (
  cuenta  uuid not null,
  clave   text not null,                 -- módulo, o 'plan'
  veces   int not null default 0,
  ultima  timestamptz,
  clic    timestamptz,
  no_mas  timestamptz,
  primary key (cuenta, clave)
);
alter table public.cfx_crece_vistos enable row level security;
revoke all on public.cfx_crece_vistos from anon, authenticated;

-- G235: el consejo en sí (sin mirar cada cuánto) lo usan cfx_crece_para_mi y el turno único de avisos (avisos.sql).
create or replace function public.cfx_crece_consejo(u uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid; g jsonb; x jsonb; k text; p jsonb; m record; pct int; d int;
begin
  if u is null or to_regprocedure('public.cfx_crece_app(uuid)') is null then return null; end if;
  n := public.cfx_negocio_cuenta(u);
  if n is null or public.cfx_negocio_dueno(n) is distinct from u or not public.cfx_venta_on() then return null; end if;
  execute 'select public.cfx_crece_app($1)' into g using n;
  if jsonb_typeof(g) is distinct from 'object' then return null; end if;
  d := greatest(0, least(90, coalesce((public.cfx_venta() ->> 'descuento_premium')::int, 0)));
  if not public.cfx_negocio_premium(n) and not exists (select 1 from public.cfx_crece_vistos v where v.cuenta = u and v.clave = 'plan' and (v.no_mas is not null or v.veces >= 3)) then
    select e, (100 * (e ->> 'n')::numeric / (e ->> 'de')::numeric)::int into x, pct from jsonb_array_elements(coalesce(g -> 'uso', '[]')) e
      where coalesce((e ->> 'de')::numeric, 0) > 0 and (e ->> 'n')::numeric >= 0.8 * (e ->> 'de')::numeric
      order by (e ->> 'n')::numeric / (e ->> 'de')::numeric desc limit 1;
    if x is not null then
      return jsonb_build_object('crece', true, 'clave', 'plan', 'motivo', 'Llevas ' || (x ->> 'n') || ' de ' || (x ->> 'de') || ' ' || (x ->> 't') || ' de tu plan gratis.', 'descuento', d);
    end if;
  end if;
  for x in select e from jsonb_array_elements(coalesce(g -> 'senales', '[]')) e loop
    k := x ->> 'modulo';
    continue when k is null or not k = any (public.cfx_modulos_de_app()) or not public.cfx_modulo(k) or public.cfx_modulo_espera(k) or public.cfx_modulo_oculto(k)
      or not public.cfx_venta_activa(k) or public.cfx_modulo_nota(k) is not null or public.cfx_modulo_de(k, n)
      or exists (select 1 from public.cfx_crece_vistos v where v.cuenta = u and v.clave = k and (v.no_mas is not null or v.veces >= 3));
    p := public.cfx_modulo_precio_neg(k, n, null);
    continue when coalesce((p ->> 'precio')::int, 0) <= 0;
    select coalesce(r.nombre, c.nombre, r.clave) nombre, coalesce(r.detalle, c.detalle, '') detalle, r.icono into m
      from public.cfx_modulos_registro r left join public.cfx_modulos_catalogo() c on c.clave = r.clave where r.clave = k;
    return jsonb_build_object('crece', true, 'clave', k, 'nombre', m.nombre, 'detalle', m.detalle, 'icono', m.icono, 'motivo', x ->> 'motivo', 'tiene', false,
      'precio', jsonb_build_object('precio', p -> 'precio', 'lista', p -> 'lista', 'lanzamiento', jsonb_typeof(p -> 'lanzamiento') = 'object', 'hasta', nullif(p #>> '{lanzamiento,hasta}', '')));
  end loop;
  return null;
exception when others then perform public.cfx_error_sql('cfx_crece_consejo', sqlerrm, sqlstate); return null;
end $$;
revoke all on function public.cfx_crece_consejo(uuid) from public, anon, authenticated;
create or replace function public.cfx_crece_para_mi() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when exists (select 1 from public.cfx_crece_vistos v where v.cuenta = auth.uid() and v.ultima > now() - interval '7 days')
     or exists (select 1 from public.cfx_lanzamiento_vistos w where w.cuenta = auth.uid() and w.ultimo_dia = public.cfx_modulos_hoy()) then null
    else public.cfx_crece_consejo(auth.uid()) end
$$;

create or replace function public.cfx_crece_marcar(p_clave text, p_que text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  if p_que not in ('vista', 'clic', 'no_mas', 'ahora_no') then raise exception 'Acción no válida'; end if;
  if p_clave is distinct from 'plan' and not coalesce(p_clave = any (public.cfx_modulos_de_app()), false) then return false; end if;
  insert into public.cfx_crece_vistos as v (cuenta, clave, veces, ultima, clic, no_mas)
  values (u, p_clave, 1, now(), case when p_que = 'clic' then now() end, case when p_que = 'no_mas' then now() end)
  on conflict (cuenta, clave) do update set veces = v.veces + (p_que = 'vista')::int, ultima = now(),
    clic = coalesce(v.clic, excluded.clic), no_mas = coalesce(v.no_mas, excluded.no_mas);
  return true;
end $$;
revoke all on function public.cfx_crece_para_mi(), public.cfx_crece_marcar(text, text) from public, anon;
grant execute on function public.cfx_crece_para_mi(), public.cfx_crece_marcar(text, text) to authenticated;
