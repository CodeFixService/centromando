
-- ═══════════ G235 🔔 MOTOR ÚNICO DE AVISOS (parte 1) ═══════════
-- Un solo turno para todo lo que promociona o cuenta novedades: 🚀 lanzamientos, 📣 anuncios, 📈 "Tu negocio crece" y promos del negocio.
-- cfx_avisos_para_mi() dice qué le toca a esta persona AHORA y cómo: 'popup' (el primero del día) o 'tarjeta' (los demás).
-- Los avisos de PAGO no pasan por aquí (van por cfx_avisar): ni el máximo, ni la pausa, ni el silencio los frenan.
-- Sumar un tipo nuevo: 1) su prioridad en cfx_avisos_prioridad · 2) su "union all" en cfx_avisos_candidatos · 3) su caso en cfx_aviso_marcar.
-- La clave es 'tipo:id' o 'tipo:id:ciclo' (ciclo = si se relanza, parte de cero). Lo ya visto o apagado en las tablas viejas se respeta.
create table if not exists public.cfx_avisos_vistos (
  cuenta     uuid not null,
  clave      text not null check (length(clave) <= 160),
  negocio    uuid,
  veces      int not null default 0,
  veces_dia  int not null default 0,      -- cuántas de ellas en ultimo_dia
  ultimo_dia date,
  primera    timestamptz,
  ultima     timestamptz,
  despues    int not null default 0,      -- cuántas ✕ (a la segunda no sale más)
  clic       timestamptz,
  no_mas     timestamptz,
  primary key (cuenta, clave)
);
alter table public.cfx_avisos_vistos add column if not exists demo timestamptz;  -- parte 3: tocó ▶️ Ver demo (no lo apaga)
create index if not exists cfx_avisos_vistos_clave on public.cfx_avisos_vistos (clave);
create table if not exists public.cfx_avisos_prefs (cuenta uuid primary key, promos boolean not null default true, cambiado timestamptz not null default now());
alter table public.cfx_avisos_vistos enable row level security;
alter table public.cfx_avisos_prefs enable row level security;
revoke all on public.cfx_avisos_vistos, public.cfx_avisos_prefs from anon, authenticated;

-- ---------- Configuración (cfx_config 'avisos'): general de ESTA app + excepciones por tipo y por aviso ----------
-- {max_dia, horas, dias, desde, hasta, push_dia, pausa, tipos: {lanzamiento: {dias, horas, pausa}}, avisos: {"lanzamiento:sellos": {dias, horas, pausa}}}
-- Siempre completa y dentro de rango, aunque lo guardado esté malo: nunca deja la app sin turno ni la llena de avisos.
create or replace function public.cfx_avisos_num(v jsonb, k text, def int, mi int, ma int) returns int
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v -> k) = 'number' then greatest(mi, least(ma, round(least(1000, greatest(-1000, (v ->> k)::numeric)))::int)) else def end
$$;
create or replace function public.cfx_avisos_norma(c jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'max_dia', public.cfx_avisos_num(c, 'max_dia', 3, 0, 10), 'horas', public.cfx_avisos_num(c, 'horas', 4, 0, 72), 'dias', public.cfx_avisos_num(c, 'dias', 7, 1, 60),
    'desde', public.cfx_avisos_num(c, 'desde', 9, 0, 23), 'hasta', public.cfx_avisos_num(c, 'hasta', 21, 1, 24), 'push_dia', public.cfx_avisos_num(c, 'push_dia', 1, 0, 3),
    'pausa', coalesce(c -> 'pausa' = 'true'::jsonb, false),
    'tipos', case when jsonb_typeof(c -> 'tipos') = 'object' then c -> 'tipos' else '{}' end,
    'avisos', case when jsonb_typeof(c -> 'avisos') = 'object' then c -> 'avisos' else '{}' end)
$$;
create or replace function public.cfx_avisos_cfg() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.cfx_avisos_norma(coalesce((select valor from public.cfx_config where clave = 'avisos'), '{}'))
$$;
-- La regla que rige para un aviso: la suya → la de su tipo → la general.
create or replace function public.cfx_aviso_regla(c jsonb, p_clave text) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('dias', public.cfx_avisos_num(a, 'dias', public.cfx_avisos_num(t, 'dias', (c ->> 'dias')::int, 1, 60), 1, 60),
    'horas', public.cfx_avisos_num(a, 'horas', public.cfx_avisos_num(t, 'horas', (c ->> 'horas')::int, 0, 72), 0, 72),
    'pausa', coalesce(t -> 'pausa' = 'true'::jsonb, false) or coalesce(a -> 'pausa' = 'true'::jsonb, false))
  from (select c -> 'tipos' -> split_part(p_clave, ':', 1) t, c -> 'avisos' -> (split_part(p_clave, ':', 1) || ':' || split_part(p_clave, ':', 2)) a) x
$$;
-- Prioridad (menor = primero). Si chocan, sale primero el de menor número.
create or replace function public.cfx_avisos_prioridad(p_tipo text) returns int
language sql immutable set search_path = '' as $$
  select case p_tipo when 'ultimo' then 10 when 'lanzamiento' then 20 when 'temporada' then 30 when 'proximo' then 40 when 'novedad' then 50
    when 'anuncio' then 55 when 'crece' then 60 when 'promo' then 65 when 'feriado' then 70 else 99 end
$$;
create or replace function public.cfx_avisos_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return public.cfx_avisos_cfg() || jsonb_build_object('silenciados', (select count(*) from public.cfx_avisos_prefs where not promos));
end $$;
-- Guarda solo lo que viene (lo demás queda como estaba). 'tipos' y 'avisos' se reemplazan enteros si vienen.
create or replace function public.cfx_avisos_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb;
begin
  perform <CHK>;
  if jsonb_typeof(p) is distinct from 'object' or length(p::text) > 20000 then raise exception 'Datos no válidos'; end if;
  perform pg_advisory_xact_lock(hashtext('cfx_avisos_cfg'));
  c := public.cfx_avisos_norma(public.cfx_avisos_cfg() || p);
  if (c ->> 'desde')::int >= (c ->> 'hasta')::int then raise exception 'La hora de término debe ser después de la de inicio'; end if;
  insert into public.cfx_config (clave, valor) values ('avisos', c) on conflict (clave) do update set valor = excluded.valor;
  perform public.cfx_anotar('avisos', case when (c ->> 'pausa')::boolean then 'Avisos en pausa' else 'Avisos: máx. ' || (c ->> 'max_dia') || ' al día, cada ' || (c ->> 'horas') || ' h, ' || (c ->> 'desde') || ' a ' || (c ->> 'hasta') || ' h' end);
  return public.cfx_avisos_admin();
end $$;

-- ---------- Interruptor de la persona: "Promos y novedades" ----------
create or replace function public.cfx_avisos_pref() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('promos', coalesce((select promos from public.cfx_avisos_prefs where cuenta = auth.uid()), true),
    'silenciados', coalesce((select jsonb_agg(jsonb_build_object('n', s.negocio, 'nombre', coalesce((select x ->> 'nombre' from jsonb_array_elements(public.cfx_promo_negocios(auth.uid())) x where x ->> 'n' = s.negocio::text limit 1), 'Un negocio')) order by s.at desc)
      from public.cfx_promo_silencio s where s.cuenta = auth.uid()), '[]'))
$$;
create or replace function public.cfx_avisos_pref_guardar(p_promos boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into public.cfx_avisos_prefs (cuenta, promos) values (auth.uid(), coalesce(p_promos, true)) on conflict (cuenta) do update set promos = excluded.promos, cambiado = now();
  return public.cfx_avisos_pref();
end $$;

-- ---------- ✨ Funcionalidades nuevas (parte 2): Josué marca cuáles valen un aviso; varias juntas = UN aviso ----------
-- Si la versión aún no se libera, queda en espera (publicado null) y sale sola al liberarla (cfx_avisar_version, admin.sql): nunca dos avisos por lo mismo.
create table if not exists public.cfx_novedades (
  id        uuid primary key,
  version   text not null default '' check (version ~ '^([0-9]+(\.[0-9]+){0,3})?$'),
  publico   text not null default 'negocios' check (publico in ('todos', 'negocios', 'clientes', 'premium', 'gratis')),
  items     jsonb not null check (jsonb_typeof(items) = 'array'),   -- [{t, d, ico, link}] (1 a 6)
  desde     date not null,
  hasta     date not null,
  publicado timestamptz,
  creado    timestamptz not null default now()
);
alter table public.cfx_novedades enable row level security;
revoke all on public.cfx_novedades from anon, authenticated;
-- Limpia la lista que llega del Centro de Mando (o avisa qué está mal).
create or replace function public.cfx_novedad_items(p jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare x jsonb; r jsonb := '[]'; k text;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) = 0 then raise exception 'Agrega al menos una novedad'; end if;
  if jsonb_array_length(p) > 6 then raise exception 'Máximo 6 novedades por aviso'; end if;
  for x in select * from jsonb_array_elements(p) loop
    if trim(coalesce(x ->> 't', '')) = '' then raise exception 'Cada novedad necesita un nombre'; end if;
    k := trim(coalesce(x ->> 'link', ''));
    if k <> '' and (length(k) > 300 or k !~ '^(https://|/|#)') then raise exception 'El link debe partir con https://, / o #'; end if;
    r := r || jsonb_build_object('t', left(trim(x ->> 't'), 60), 'd', left(trim(coalesce(x ->> 'd', '')), 140), 'ico', left(trim(coalesce(x ->> 'ico', '')), 8), 'link', k);
  end loop;
  return r;
end $$;
-- Publicar (o corregir, con el mismo id). Con una versión que aún no se avisa → espera a que se libere. Otra en espera para el mismo público → se juntan.
create or replace function public.cfx_novedad_publicar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i uuid := nullif(p ->> 'id', '')::uuid; v text := trim(coalesce(p ->> 'version', '')); pu text := coalesce(nullif(p ->> 'publico', ''), 'negocios'); it jsonb; ot jsonb;
  de date := nullif(p ->> 'desde', '')::date; ha date := nullif(p ->> 'hasta', '')::date; hoy date := public.cfx_modulos_hoy(); espera boolean; pb timestamptz;
begin
  perform <CHK>;
  if i is null then raise exception 'Datos no válidos'; end if;
  if pu not in ('todos', 'negocios', 'clientes', 'premium', 'gratis') then raise exception 'Público no válido'; end if;
  if v !~ '^([0-9]+(\.[0-9]+){0,3})?$' then raise exception 'Versión no válida'; end if;
  if de is null or ha is null then raise exception 'Faltan las fechas'; end if;
  if ha < de or ha < hoy then raise exception 'La fecha de término ya pasó o es antes del inicio'; end if;
  if ha - de > 60 then raise exception 'Máximo 60 días'; end if;
  it := public.cfx_novedad_items(p -> 'items');
  perform pg_advisory_xact_lock(hashtext('cfx_novedades'));
  select publicado into pb from public.cfx_novedades where id = i;
  espera := pb is null and v <> '' and not exists (select 1 from public.cfx_versiones where version = v);
  if espera then  -- varias juntas = un solo aviso
    for ot in select n.items from public.cfx_novedades n where n.publicado is null and n.publico = pu and n.id <> i loop
      it := it || coalesce((select jsonb_agg(y) from jsonb_array_elements(ot) y where not exists (select 1 from jsonb_array_elements(it) z where lower(z ->> 't') = lower(y ->> 't'))), '[]');
    end loop;
    if jsonb_array_length(it) > 6 then raise exception 'Ya hay novedades en espera: juntas pasan de 6. Quita alguna'; end if;
    delete from public.cfx_novedades where publicado is null and publico = pu and id <> i;
  end if;
  insert into public.cfx_novedades (id, version, publico, items, desde, hasta, publicado) values (i, v, pu, it, de, ha, case when espera then null else now() end)
  on conflict (id) do update set version = excluded.version, publico = excluded.publico, items = excluded.items, desde = excluded.desde, hasta = excluded.hasta,
    publicado = coalesce(public.cfx_novedades.publicado, excluded.publicado);
  perform public.cfx_anotar('novedades', left(case when espera then 'En espera de la v' || v else 'Publicada' end || ': ' || (select string_agg(y ->> 't', ' · ') from jsonb_array_elements(it) y), 300));
  return jsonb_build_object('id', i, 'espera', espera, 'novedades', jsonb_array_length(it));
end $$;
create or replace function public.cfx_novedad_quitar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  delete from public.cfx_novedades where id = p_id;
  if found then perform public.cfx_anotar('novedades', 'Aviso de novedades quitado'); end if;
end $$;
create or replace function public.cfx_novedades_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return coalesce((select jsonb_agg(to_jsonb(n) || jsonb_build_object('vistas', v.vistas, 'clics', v.clics) order by n.publicado desc nulls first, n.creado desc)
    from (select * from public.cfx_novedades order by publicado desc nulls first, creado desc limit 30) n
    cross join lateral (select count(*) filter (where w.veces > 0) vistas, count(w.clic) clics from public.cfx_avisos_vistos w
      where w.clave = 'novedad:' || n.id || ':' || extract(epoch from n.publicado)::bigint) v), '[]');
end $$;
-- Al liberar la versión p_version: publica lo que esperaba por ella (o por una anterior) y devuelve a quiénes les saldrá esa tarjeta,
-- para que no reciban además "Nueva versión". Si los avisos están en pausa no quita a nadie. Un error aquí nunca frena el aviso de versión.
create or replace function public.cfx_novedades_liberar(p_version text) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.cfx_avisos_cfg(); hoy date := public.cfx_modulos_hoy(); n record; r uuid[] := '{}'; clv text;
begin
  for n in update public.cfx_novedades set publicado = now(), hasta = greatest(desde, hoy) + (hasta - desde), desde = greatest(desde, hoy)
           where publicado is null and string_to_array(version, '.')::int[] <= string_to_array(p_version, '.')::int[] returning * loop
    clv := 'novedad:' || n.id;
    continue when n.desde > hoy or (c ->> 'pausa')::boolean or (c ->> 'max_dia')::int = 0 or (public.cfx_aviso_regla(c, clv) ->> 'pausa')::boolean;
    r := r || array(select d from public.cfx_destinatarios(n.publico) d where not exists (select 1 from public.cfx_avisos_prefs f where f.cuenta = d and not f.promos));
  end loop;
  return r;
exception when others then
  perform public.cfx_error_sql('cfx_novedades_liberar', sqlerrm, sqlstate);
  return '{}';
end $$;

-- ---------- 🔜 Próximamente (parte 3) ----------
-- Módulo 📅 programado que sale en los próximos N días (N = "días" del tipo 'proximo' en 🔔 Avisos; 7 de fábrica). El cron (cfx_modulos_anunciar, cada 10 min)
-- deja anotado en la ficha lo que se anuncia y RECIÉN AHÍ se muestra: así alcanza a corregirse un error de tipeo. Desde entonces no puede salir más caro.
-- Cambia la fecha → se corrige solo (se lee de lanzar_el). Se cancela → se retira. Al lanzarse pasa solo a 'lanzamiento'.
create table if not exists public.cfx_modulos_avisame (  -- 🔔 "Avísame cuando salga"
  modulo  text not null,
  cuenta  uuid not null,
  negocio uuid,
  creado  timestamptz not null default now(),
  avisado timestamptz,
  primary key (modulo, cuenta)
);
alter table public.cfx_modulos_avisame enable row level security;
revoke all on public.cfx_modulos_avisame from anon, authenticated;

-- La demo se arma con el nombre y el "para qué sirve": sin eso saldría vacía.
create or replace function public.cfx_modulo_demo_ok(p_clave text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.cfx_modulos_registro r left join public.cfx_modulos_catalogo() c on c.clave = r.clave
                 where r.clave = p_clave and trim(coalesce(nullif(r.detalle, ''), c.detalle, '')) <> '') then
    raise exception 'La demo saldría vacía: escribe para qué sirve en su ficha'; end if;
end $$;
-- Con qué precio sale (o salió) según su ficha, sin descuentos personales: {precio, lista, lanzamiento, hasta}. Null = gratis, sin precio o venta apagada.
create or replace function public.cfx_modulo_precio_salida(p_clave text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r public.cfx_modulos_registro; dia date; n int; l int; h date;
begin
  select * into r from public.cfx_modulos_registro where clave = p_clave;
  if r.clave is null or public.cfx_modulo_gratis(p_clave) or not public.cfx_venta_on() then return null; end if;
  dia := greatest(public.cfx_modulos_hoy(), (r.lanzar_el at time zone 'America/Santiago')::date);
  n := case when r.precio_prox is not null and r.precio_desde <= dia then r.precio_prox else public.cfx_modulo_lista(p_clave) end;
  if n < 1 then return null; end if;
  if jsonb_typeof(r.lanzamiento) = 'object' then l := (r.lanzamiento ->> 'precio')::int; h := nullif(r.lanzamiento ->> 'hasta', '')::date; end if;
  if l between 1 and n - 1 and (h is null or h >= dia) then return jsonb_build_object('precio', l, 'lista', n, 'lanzamiento', true, 'hasta', h); end if;
  return jsonb_build_object('precio', n, 'lista', n, 'lanzamiento', false, 'hasta', null);
end $$;
-- 🔒 Lo máximo que puede costar por haberse anunciado (null = sin tope): hasta el día anunciado o, sin fecha, 7 días desde que sale.
-- Si se canceló, el tope sigue 30 días (cancelar y relanzar más caro no lo salta).
create or replace function public.cfx_modulo_tope(p_clave text) returns int
language sql stable security definer set search_path = '' as $$
  select (r.anuncio ->> 'precio')::int from public.cfx_modulos_registro r
  where r.clave = p_clave and r.anuncio is not null and coalesce((r.anuncio ->> 'retirado')::timestamptz, now()) > now() - interval '30 days'
    and (r.estado = 'espera' or r.lanzado_at is null or public.cfx_modulos_hoy() <= coalesce((r.anuncio ->> 'hasta')::date, (r.lanzado_at at time zone 'America/Santiago')::date + 6))
$$;
-- Frena un cambio del Centro de Mando que lo deje más caro que lo anunciado. (Al lanzar no frena nada: ahí manda el tope de cfx_modulo_precio_neg.)
create or replace function public.cfx_modulo_anuncio_ok(p_clave text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare t int := public.cfx_modulo_tope(p_clave); p jsonb; h date;
begin
  if t is null then return; end if;
  p := public.cfx_modulo_precio_salida(p_clave);
  if (p ->> 'precio')::int > t then raise exception 'Ya se anunció a $%: no puede salir más caro', t; end if;
  select (anuncio ->> 'hasta')::date into h from public.cfx_modulos_registro where clave = p_clave;
  if (p ->> 'hasta')::date < h and (p ->> 'lista')::int > t then raise exception 'Ya se anunció a $% hasta el %: no se puede acortar', t, to_char(h, 'DD-MM-YYYY'); end if;
end $$;
-- Cron: anota lo que entra en la ventana de anuncio (5 minutos después del último cambio) y, si bajó el precio, el más bajo queda como tope.
create or replace function public.cfx_modulos_anunciar() returns int
language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.cfx_avisos_cfg(); r record; p jsonb; a jsonb; pr int; n int := 0;
begin
  for r in select g.clave, g.anuncio from public.cfx_modulos_registro g
           where g.estado = 'espera' and g.oculto is not true and g.lanzar_el > now() and coalesce(g.editado, g.creado) <= now() - interval '5 minutes'
             and (g.lanzar_el at time zone 'America/Santiago')::date - public.cfx_modulos_hoy() <= (public.cfx_aviso_regla(c, 'proximo:' || g.clave) ->> 'dias')::int for update loop
    p := public.cfx_modulo_precio_salida(r.clave);
    a := case when coalesce((r.anuncio ->> 'retirado')::timestamptz, now()) > now() - interval '30 days' then r.anuncio end;
    pr := least((a ->> 'precio')::int, (p ->> 'precio')::int);
    a := jsonb_build_object('at', case when a is null or a ? 'retirado' then to_jsonb(now()) else a -> 'at' end, 'precio', pr,
      'hasta', case when a is null or pr < (a ->> 'precio')::int then p ->> 'hasta' else greatest(a ->> 'hasta', p ->> 'hasta') end);
    if a is distinct from r.anuncio then update public.cfx_modulos_registro set anuncio = a where clave = r.clave; n := n + 1; end if;
  end loop;
  return n;
end $$;
-- Lo que se cuenta de un módulo programado (con o sin anuncio todavía: la vista previa del Centro de Mando también lo usa).
create or replace function public.cfx_modulo_proximo(p_clave text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('clave', r.clave, 'nombre', coalesce(nullif(r.nombre, ''), c.nombre, r.clave), 'detalle', coalesce(nullif(r.detalle, ''), c.detalle, ''), 'icono', r.icono,
    'lanzar_el', r.lanzar_el, 'dia', d.dia, 'dias', d.dia - public.cfx_modulos_hoy(), 'precio', public.cfx_modulo_precio_salida(r.clave))
  from public.cfx_modulos_registro r left join public.cfx_modulos_catalogo() c on c.clave = r.clave
  cross join lateral (select (r.lanzar_el at time zone 'America/Santiago')::date dia) d
  where r.clave = p_clave and r.lanzar_el is not null
$$;
-- Los que este negocio ve como "Próximamente": ya anunciados, dentro de sus días y que no tiene ni compró antes.
create or replace function public.cfx_proximos_vivos(n uuid) returns table (clave text, ciclo bigint, lanzar_el timestamptz, rubros text[])
language sql stable security definer set search_path = '' as $$
  select r.clave, extract(epoch from (r.anuncio ->> 'at')::timestamptz)::bigint, r.lanzar_el, r.rubros
  from public.cfx_modulos_registro r cross join (select public.cfx_avisos_cfg() c) x
  where n is not null and r.estado = 'espera' and r.oculto is not true and r.lanzar_el > now() and r.anuncio is not null and not r.anuncio ? 'retirado'
    and (r.lanzar_el at time zone 'America/Santiago')::date - public.cfx_modulos_hoy() <= (public.cfx_aviso_regla(x.c, 'proximo:' || r.clave) ->> 'dias')::int
    and not public.cfx_modulo_de(r.clave, n) and not public.cfx_modulo_derecho(r.clave, n) and not public.cfx_modulo_plan(r.clave, n)
    and not exists (select 1 from public.cfx_modulos_historial h where h.negocio = n and h.modulo = r.clave and h.origen = 'pago')
$$;
-- Para 🧩 Módulos: con "¿ya pidió que le avisen?" y el precio solo al dueño. Si algo falla, la tienda abre igual.
create or replace function public.cfx_proximos_tienda(n uuid, u uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d boolean := coalesce(public.cfx_negocio_dueno(n) = u, false);
begin
  return coalesce((select jsonb_agg(case when d then z.x else z.x - 'precio' end || jsonb_build_object('avisame',
      exists (select 1 from public.cfx_modulos_avisame s where s.modulo = v.clave and s.cuenta = u and s.avisado is null)) order by v.lanzar_el, v.clave)
    from public.cfx_proximos_vivos(n) v cross join lateral (select public.cfx_modulo_proximo(v.clave) x) z), '[]');
exception when others then perform public.cfx_error_sql('cfx_proximos_tienda', sqlerrm, sqlstate); return '[]';
end $$;
-- 🔔 "Avísame cuando salga" (p_si = false lo quita). Devuelve cómo quedó.
create or replace function public.cfx_modulo_avisame(p_clave text, p_si boolean default true) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid;
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  if not coalesce(p_si, true) then delete from public.cfx_modulos_avisame where modulo = p_clave and cuenta = u and avisado is null; return false; end if;
  n := public.cfx_negocio_cuenta(u);
  if not exists (select 1 from public.cfx_proximos_vivos(n) v where v.clave = p_clave) then raise exception 'Ese módulo ya no está en Próximamente: míralo en 🧩 Módulos'; end if;
  insert into public.cfx_modulos_avisame (modulo, cuenta, negocio) values (p_clave, u, n) on conflict (modulo, cuenta) do update set negocio = excluded.negocio, creado = now(), avisado = null;
  return true;
end $$;
-- Al lanzar: le llega a cada uno que lo pidió (campana y teléfono), aunque no abra la app. Lo pidió la persona: no cuenta como promo ni mira el silencio.
create or replace function public.cfx_modulo_avisame_enviar(p_clave text) returns int
language plpgsql security definer set search_path = '' as $$
declare s record; nom text; n int := 0;
begin
  if to_regprocedure('public.cfx_avisar(uuid,text,text)') is null then return 0; end if;
  select coalesce(nullif(r.nombre, ''), c.nombre, r.clave) into nom from public.cfx_modulos_registro r left join public.cfx_modulos_catalogo() c on c.clave = r.clave where r.clave = p_clave;
  for s in select a.cuenta, a.negocio from public.cfx_modulos_avisame a where a.modulo = p_clave and a.avisado is null loop
    begin
      if s.negocio is null or not public.cfx_modulo_derecho(p_clave, s.negocio) then
        perform public.cfx_avisar(s.cuenta, '🚀 Ya salió ' || nom, 'Nos pediste avisarte: ya está disponible en 🧩 Módulos.'); n := n + 1;
      end if;
      update public.cfx_modulos_avisame set avisado = now() where modulo = p_clave and cuenta = s.cuenta;
    exception when others then perform public.cfx_error_sql('cfx_modulo_avisame_enviar', sqlerrm, sqlstate);  -- uno que falla no deja al resto sin aviso
    end;
  end loop;
  return n;
end $$;
revoke all on function public.cfx_modulo_demo_ok(text), public.cfx_modulo_precio_salida(text), public.cfx_modulo_tope(text), public.cfx_modulo_anuncio_ok(text), public.cfx_modulos_anunciar(),
  public.cfx_modulo_proximo(text), public.cfx_proximos_vivos(uuid), public.cfx_proximos_tienda(uuid, uuid), public.cfx_modulo_avisame_enviar(text) from public, anon, authenticated;
revoke all on function public.cfx_modulo_avisame(text, boolean) from public, anon;
grant execute on function public.cfx_modulo_avisame(text, boolean) to authenticated;

-- ---------- 🎉 Temporadas y 🇨🇱 feriados (parte 5): el calendario, los textos y el OK de Josué están en temporadas_cal.sql ----------
-- 📲 Lo que ya se mandó al teléfono (clave '' = hoy ya se miró y no había nada que mandar).
create table if not exists public.cfx_avisos_push (cuenta uuid not null, clave text not null, at timestamptz not null default now(), primary key (cuenta, clave));
create index if not exists cfx_avisos_push_clave on public.cfx_avisos_push (clave);
alter table public.cfx_avisos_push enable row level security;
revoke all on public.cfx_avisos_push from anon, authenticated;
create or replace function public.cfx_avisos_push_hoy(u uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.cfx_avisos_push p where p.cuenta = u and p.clave <> '' and (p.at at time zone 'America/Santiago')::date = public.cfx_modulos_hoy()
$$;
-- Las que corren hoy para esta persona. Precio y ofertas: solo el dueño. Con descuento prendido y nada que ofrecerle (ya los pagó o conserva otro precio): no le sale.
-- El equipo no las ve. Un error aquí nunca deja a la persona sin sus otros avisos.
create or replace function public.cfx_temporadas_vivas(u uuid, n uuid, p_modulos boolean) returns table (r_clave text, r_tipo text, r_hasta date, r_datos jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare t public.cfx_temporadas; dueno boolean := n is not null and coalesce(public.cfx_negocio_dueno(n) = u, false); d jsonb; o jsonb;
        desc_on boolean := coalesce((select (valor ->> 'descuentos')::boolean from public.cfx_config where clave = 'temporadas'), false);
begin
  for t in select g.* from public.cfx_temporadas g where g.activa and public.cfx_modulos_hoy() between g.desde and g.hasta loop
    continue when not ((dueno and t.publico in ('duenos', 'ambos')) or (n is null and t.publico in ('clientes', 'ambos')));
    d := public.cfx_temporada_datos(t, dueno); o := null;
    if dueno and t.tipo = 'temporada' and t.pct is not null and desc_on then
      if p_modulos then o := public.cfx_temporada_ofertas(t, n); end if;
      continue when o is null;
      d := d || jsonb_build_object('ofertas', o, 'pct', t.pct);
    end if;
    r_clave := t.tipo || ':' || t.id; r_tipo := t.tipo; r_hasta := t.hasta; r_datos := d || jsonb_build_object('tienda', dueno and p_modulos and t.tipo = 'temporada');
    return next;
  end loop;
exception when others then perform public.cfx_error_sql('cfx_temporadas_vivas', sqlerrm, sqlstate); return;
end $$;
revoke all on function public.cfx_avisos_push_hoy(uuid), public.cfx_temporadas_vivas(uuid, uuid, boolean) from public, anon, authenticated;

-- 🎉 Campañas de un negocio: máximo UN aviso al día por negocio (en la app o al teléfono). ¿Ya recibió hoy algo de ese negocio?
create or replace function public.cfx_promo_hoy(u uuid, a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cfx_anuncios x join public.cfx_anuncios b on b.negocio = x.negocio where x.id = a and (
    exists (select 1 from public.cfx_avisos_vistos v where v.cuenta = u and v.clave = 'promo:' || b.id and v.ultimo_dia = public.cfx_modulos_hoy())
    or exists (select 1 from public.cfx_avisos_push p where p.cuenta = u and p.clave = 'promo:' || b.id and (p.at at time zone 'America/Santiago')::date = public.cfx_modulos_hoy())))
$$;
revoke all on function public.cfx_promo_hoy(uuid, uuid) from public, anon, authenticated;

-- ---------- Candidatos: todo lo que PODRÍA ver esta persona (sin "Tu negocio crece", que cuesta más y se mira al final) ----------
create or replace function public.cfx_avisos_candidatos(u uuid, n uuid, p_modulos boolean, c jsonb, p_rubro text)
returns table (clave text, tipo text, rubro int, orden numeric, datos jsonb)
language sql stable security definer set search_path = '' as $$
  with ult as materialized (
    select g.clave, coalesce(nullif(g.nombre, ''), k.nombre, g.clave) nombre, coalesce(nullif(g.detalle, ''), k.detalle, '') detalle, g.icono, (g.lanzamiento ->> 'hasta')::date h,
      case when coalesce(cardinality(g.rubros), 0) = 0 then 1 when lower(p_rubro) = any (g.rubros) then 0 else 2 end rubro
    from public.cfx_modulos_registro g left join public.cfx_modulos_catalogo() k on k.clave = g.clave
    where p_modulos and n is not null and public.cfx_negocio_dueno(n) = u and g.estado = 'activo' and g.prendido and g.oculto is not true and g.lanzado_at is not null
      and case when jsonb_typeof(g.lanzamiento) = 'object' and coalesce(g.lanzamiento ->> 'hasta', '') <> '' then (g.lanzamiento ->> 'hasta')::date - public.cfx_modulos_hoy() between 0 and 1 else false end
      and not (public.cfx_aviso_regla(c, 'ultimo:' || g.clave) ->> 'pausa')::boolean  -- en pausa: sigue saliendo el de módulo nuevo
      and public.cfx_lanzamiento_precio(g.clave, n) @> '{"lanzamiento": true}'
      and not public.cfx_modulo_derecho(g.clave, n) and not public.cfx_modulo_plan(g.clave, n)
      and not exists (select 1 from public.cfx_modulos_historial h where h.negocio = n and h.modulo = g.clave and h.origen = 'pago')
      -- quien dijo "No mostrar más" (o ✕ dos veces) a este módulo no lo ve de nuevo por aquí
      and not exists (select 1 from public.cfx_avisos_vistos w where w.cuenta = u and w.clave = 'lanzamiento:' || g.clave || ':' || extract(epoch from g.lanzado_at)::bigint and (w.no_mas is not null or w.despues >= 2))
      and not exists (select 1 from public.cfx_lanzamiento_vistos w where w.cuenta = u and w.modulo = g.clave and w.lanzado_at = g.lanzado_at and w.no_mas is not null)
  )
  -- 🚀 Módulo nuevo: solo negocios, los primeros N días. Quien ya lo compró alguna vez no lo ve.
  select 'lanzamiento:' || l.clave || ':' || extract(epoch from l.lanzado_at)::bigint, 'lanzamiento',
    case when coalesce(cardinality(l.rubros), 0) = 0 then 1 when lower(p_rubro) = any (l.rubros) then 0 else 2 end, -extract(epoch from l.lanzado_at),
    l.datos || jsonb_build_object('anunciado', exists (select 1 from public.cfx_modulos_registro g where g.clave = l.clave and g.anuncio is not null and not g.anuncio ? 'retirado'))
  from public.cfx_lanzamientos_vivos(u, n, now() - interval '60 days') l
  where p_modulos and n is not null
    and l.lanzado_at > now() - make_interval(days => (public.cfx_aviso_regla(c, 'lanzamiento:' || l.clave) ->> 'dias')::int)
    and not exists (select 1 from public.cfx_modulos_historial h where h.negocio = n and h.modulo = l.clave and h.origen = 'pago')
    and not exists (select 1 from ult where ult.clave = l.clave)  -- ⏰ el último día reemplaza a este, no se suma
  union all
  -- ⏰ Últimos 2 días del precio de lanzamiento: solo el dueño (es sobre el precio). Sale también a quien ya miró el módulo y no lo compró.
  select 'ultimo:' || ult.clave || ':' || to_char(ult.h, 'YYYYMMDD'), 'ultimo', ult.rubro, extract(epoch from ult.h::timestamp),
    jsonb_build_object('clave', ult.clave, 'nombre', ult.nombre, 'detalle', ult.detalle, 'icono', ult.icono, 'dias', ult.h - public.cfx_modulos_hoy() + 1) from ult
  union all
  -- 🔜 Próximamente: los días antes de que salga.
  select 'proximo:' || v.clave || ':' || v.ciclo, 'proximo', case when coalesce(cardinality(v.rubros), 0) = 0 then 1 when lower(p_rubro) = any (v.rubros) then 0 else 2 end,
    extract(epoch from v.lanzar_el), public.cfx_modulo_proximo(v.clave)
  from public.cfx_proximos_vivos(n) v
  where p_modulos and not exists (select 1 from public.cfx_modulos_avisame s where s.modulo = v.clave and s.cuenta = u and s.avisado is null)
  union all
  -- 📣 Anuncios de CodeFix y promos de los negocios de los que es cliente.
  select case when a.negocio is null then 'anuncio:' else 'promo:' end || a.id, case when a.negocio is null then 'anuncio' else 'promo' end, 1,
    a.orden * 1e10 + extract(epoch from a.creado),
    jsonb_build_object('id', a.id, 'titulo', a.titulo, 'texto', a.texto, 'imagen', a.imagen, 'boton', a.boton, 'link', a.link, 'de', a.de, 'hasta', a.hasta)
      || case when f.anuncio is null then '{}' else jsonb_build_object('camp', true, 'avisar', f.avisar) end
  from public.cfx_anuncios_vivos(u) a left join public.cfx_fechas_camp f on f.anuncio = a.id
  union all
  -- 🎉 Temporadas y 🇨🇱 feriados: solo las que Josué activó.
  select t.r_clave, t.r_tipo, 1, extract(epoch from t.r_hasta::timestamp), t.r_datos from public.cfx_temporadas_vivas(u, n, p_modulos) t
  union all
  -- ✨ Funcionalidades nuevas.
  select 'novedad:' || n.id || ':' || extract(epoch from n.publicado)::bigint, 'novedad', 1, -extract(epoch from n.publicado), jsonb_build_object('id', n.id, 'items', n.items)
  from public.cfx_novedades n
  where n.publicado is not null and public.cfx_modulos_hoy() between n.desde and n.hasta and (n.publico = 'todos' or u in (select d from public.cfx_destinatarios(n.publico) d))
$$;

-- Lo que le toca AHORA: {horas, crece, aviso: null | {clave, tipo, formato, dueno, datos}}. crece = se revisó el consejo (la app lo pide 1 vez al día).
-- Orden: lo que no ha visto hoy → prioridad → lo que sirve a su rubro → lo menos visto → lo más nuevo. El mismo aviso, máx. 2 veces al día.
create or replace function public.cfx_avisos_para_mi(p_crece boolean default true, p_modulos boolean default true) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); c jsonb := public.cfx_avisos_cfg(); r jsonb; hoy date := public.cfx_modulos_hoy(); h int; n uuid; van int; ult timestamptz; a record; g jsonb; d boolean; rub text;
begin
  r := jsonb_build_object('horas', c -> 'horas', 'crece', false, 'aviso', null);
  h := extract(hour from now() at time zone 'America/Santiago')::int;
  if u is null or (c ->> 'pausa')::boolean or h < (c ->> 'desde')::int or h >= (c ->> 'hasta')::int
     or exists (select 1 from public.cfx_avisos_prefs f where f.cuenta = u and not f.promos) then return r; end if;
  select coalesce(sum(v.veces_dia) filter (where v.ultimo_dia = hoy), 0), max(v.ultima) into van, ult from public.cfx_avisos_vistos v where v.cuenta = u;
  if van + public.cfx_avisos_push_hoy(u) >= (c ->> 'max_dia')::int then return r; end if;  -- lo que llegó al teléfono también cuenta
  n := public.cfx_negocio_cuenta(u);
  d := n is not null and coalesce(public.cfx_negocio_dueno(n) = u, false);
  if n is not null and to_regprocedure('public.cfx_negocio_rubro_app(uuid)') is not null then
    begin execute 'select public.cfx_negocio_rubro_app($1)' into rub using n; exception when others then rub := null; end;
  end if;
  select x.clave, x.tipo, x.datos, case when v.ultimo_dia = hoy then v.veces_dia else 0 end van_hoy into a
  from public.cfx_avisos_candidatos(u, n, coalesce(p_modulos, true), c, rub) x
  left join public.cfx_avisos_vistos v on v.cuenta = u and v.clave = x.clave
  cross join lateral (select public.cfx_aviso_regla(c, x.clave) g) q
  where not (q.g ->> 'pausa')::boolean and v.no_mas is null and coalesce(v.despues, 0) < 2 and (v.clic is null or x.tipo = 'promo')
    and (ult is null or ult <= now() - make_interval(hours => (q.g ->> 'horas')::int))
    and (x.tipo <> 'anuncio' or x.datos ->> 'hasta' is not null or v.primera is null or v.primera > now() - make_interval(days => (q.g ->> 'dias')::int))
    and (v.ultimo_dia is distinct from hoy or v.veces_dia < 2)
    and case when x.datos ? 'camp' then not public.cfx_promo_hoy(u, (x.datos ->> 'id')::uuid) else true end
  order by case when v.ultimo_dia = hoy then v.veces_dia else 0 end, public.cfx_avisos_prioridad(x.tipo), x.rubro, coalesce(v.veces, 0), x.orden
  limit 1;
  -- 📈 Tu negocio crece: solo el dueño, si no hay nada más importante sin ver hoy (máx. 1 cada 7 días y 3 veces cada consejo).
  if d and coalesce(p_crece, true) and coalesce(p_modulos, true)
     and (a.clave is null or a.van_hoy > 0 or public.cfx_avisos_prioridad(a.tipo) > public.cfx_avisos_prioridad('crece'))
     and not exists (select 1 from public.cfx_crece_vistos w where w.cuenta = u and w.ultima > now() - interval '7 days') then
    r := r || '{"crece": true}';
    g := public.cfx_crece_consejo(u);
    if g is not null and not (public.cfx_aviso_regla(c, 'crece:' || (g ->> 'clave')) ->> 'pausa')::boolean
       and (ult is null or ult <= now() - make_interval(hours => (public.cfx_aviso_regla(c, 'crece:' || (g ->> 'clave')) ->> 'horas')::int))
       and not exists (select 1 from public.cfx_avisos_vistos v where v.cuenta = u and v.clave = 'crece:' || (g ->> 'clave') and (v.despues >= 2 or v.clic is not null or v.no_mas is not null)) then
      return r || jsonb_build_object('aviso', jsonb_build_object('clave', 'crece:' || (g ->> 'clave'), 'tipo', 'crece', 'formato', case when van = 0 then 'popup' else 'tarjeta' end, 'dueno', true, 'datos', g));
    end if;
  end if;
  if a.clave is null then return r; end if;
  g := a.datos;
  if a.tipo = 'proximo' and not d then g := g - 'precio'; end if;
  if a.tipo in ('lanzamiento', 'ultimo') and d then g := g || jsonb_build_object('precio', public.cfx_lanzamiento_precio(g ->> 'clave', n)); end if;  -- 💲 solo al dueño
  return r || jsonb_build_object('aviso', jsonb_build_object('clave', a.clave, 'tipo', a.tipo, 'formato', case when van = 0 and a.tipo <> 'promo' then 'popup' else 'tarjeta' end, 'dueno', d, 'datos', g));
exception when others then
  perform public.cfx_error_sql('cfx_avisos_para_mi', sqlerrm, sqlstate);
  return jsonb_build_object('horas', c -> 'horas', 'crece', false, 'aviso', null);
end $$;

-- Lo que hizo la persona: 'demo' (▶️ Ver demo: no lo apaga) · 'vista' · 'despues' (✕; a la segunda no sale más) · 'clic' · 'no_mas'. También lo anota en la tabla de cada tipo:
-- así las métricas de siempre siguen y un teléfono con la app antigua respeta lo mismo.
create or replace function public.cfx_aviso_marcar(p_clave text, p_que text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text := split_part(p_clave, ':', 1); i text := split_part(p_clave, ':', 2); hoy date := public.cfx_modulos_hoy(); x int; des int; bien boolean;
begin
  if u is null then raise exception 'Inicia sesión'; end if;
  if p_que is null or p_que not in ('vista', 'despues', 'clic', 'no_mas', 'demo') then raise exception 'Acción no válida'; end if;
  if t = 'lanzamiento' then
    bien := exists (select 1 from public.cfx_modulos_registro g where p_clave = 'lanzamiento:' || g.clave || ':' || extract(epoch from g.lanzado_at)::bigint);
  elsif t = 'ultimo' then
    bien := exists (select 1 from public.cfx_modulos_registro g where p_clave = 'ultimo:' || g.clave || ':' || replace(g.lanzamiento ->> 'hasta', '-', ''));
  elsif t = 'proximo' then
    bien := exists (select 1 from public.cfx_modulos_registro g where p_clave = 'proximo:' || g.clave || ':' || extract(epoch from (g.anuncio ->> 'at')::timestamptz)::bigint);
  elsif t = 'crece' then
    bien := p_clave = 'crece:' || i and (i = 'plan' or i = any (public.cfx_modulos_de_app()));
  elsif t = 'novedad' then
    bien := exists (select 1 from public.cfx_novedades n where p_clave = 'novedad:' || n.id || ':' || extract(epoch from n.publicado)::bigint);
  elsif t in ('temporada', 'feriado') then
    bien := exists (select 1 from public.cfx_temporadas g where p_clave = g.tipo || ':' || g.id);
  elsif t in ('anuncio', 'promo') then
    bien := p_clave = t || ':' || i and exists (select 1 from public.cfx_anuncios a where a.id::text = i and (a.negocio is not null) = (t = 'promo'));
  end if;
  if not coalesce(bien, false) then return false; end if;
  x := (p_que = 'vista' and not exists (select 1 from public.cfx_avisos_vistos w where w.cuenta = u and w.clave = p_clave and w.ultima > now() - interval '5 minutes'))::int;  -- dos pestañas = una vista
  insert into public.cfx_avisos_vistos as v (cuenta, clave, negocio, veces, veces_dia, ultimo_dia, primera, ultima, despues, clic, no_mas)
  values (u, p_clave, public.cfx_negocio_cuenta(u), x, x, case when x = 1 then hoy end, case when x = 1 then now() end, case when x = 1 then now() end,
          (p_que = 'despues')::int, case when p_que = 'clic' then now() end, case when p_que = 'no_mas' then now() end)
  on conflict (cuenta, clave) do update set veces = v.veces + x,
    veces_dia = case when x = 0 then v.veces_dia when v.ultimo_dia is distinct from hoy then 1 else v.veces_dia + 1 end,
    ultimo_dia = case when x = 1 then hoy else v.ultimo_dia end, primera = coalesce(v.primera, excluded.primera), ultima = coalesce(excluded.ultima, v.ultima),
    despues = v.despues + excluded.despues, clic = coalesce(v.clic, excluded.clic), no_mas = coalesce(v.no_mas, excluded.no_mas)
  returning v.despues into des;
  if p_que = 'demo' then update public.cfx_avisos_vistos set demo = coalesce(demo, now()) where cuenta = u and clave = p_clave; return true; end if;
  if t = 'ultimo' and p_que = 'no_mas' then perform public.cfx_lanzamiento_marcar(i, 'no_mas'); end if;  -- tampoco como módulo nuevo
  if t = 'lanzamiento' then perform public.cfx_lanzamiento_marcar(i, case p_que when 'despues' then 'ahora_no' else p_que end);
  elsif t = 'crece' and (p_que in ('clic', 'no_mas') or x = 1) then perform public.cfx_crece_marcar(i, p_que);
  elsif t in ('anuncio', 'promo') then
    if p_que = 'no_mas' or des >= 2 then perform public.cfx_anuncio_marcar(i::uuid, 'cierre');
    elsif p_que <> 'despues' then perform public.cfx_anuncio_marcar(i::uuid, p_que); end if;
  end if;
  return true;
end $$;

-- ---------- Panel 🔔 Avisos del Centro de Mando (parte 2): calendario, vista previa y "Probar solo conmigo" ----------
-- Lo que sale (o saldrá) en ESTA app: [{clave, tipo, titulo, desde, hasta (null = 7 días por persona), estado: vivo | programado | espera, publico, pausa}].
-- Tipo nuevo: su "union all" aquí y su caso en cfx_aviso_ver.
create or replace function public.cfx_avisos_calendario() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := public.cfx_avisos_cfg(); hoy date := public.cfx_modulos_hoy();
begin
  perform <CHK>;
  return coalesce((select jsonb_agg(to_jsonb(x) || jsonb_build_object('pausa', (public.cfx_aviso_regla(c, x.clave) ->> 'pausa')::boolean) order by x.desde, public.cfx_avisos_prioridad(x.tipo), x.titulo) from (
    select 'lanzamiento:' || g.clave clave, 'lanzamiento' tipo, coalesce(nullif(g.nombre, ''), k.nombre, g.clave) titulo, y.d desde,
      case when y.h - 2 >= y.d then least(y.h - 2, y.f) else y.f end hasta, case when g.estado = 'espera' then 'programado' else 'vivo' end estado, 'negocios' publico
    from public.cfx_modulos_registro g left join public.cfx_modulos_catalogo() k on k.clave = g.clave
    cross join lateral (select z.d, z.d + (public.cfx_aviso_regla(c, 'lanzamiento:' || g.clave) ->> 'dias')::int - 1 f, nullif(g.lanzamiento ->> 'hasta', '')::date h
      from (select (case when g.estado = 'espera' then g.lanzar_el else g.lanzado_at end at time zone 'America/Santiago')::date d) z) y
    where g.oculto is not true and g.clave = any (public.cfx_modulos_de_app()) and ((g.estado = 'espera' and g.lanzar_el is not null) or (g.estado = 'activo' and g.prendido and g.lanzado_at > now() - interval '60 days'))
    union all  -- 🔜 los días antes de que salga
    select 'proximo:' || g.clave, 'proximo', coalesce(nullif(g.nombre, ''), k.nombre, g.clave), y.d - (public.cfx_aviso_regla(c, 'proximo:' || g.clave) ->> 'dias')::int, y.d - 1,
      case when g.anuncio is not null and not g.anuncio ? 'retirado' and y.d - hoy <= (public.cfx_aviso_regla(c, 'proximo:' || g.clave) ->> 'dias')::int then 'vivo' else 'programado' end, 'negocios'
    from public.cfx_modulos_registro g left join public.cfx_modulos_catalogo() k on k.clave = g.clave cross join lateral (select (g.lanzar_el at time zone 'America/Santiago')::date d) y
    where g.oculto is not true and g.estado = 'espera' and g.lanzar_el > now()
    union all  -- ⏰ los últimos 2 días del precio de lanzamiento
    select 'ultimo:' || g.clave, 'ultimo', coalesce(nullif(g.nombre, ''), k.nombre, g.clave), greatest(y.h - 1, y.d), y.h, case when g.estado = 'activo' and y.h - 1 <= hoy then 'vivo' else 'programado' end, 'duenos'
    from public.cfx_modulos_registro g left join public.cfx_modulos_catalogo() k on k.clave = g.clave
    cross join lateral (select nullif(g.lanzamiento ->> 'hasta', '')::date h, (case when g.estado = 'espera' then g.lanzar_el else g.lanzado_at end at time zone 'America/Santiago')::date d) y
    where g.oculto is not true and y.h >= hoy and y.d is not null and (g.estado = 'espera' or (g.prendido and public.cfx_modulo_lanzamiento(g.clave) is not null))
    union all
    select 'anuncio:' || a.id, 'anuncio', a.titulo, coalesce(a.desde, (a.creado at time zone 'America/Santiago')::date), a.hasta, case when a.desde > hoy then 'programado' else 'vivo' end, a.publico
    from public.cfx_anuncios a where a.negocio is null and a.activo
    union all
    select g.tipo || ':' || g.id, g.tipo, g.nombre, g.desde, g.hasta, case when g.desde > hoy then 'programado' else 'vivo' end, g.publico from public.cfx_temporadas g where g.activa
    union all
    select 'novedad:' || n.id, 'novedad', case when jsonb_array_length(n.items) > 1 then jsonb_array_length(n.items) || ' novedades: ' else '' end || (select string_agg(i ->> 't', ' · ') from jsonb_array_elements(n.items) i),
      n.desde, n.hasta, case when n.publicado is null then 'espera' when n.desde > hoy then 'programado' else 'vivo' end, n.publico
    from public.cfx_novedades n) x where x.hasta is null or x.hasta >= hoy), '[]');
end $$;
-- El aviso tal como lo vería la gente (lanzamiento, próximamente, últimos días, anuncio o novedad), para la vista previa y la prueba.
create or replace function public.cfx_aviso_ver(p_clave text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t text := split_part(p_clave, ':', 1); i text := split_part(p_clave, ':', 2); d jsonb;
begin
  perform <CHK>;
  if t = 'proximo' then d := public.cfx_modulo_proximo(i);
  elsif t in ('lanzamiento', 'ultimo') then
    select jsonb_build_object('clave', g.clave, 'nombre', coalesce(nullif(g.nombre, ''), k.nombre, g.clave), 'detalle', coalesce(nullif(g.detalle, ''), k.detalle, ''), 'icono', g.icono, 'precio', public.cfx_modulo_precio_salida(g.clave), 'dias', 2, 'anunciado', g.anuncio is not null) into d
    from public.cfx_modulos_registro g left join public.cfx_modulos_catalogo() k on k.clave = g.clave where g.clave = i;
  elsif t = 'anuncio' then
    select jsonb_build_object('id', a.id, 'titulo', a.titulo, 'texto', a.texto, 'imagen', a.imagen, 'boton', a.boton, 'link', a.link) into d from public.cfx_anuncios a where a.id::text = i and a.negocio is null;
  elsif t in ('temporada', 'feriado') then d := public.cfx_temporada_ver(i);
  elsif t = 'novedad' then
    select jsonb_build_object('id', n.id, 'items', n.items) into d from public.cfx_novedades n where n.id::text = i;
  end if;
  if d is null then raise exception 'Ese aviso ya no existe'; end if;
  return jsonb_build_object('clave', p_clave, 'tipo', t, 'dueno', true, 'datos', d);
end $$;
-- 🧪 Probar solo conmigo: queda guardado para la cuenta del administrador y le sale UNA vez al abrir la app (24 horas). No cuenta vistas ni respeta topes.
create table if not exists public.cfx_avisos_prueba (cuenta uuid primary key, aviso jsonb not null, creado timestamptz not null default now());
alter table public.cfx_avisos_prueba enable row level security;
revoke all on public.cfx_avisos_prueba from anon, authenticated;
create or replace function public.cfx_aviso_probar(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a jsonb;
begin
  perform <CHK>;
  if length(p::text) > 150000 then raise exception 'Datos no válidos'; end if;
  if nullif(p ->> 'clave', '') is not null then a := public.cfx_aviso_ver(p ->> 'clave');
  elsif p ->> 'tipo' in ('anuncio', 'novedad', 'temporada', 'feriado') and jsonb_typeof(p -> 'datos') = 'object' then
    a := jsonb_build_object('clave', p ->> 'tipo' || ':prueba', 'tipo', p ->> 'tipo', 'dueno', true, 'datos', p -> 'datos');
  else raise exception 'Datos no válidos'; end if;
  a := a || jsonb_build_object('formato', case when p ->> 'formato' = 'tarjeta' then 'tarjeta' else 'popup' end, 'prueba', true);
  insert into public.cfx_avisos_prueba (cuenta, aviso) values (auth.uid(), a) on conflict (cuenta) do update set aviso = excluded.aviso, creado = now();
  return true;
end $$;
create or replace function public.cfx_aviso_prueba_mia() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a jsonb; c timestamptz;
begin
  delete from public.cfx_avisos_prueba where cuenta = auth.uid() returning aviso, creado into a, c;
  return case when c > now() - interval '24 hours' then a end;
end $$;
revoke all on function public.cfx_novedad_items(jsonb), public.cfx_novedades_liberar(text) from public, anon, authenticated;
revoke all on function public.cfx_novedad_publicar(jsonb), public.cfx_novedad_quitar(uuid), public.cfx_novedades_admin(), public.cfx_avisos_calendario(), public.cfx_aviso_ver(text),
  public.cfx_aviso_probar(jsonb), public.cfx_aviso_prueba_mia() from public, anon;
grant execute on function public.cfx_novedad_publicar(jsonb), public.cfx_novedad_quitar(uuid), public.cfx_novedades_admin(), public.cfx_avisos_calendario(), public.cfx_aviso_ver(text),
  public.cfx_aviso_probar(jsonb), public.cfx_aviso_prueba_mia() to authenticated;
revoke all on function public.cfx_avisos_num(jsonb, text, int, int, int), public.cfx_avisos_norma(jsonb), public.cfx_avisos_cfg(), public.cfx_aviso_regla(jsonb, text), public.cfx_avisos_prioridad(text),
  public.cfx_avisos_candidatos(uuid, uuid, boolean, jsonb, text) from public, anon, authenticated;
revoke all on function public.cfx_avisos_admin(), public.cfx_avisos_guardar(jsonb), public.cfx_avisos_pref(), public.cfx_avisos_pref_guardar(boolean),
  public.cfx_avisos_para_mi(boolean, boolean), public.cfx_aviso_marcar(text, text) from public, anon;
grant execute on function public.cfx_avisos_admin(), public.cfx_avisos_guardar(jsonb), public.cfx_avisos_pref(), public.cfx_avisos_pref_guardar(boolean),
  public.cfx_avisos_para_mi(boolean, boolean), public.cfx_aviso_marcar(text, text) to authenticated;
