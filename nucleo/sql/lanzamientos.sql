
-- ═══════════ G210 🚀 POP-UP DE LANZAMIENTO (parte 3) ═══════════
-- Cuando Josué lanza un módulo (CM → Control → 🧩 Módulos → 🚀 Lanzamientos, o programado), los dueños y su equipo de ESTA app lo ven
-- en un pop-up al abrir la app (núcleo ayuda.js): máx. 3 veces en días distintos, 1 por apertura (el más nuevo), y deja de salir con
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
  veces      int not null default 0,      -- cuántos días distintos lo vio (máx. 3)
  ultimo_dia date,
  clic       timestamptz,                 -- tocó "Ver módulo"
  no_mas     timestamptz,                 -- tocó "No mostrar más"
  primera    timestamptz not null default now(),
  primary key (modulo, lanzado_at, cuenta)
);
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
-- hace ≤ 30 días que sigue activo y prendido, < 3 veces, nunca 2 veces el mismo día, sin "Ver"/"No mostrar más". El más nuevo primero.
create or replace function public.cfx_lanzamientos_para_mi() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid; hoy date := public.cfx_modulos_hoy(); r jsonb;
begin
  if u is null then return null; end if;
  n := public.cfx_negocio_cuenta(u);
  if n is null then return null; end if;
  select jsonb_build_object('clave', g.clave, 'nombre', coalesce(g.nombre, c.nombre, g.clave), 'detalle', coalesce(g.detalle, c.detalle, ''),
      'icono', g.icono, 'lanzado_at', g.lanzado_at, 'veces', coalesce(v.veces, 0), 'tiene', public.cfx_modulo_de(g.clave, n))
    into r
  from public.cfx_modulos_registro g
  left join public.cfx_modulos_catalogo() c on c.clave = g.clave
  left join public.cfx_lanzamiento_vistos v on v.modulo = g.clave and v.lanzado_at = g.lanzado_at and v.cuenta = u
  where g.estado = 'activo' and g.prendido and g.lanzado_at is not null and g.lanzado_at > now() - interval '30 days'
    and g.clave = any (public.cfx_modulos_de_app()) and public.cfx_modulo(g.clave)
    and (g.oculto is not true or public.cfx_modulo_ve(g.clave, n))  -- G216 🙈
    and not public.cfx_modulo_derecho(g.clave, n) and not public.cfx_modulo_plan(g.clave, n)  -- G229: a quien ya lo tiene no se le promociona
    and coalesce(v.veces, 0) < 3 and v.clic is null and v.no_mas is null and (v.ultimo_dia is null or v.ultimo_dia < hoy)
  order by g.lanzado_at desc
  limit 1;
  return r;
end $$;

-- Lo que hizo con el pop-up: 'vista' (cuenta 1 vez por día) · 'clic' (Ver módulo) · 'no_mas' (No mostrar más) · 'ahora_no' (solo la vista).
create or replace function public.cfx_lanzamiento_marcar(p_clave text, p_que text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid; t timestamptz; hoy date := public.cfx_modulos_hoy();
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  if p_que not in ('vista', 'clic', 'no_mas', 'ahora_no') then raise exception 'Acción no válida'; end if;
  n := public.cfx_negocio_cuenta(u);
  if n is null then return false; end if;
  select lanzado_at into t from public.cfx_modulos_registro where clave = p_clave and estado = 'activo' and lanzado_at is not null;
  if t is null then return false; end if;
  insert into public.cfx_lanzamiento_vistos as v (modulo, lanzado_at, cuenta, negocio, veces, ultimo_dia, clic, no_mas)
  values (p_clave, t, u, n, 1, hoy, case when p_que = 'clic' then now() end, case when p_que = 'no_mas' then now() end)
  on conflict (modulo, lanzado_at, cuenta) do update set
    veces = case when v.ultimo_dia is distinct from hoy then least(v.veces + 1, 3) else v.veces end,
    ultimo_dia = hoy,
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
