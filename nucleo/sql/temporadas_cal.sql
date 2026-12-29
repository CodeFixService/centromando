-- =====================================================================
-- G235 parte 5 · 📅 CALENDARIO DE TEMPORADAS, 📲 promos al teléfono y 📊 resultados por aviso.
--   Las temporadas llegan listas para cada año, pero NADA sale sin el OK de Josué: 10 días antes le llega "Viene X, ¿la activo?" (Activar · Editar · Este año no).
--   El precio con descuento lo calcula temporadas.sql (un solo lugar); aquí solo se decide cuándo, a quién y con qué texto. Todo parte y termina solo por su fecha.
--   Ganchos OPCIONALES de cada app: cfx_temporadas_app() → qué temporadas le sirven (sin gancho: todas) ·
--   cfx_avisar_promo(cuenta, titulo, cuerpo) → aviso y push de PROMO (nunca cfx_avisar, que es el de los pagos). Sin gancho: no se manda nada al teléfono.
-- =====================================================================
-- El día n° p_n de la semana p_dow (0 = domingo) de un mes: el 2° domingo de mayo = (a, 5, 0, 2).
create or replace function public.cfx_dia_n(p_anio int, p_mes int, p_dow int, p_n int) returns date
language sql immutable set search_path = '' as $$
  select make_date(p_anio, p_mes, 1) + ((p_dow - extract(dow from make_date(p_anio, p_mes, 1))::int + 7) % 7) + 7 * (p_n - 1)
$$;
create or replace function public.cfx_pascua(a int) returns date  -- domingo de Pascua (para el Viernes Santo)
language plpgsql immutable set search_path = '' as $$
declare b int := a / 100; c int := a % 100; g int := a % 19; h int; k int; m int;
begin
  h := (19 * g + b - b / 4 - (b - (b + 8) / 25 + 1) / 3 + 15) % 30;
  k := (32 + 2 * (b % 4) + 2 * (c / 4) - h - c % 4) % 7;
  m := (g + 11 * h + 22 * k) / 451;
  return make_date(a, (h + k - 7 * m + 114) / 31, (h + k - 7 * m + 114) % 31 + 1);
end $$;
-- Feriado que se corre al lunes (San Pedro y el 12 de octubre): martes a jueves → el lunes anterior · viernes → el lunes siguiente.
create or replace function public.cfx_feriado_lunes(d date) returns date
language sql immutable set search_path = '' as $$
  select d + case extract(isodow from d)::int when 2 then -1 when 3 then -2 when 4 then -3 when 5 then 3 else 0 end
$$;
-- Lo de fábrica. cambia = la fecha se mueve cada año: hay que confirmarla al activar. pct = descuento sugerido.
create or replace function public.cfx_temporadas_catalogo() returns table (orden int, clave text, tipo text, nombre text, ico text, color text, pct int, cambia boolean, publico text, titulo text, texto text, texto_cliente text)
language sql immutable set search_path = '' as $$
  values
    (1, 'anio_nuevo', 'temporada', 'Año Nuevo', '🎆', '#1e3a8a,#7c3aed', 20, false, 'duenos', 'Parte el año con todo', 'Deja tu negocio listo para el año nuevo: elige lo que te falta y empieza ordenado.', '¡Feliz año nuevo! Gracias por acompañarnos.'),
    (2, 'san_valentin', 'temporada', '14 de febrero', '💝', '#be123c,#ec4899', 20, false, 'duenos', 'Prepárate para el 14 de febrero', 'Es una de las fechas con más regalos: deja tu negocio listo para vender más.', 'Se viene el 14 de febrero: sorprende a quien quieres.'),
    (3, 'clases', 'temporada', 'Vuelta a clases', '🎒', '#1d4ed8,#0891b2', 20, true, 'duenos', 'Vuelta a clases', 'Vuelve la rutina y vuelven los clientes: prepara tu negocio.', 'Vuelta a clases: deja todo listo con tiempo.'),
    (4, 'madre', 'temporada', 'Día de la Madre', '🌷', '#be185d,#a855f7', 20, true, 'duenos', 'Se viene el Día de la Madre', 'Prepara tus regalos y promociones: es una de las mejores semanas del año.', 'Se viene el Día de la Madre: regálale algo lindo.'),
    (5, 'padre', 'temporada', 'Día del Padre', '👔', '#0f766e,#1d4ed8', 20, true, 'duenos', 'Se viene el Día del Padre', 'Prepara tus regalos y promociones para esta semana.', 'Se viene el Día del Padre: sorpréndelo.'),
    (6, 'cyberday', 'temporada', 'CyberDay', '⚡', '#4338ca,#0e7490', 30, true, 'duenos', 'CyberDay', 'Son pocos días: aprovecha de sumar lo que le falta a tu negocio.', 'Es CyberDay: mira las ofertas de tus negocios.'),
    (7, 'ninez', 'temporada', 'Día del Niño', '🎈', '#b45309,#be185d', 20, true, 'duenos', 'Se viene el Día del Niño', 'Prepara tu negocio para una semana con muchas visitas.', 'Se viene el Día del Niño: celébralo en grande.'),
    (8, 'dieciocho', 'temporada', '18 de septiembre', '🇨🇱', '#1d4ed8,#b91c1c', 30, false, 'duenos', '¡Se viene el 18!', 'Deja todo listo antes de las Fiestas Patrias y celebra tranquilo.', '¡Felices Fiestas Patrias!'),
    (9, 'blackfriday', 'temporada', 'Black Friday', '🏷️', '#111827,#4c1d95', 30, true, 'duenos', 'Black Friday', 'Pocos días y muchas ventas: prepara tu negocio.', 'Es Black Friday: mira las ofertas de tus negocios.'),
    (10, 'navidad', 'temporada', 'Navidad', '🎄', '#166534,#b91c1c', 20, false, 'duenos', 'Prepárate para Navidad', 'La mejor época para vender: deja tu negocio listo.', '¡Feliz Navidad! Gracias por preferirnos.'),
    (21, 'f_viernes_santo', 'feriado', 'Viernes Santo', '📅', '#334155,#475569', null, true, 'duenos', null, null, null),
    (22, 'f_trabajo', 'feriado', 'Día del Trabajo', '📅', '#334155,#475569', null, false, 'duenos', null, null, null),
    (23, 'f_glorias', 'feriado', 'Glorias Navales', '📅', '#334155,#475569', null, false, 'duenos', null, null, null),
    (24, 'f_pueblos', 'feriado', 'Pueblos Indígenas', '📅', '#334155,#475569', null, true, 'duenos', null, null, null),
    (25, 'f_san_pedro', 'feriado', 'San Pedro y San Pablo', '📅', '#334155,#475569', null, true, 'duenos', null, null, null),
    (26, 'f_carmen', 'feriado', 'Virgen del Carmen', '📅', '#334155,#475569', null, false, 'duenos', null, null, null),
    (27, 'f_asuncion', 'feriado', 'Asunción de la Virgen', '📅', '#334155,#475569', null, false, 'duenos', null, null, null),
    (28, 'f_encuentro', 'feriado', 'Encuentro de Dos Mundos', '📅', '#334155,#475569', null, true, 'duenos', null, null, null),
    (29, 'f_evangelicas', 'feriado', 'Iglesias Evangélicas', '📅', '#334155,#475569', null, true, 'duenos', null, null, null),
    (30, 'f_santos', 'feriado', 'Todos los Santos', '📅', '#334155,#475569', null, false, 'duenos', null, null, null),
    (31, 'f_inmaculada', 'feriado', 'Inmaculada Concepción', '📅', '#334155,#475569', null, false, 'duenos', null, null, null)
$$;
-- Desde y hasta de cada una. Los feriados avisan el día antes y el mismo día (hasta = el feriado).
create or replace function public.cfx_temporada_fechas(p_clave text, a int, out desde date, out hasta date)
language plpgsql immutable set search_path = '' as $$
declare d date;
begin
  case p_clave
    when 'anio_nuevo' then desde := make_date(a - 1, 12, 28); hasta := make_date(a, 1, 4);
    when 'san_valentin' then desde := make_date(a, 2, 8); hasta := make_date(a, 2, 14);
    when 'clases' then desde := make_date(a, 2, 22); hasta := make_date(a, 3, 7);
    when 'madre' then hasta := public.cfx_dia_n(a, 5, 0, 2); desde := hasta - 6;
    when 'padre' then hasta := public.cfx_dia_n(a, 6, 0, 3); desde := hasta - 6;
    when 'cyberday' then  -- el lunes más cerca del 1 de junio, 3 días (la fecha oficial la anuncia la Cámara de Comercio)
      d := make_date(a, 6, 1) - (extract(isodow from make_date(a, 6, 1))::int - 1);
      desde := case when make_date(a, 6, 1) - d > 3 then d + 7 else d end; hasta := desde + 2;
    when 'ninez' then hasta := public.cfx_dia_n(a, 8, 0, 2); desde := hasta - 6;
    when 'dieciocho' then desde := make_date(a, 9, 10); hasta := make_date(a, 9, 19);
    when 'blackfriday' then desde := public.cfx_dia_n(a, 11, 4, 4) + 1; hasta := desde + 3;
    when 'navidad' then desde := make_date(a, 12, 10); hasta := make_date(a, 12, 24);
    when 'f_viernes_santo' then hasta := public.cfx_pascua(a) - 2;
    when 'f_trabajo' then hasta := make_date(a, 5, 1);
    when 'f_glorias' then hasta := make_date(a, 5, 21);
    when 'f_pueblos' then hasta := make_date(a, 6, case when a % 4 in (0, 1) then 20 else 21 end);
    when 'f_san_pedro' then hasta := public.cfx_feriado_lunes(make_date(a, 6, 29));
    when 'f_carmen' then hasta := make_date(a, 7, 16);
    when 'f_asuncion' then hasta := make_date(a, 8, 15);
    when 'f_encuentro' then hasta := public.cfx_feriado_lunes(make_date(a, 10, 12));
    when 'f_evangelicas' then hasta := make_date(a, 10, 31) + case extract(isodow from make_date(a, 10, 31))::int when 2 then -4 when 3 then 2 else 0 end;
    when 'f_santos' then hasta := make_date(a, 11, 1);
    when 'f_inmaculada' then hasta := make_date(a, 12, 8);
    else null;
  end case;
  desde := coalesce(desde, hasta - 1);
end $$;
-- Las que le sirven a esta app: lo que eligió Josué → el gancho de la app → todas.
create or replace function public.cfx_temporadas_claves() returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare c jsonb := (select valor -> 'claves' from public.cfx_config where clave = 'temporadas'); r text[];
begin
  if jsonb_typeof(c) = 'array' then return array(select jsonb_array_elements_text(c)); end if;
  if to_regprocedure('public.cfx_temporadas_app()') is not null then execute 'select public.cfx_temporadas_app()' into r; end if;
  return coalesce(r, array(select k.clave from public.cfx_temporadas_catalogo() k where k.tipo = 'temporada'));
end $$;
-- Deja escrita la próxima de cada una (la que todavía no parte), apagada. No toca las que ya existen.
create or replace function public.cfx_temporadas_sembrar() returns int
language plpgsql security definer set search_path = '' as $$
declare hoy date := public.cfx_modulos_hoy(); cl text[] := public.cfx_temporadas_claves(); k record; f record; a int; n int := 0;
begin
  if cardinality(cl) = 0 then return 0; end if;  -- app sin negocios que vender (el Centro de Mando)
  for k in select * from public.cfx_temporadas_catalogo() x where x.tipo = 'feriado' or x.clave = any(cl) loop
    continue when exists (select 1 from public.cfx_temporadas t where t.clave = k.clave and t.hasta >= hoy);
    for a in extract(year from hoy)::int .. extract(year from hoy)::int + 2 loop
      select * into f from public.cfx_temporada_fechas(k.clave, a);
      continue when f.desde is null or f.desde <= hoy or exists (select 1 from public.cfx_temporadas t where t.clave = k.clave and t.anio = a);
      insert into public.cfx_temporadas (clave, tipo, anio, nombre, desde, hasta, pct, publico) values (k.clave, k.tipo, a, k.nombre, f.desde, f.hasta, k.pct, k.publico) on conflict (clave, anio) do nothing;
      n := n + 1; exit;
    end loop;
  end loop;
  return n;
end $$;
-- Tarea diaria (cfx_modulos_avisar): arma el calendario y pregunta por las que vienen en 10 días o menos (una vez por temporada; los feriados no preguntan).
create or replace function public.cfx_temporadas_tarea() returns int
language plpgsql security definer set search_path = '' as $$
declare t record; n int := 0;
begin
  perform public.cfx_temporadas_sembrar();
  for t in select g.* from public.cfx_temporadas g where g.tipo = 'temporada' and not g.activa and not g.descartada and g.avisada is null and g.clave = any(public.cfx_temporadas_claves())
           and g.desde - public.cfx_modulos_hoy() between 0 and 10 order by g.desde loop
    update public.cfx_temporadas set avisada = now() where id = t.id;
    perform public.cfx_al_cm('🎉 Viene ' || t.nombre || ', ¿la activo?', 'Del ' || to_char(t.desde, 'DD/MM') || ' al ' || to_char(t.hasta, 'DD/MM') || '. Control → 🔔 Avisos → 🎉 Temporadas: Activar, Editar o Este año no. Sin tu OK no sale.', 'temporada');
    n := n + 1;
  end loop;
  return n;
exception when others then perform public.cfx_error_sql('cfx_temporadas_tarea', sqlerrm, sqlstate); return n;
end $$;

-- ---------- Lo que ve la gente ----------
create or replace function public.cfx_temporada_datos(t public.cfx_temporadas, p_dueno boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'nombre', t.nombre, 'ico', coalesce(t.ico, k.ico, '🎉'), 'color', coalesce(t.color, k.color, '#4338ca,#be185d'), 'hasta', t.hasta,
    'titulo', coalesce(t.titulo, k.titulo, case when t.tipo = 'feriado' then to_char(t.hasta, 'DD/MM') || ' es feriado: ' || t.nombre else t.nombre end),
    'texto', case when p_dueno then coalesce(t.texto, k.texto, case when t.tipo = 'feriado' then 'Avisa a tus clientes si atiendes ese día.' else '' end)
      else coalesce(t.texto_cliente, k.texto_cliente, case when t.tipo = 'feriado' then 'Algunos negocios cierran: revisa su horario antes de ir.' else '' end) end)
  from (select 1) uno left join public.cfx_temporadas_catalogo() k on k.clave = t.clave
$$;
-- Hasta 3 módulos con el precio de ESTA temporada para este negocio, con el total que paga: [{clave, nombre, total, normal_total}]. Null = ninguno.
create or replace function public.cfx_temporada_ofertas(t public.cfx_temporadas, n uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare k text; p jsonb; r jsonb := '[]';
begin
  foreach k in array public.cfx_modulos_de_app() loop
    continue when coalesce(cardinality(t.items), 0) > 0 and not k = any(t.items);
    continue when not public.cfx_modulo(k) or not public.cfx_modulo_ve(k, n) or public.cfx_lanzamiento_precio(k, n) is null;  -- lo tiene, no se vende, o ya es gratis para él
    p := public.cfx_modulo_precio_neg(k, n, null) -> 'temporada';
    continue when jsonb_typeof(p) is distinct from 'object' or (p ->> 'mia')::boolean or (p ->> 'temporada')::bigint is distinct from t.id;
    r := r || jsonb_build_object('clave', k, 'nombre', (select coalesce(nullif(g.nombre, ''), c.nombre, k) from (select 1) uno left join public.cfx_modulos_registro g on g.clave = k left join public.cfx_modulos_catalogo() c on c.clave = k limit 1),
      'total', p -> 'total', 'normal_total', p -> 'normal_total');
    exit when jsonb_array_length(r) >= 3;
  end loop;
  return nullif(r, '[]');
end $$;

-- ---------- Centro de Mando → Control → 🔔 Avisos → 🎉 Temporadas ----------
-- Cada módulo suelto que se vende: su precio y por qué no entra ('' = entra). El panel calcula con esto lo que recibe por venta.
create or replace function public.cfx_temporadas_modulos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('clave', k, 'nombre', coalesce(nullif(g.nombre, ''), c.nombre, k), 'precio', p.lista,
      'no', case when public.cfx_modulo_lanzamiento(k) is not null then 'tiene precio de lanzamiento' when public.cfx_modulo_tope(k) < p.lista then 'ya tiene un precio anunciado' else '' end) order by o), '[]')
  from unnest(public.cfx_modulos_de_app()) with ordinality u(k, o) left join public.cfx_modulos_registro g on g.clave = k left join public.cfx_modulos_catalogo() c on c.clave = k
  cross join lateral (select public.cfx_modulo_lista(k) lista) p
  where public.cfx_modulo(k) and public.cfx_venta_activa(k) and g.oculto is not true and public.cfx_equipos_n(k) is null and k <> 'equipos' and p.lista > 1
$$;
create or replace function public.cfx_temporadas_admin() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare hoy date := public.cfx_modulos_hoy(); cl text[];
begin
  perform <CHK>;
  perform public.cfx_temporadas_sembrar(); cl := public.cfx_temporadas_claves();
  return jsonb_build_object('hoy', hoy, 'claves', to_jsonb(cl), 'descuentos', coalesce((select (valor ->> 'descuentos')::boolean from public.cfx_config where clave = 'temporadas'), false),
    'cargo', coalesce((select (valor ->> 'comision_pct')::numeric from public.cfx_config where clave = 'pagos'), 0), 'mp', public.cfx_mp_on(), 'push', to_regprocedure('public.cfx_avisar_promo(uuid,text,text)') is not null,
    'modulos', public.cfx_temporadas_modulos(),
    'catalogo', (select jsonb_agg(jsonb_build_object('clave', k.clave, 'nombre', k.nombre, 'ico', k.ico) order by k.orden) from public.cfx_temporadas_catalogo() k where k.tipo = 'temporada'),
    'lista', coalesce((select jsonb_agg(public.cfx_temporada_datos(t, true) || jsonb_build_object('clave', t.clave, 'tipo', t.tipo, 'anio', t.anio, 'desde', t.desde, 'pct', t.pct, 'items', t.items, 'publico', t.publico,
        'texto_cliente', public.cfx_temporada_datos(t, false) -> 'texto', 'cambia', coalesce(k.cambia, false),
        'estado', case when t.activa and t.desde <= hoy then 'viva' when t.activa then 'lista' when t.descartada then 'no' when t.tipo = 'temporada' and t.desde - hoy <= 10 then 'pregunta' else 'futura' end) order by t.desde, t.id)
      from public.cfx_temporadas t left join public.cfx_temporadas_catalogo() k on k.clave = t.clave
      where t.hasta >= hoy and (t.tipo = 'feriado' or t.activa or t.clave = any(cl))), '[]'));
end $$;
-- Guarda una temporada. p = {id, accion: guardar | activar | apagar | no | volver, desde, hasta, pct (null = sin descuento), items, publico, titulo, texto, texto_cliente, ico, fecha_ok}.
-- Solo cambia lo que viene. Tope 30 %. Si la fecha se mueve cada año, activar exige fecha_ok (Josué la revisó).
create or replace function public.cfx_temporada_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.cfx_temporadas; ac text := coalesce(p ->> 'accion', 'guardar'); hoy date := public.cfx_modulos_hoy(); it text[]; malo text; k record;
begin
  perform <CHK>;
  if ac not in ('guardar', 'activar', 'apagar', 'no', 'volver') then raise exception 'Acción no válida'; end if;
  select * into t from public.cfx_temporadas where id = (p ->> 'id')::bigint for update;
  if t.id is null then raise exception 'Esa temporada ya no existe'; end if;
  select * into k from public.cfx_temporadas_catalogo() x where x.clave = t.clave;
  if ac in ('guardar', 'activar') then
    if p ? 'desde' then t.desde := nullif(p ->> 'desde', '')::date; end if;
    if p ? 'hasta' then t.hasta := nullif(p ->> 'hasta', '')::date; end if;
    if t.desde is null or t.hasta is null then raise exception 'Faltan las fechas'; end if;
    if t.hasta < t.desde or t.hasta < hoy then raise exception 'La fecha de término ya pasó o es antes del inicio'; end if;
    if t.hasta - t.desde > 45 then raise exception 'Máximo 45 días'; end if;
    if p ? 'pct' then
      if p ->> 'pct' is not null and not ((p ->> 'pct') ~ '^\d{1,3}$' and (p ->> 'pct')::int between 1 and 30) then raise exception 'El descuento va de 1 a 30 %%'; end if;
      t.pct := (p ->> 'pct')::int;
    end if;
    if t.tipo = 'feriado' then t.pct := null; end if;
    if p ? 'items' then
      it := case when jsonb_typeof(p -> 'items') = 'array' and jsonb_array_length(p -> 'items') > 0 then array(select distinct jsonb_array_elements_text(p -> 'items')) end;
      select x into malo from unnest(it) x where not exists (select 1 from jsonb_array_elements(public.cfx_temporadas_modulos()) m where m ->> 'clave' = x) limit 1;
      if malo is not null then raise exception 'Solo módulos sueltos que estén a la venta (%)', malo; end if;
      t.items := it;
    end if;
    if p ? 'publico' then t.publico := p ->> 'publico'; end if;
    if t.publico is null or t.publico not in ('duenos', 'clientes', 'ambos') then raise exception 'Público no válido'; end if;
    -- Igual al de fábrica = queda el de fábrica (así recibe sus mejoras).
    if p ? 'titulo' then t.titulo := nullif(nullif(left(trim(p ->> 'titulo'), 60), ''), k.titulo); end if;
    if p ? 'texto' then t.texto := nullif(nullif(left(trim(p ->> 'texto'), 200), ''), k.texto); end if;
    if p ? 'texto_cliente' then t.texto_cliente := nullif(nullif(left(trim(p ->> 'texto_cliente'), 200), ''), k.texto_cliente); end if;
    if p ? 'ico' then t.ico := nullif(nullif(left(trim(p ->> 'ico'), 8), ''), k.ico); end if;
    if ac = 'activar' then
      if coalesce(k.cambia, false) and p -> 'fecha_ok' is distinct from 'true'::jsonb then raise exception 'Esta fecha cambia cada año: revísala y confírmala'; end if;
      t.activa := true; t.descartada := false;
    end if;
  elsif ac = 'apagar' then t.activa := false;
  elsif ac = 'no' then t.activa := false; t.descartada := true;
  else t.descartada := false; end if;
  update public.cfx_temporadas set desde = t.desde, hasta = t.hasta, pct = t.pct, items = t.items, publico = t.publico, titulo = t.titulo, texto = t.texto, texto_cliente = t.texto_cliente, ico = t.ico,
    activa = t.activa, descartada = t.descartada where id = t.id;
  perform public.cfx_anotar('temporadas', t.nombre || ' ' || t.anio || ': ' || case ac when 'activar' then 'activada' when 'apagar' then 'apagada' when 'no' then 'este año no' when 'volver' then 'de vuelta' else 'editada' end
    || ' · ' || to_char(t.desde, 'DD/MM') || ' al ' || to_char(t.hasta, 'DD/MM') || coalesce(' · −' || t.pct || '%', ''));
  return jsonb_build_object('id', t.id, 'activa', t.activa);
end $$;
-- {descuentos: true|false, claves: [...] (null = las de fábrica de esta app)}. Apagar los descuentos no le quita el precio a quien ya lo tiene.
create or replace function public.cfx_temporadas_config(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c jsonb; cl jsonb;
begin
  perform <CHK>;
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'Datos no válidos'; end if;
  insert into public.cfx_config (clave, valor) values ('temporadas', '{"descuentos": false}') on conflict (clave) do nothing;
  select valor into c from public.cfx_config where clave = 'temporadas' for update;
  if jsonb_typeof(p -> 'descuentos') = 'boolean' then c := c || jsonb_build_object('descuentos', p -> 'descuentos'); end if;
  if p ? 'claves' then
    if jsonb_typeof(p -> 'claves') = 'array' then
      select coalesce(jsonb_agg(k.clave order by k.orden), '[]') into cl from public.cfx_temporadas_catalogo() k where k.tipo = 'temporada' and p -> 'claves' ? k.clave;
      c := c || jsonb_build_object('claves', cl);
    else c := c - 'claves'; end if;
  end if;
  update public.cfx_config set valor = c where clave = 'temporadas';
  perform public.cfx_anotar('temporadas', case when (c ->> 'descuentos')::boolean then 'Descuentos prendidos' else 'Descuentos apagados' end);
  return public.cfx_temporadas_admin();
end $$;
-- Vista previa y 🧪 prueba (cfx_aviso_ver): como la ve el dueño, con los primeros módulos que entran.
create or replace function public.cfx_temporada_ver(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t public.cfx_temporadas; d jsonb; o jsonb;
begin
  select * into t from public.cfx_temporadas where id::text = p_id;
  if t.id is null then return null; end if;
  d := public.cfx_temporada_datos(t, true) || jsonb_build_object('tienda', t.tipo = 'temporada');
  if t.pct is not null then
    select jsonb_agg(jsonb_build_object('clave', x.m ->> 'clave', 'nombre', x.m ->> 'nombre', 'normal_total', public.cfx_con_cargo((x.m ->> 'precio')::int),
        'total', public.cfx_con_cargo(greatest(1, round((x.m ->> 'precio')::int * (100 - t.pct) / 100.0))::int)) order by x.num) into o
    from (select m, num from jsonb_array_elements(public.cfx_temporadas_modulos()) with ordinality y(m, num) where m ->> 'no' = '' and (t.items is null or m ->> 'clave' = any(t.items)) order by num limit 3) x;
    d := d || jsonb_build_object('pct', t.pct, 'ofertas', o);
  end if;
  return d;
end $$;

-- ---------- 📲 Promos al teléfono: tipo propio, máximo push_dia (1) al día, dentro del horario y solo a quien no las silenció ----------
-- Salen al teléfono: último día de oferta, módulo nuevo, temporada y feriado (una sola vez cada uno, y solo si aún no lo vio en la app). El resto se ve dentro de la app.
create or replace function public.cfx_aviso_push_texto(p_tipo text, d jsonb, out t text, out b text)
language sql stable set search_path = '' as $$
  select case p_tipo when 'lanzamiento' then '🚀 Nuevo: ' || (d ->> 'nombre') when 'promo' then '📣 ' || coalesce((d ->> 'de') || ': ', '') || (d ->> 'titulo') when 'ultimo' then case when (d ->> 'dias')::int > 1 then '⏰ Quedan ' || (d ->> 'dias') || ' días a este precio' else '⏰ Último día a este precio' end
      else (d ->> 'ico') || ' ' || (d ->> 'titulo') end,
    left(case p_tipo when 'lanzamiento' then coalesce(d ->> 'detalle', '') when 'ultimo' then d ->> 'nombre'
      else coalesce(d ->> 'texto', '') || case when jsonb_typeof(d -> 'ofertas') = 'array' then ' −' || (d ->> 'pct') || '% en módulos hasta el ' || to_char((d ->> 'hasta')::date, 'DD/MM') || '.' else '' end end, 200)
$$;
create or replace function public.cfx_avisos_push_tarea() returns int
language plpgsql security definer set search_path = '' as $$
declare c jsonb := public.cfx_avisos_cfg(); hoy date := public.cfx_modulos_hoy(); h int := extract(hour from now() at time zone 'America/Santiago')::int; r record; a record; x record; n uuid; rub text; con_rubro boolean; k int := 0;
begin
  if (c ->> 'pausa')::boolean or (c ->> 'push_dia')::int = 0 or (c ->> 'max_dia')::int = 0 or h < (c ->> 'desde')::int or h >= (c ->> 'hasta')::int
     or to_regprocedure('public.cfx_avisar_promo(uuid,text,text)') is null then return 0; end if;
  if not exists (select 1 from public.cfx_temporadas t where t.activa and hoy between t.desde and t.hasta)
     and not exists (select 1 from public.cfx_fechas_avisar())
     and not exists (select 1 from public.cfx_modulos_registro g where g.estado = 'activo' and (g.lanzado_at > now() - interval '60 days' or g.lanzamiento ->> 'hasta' >= hoy::text)) then return 0; end if;
  perform pg_advisory_xact_lock(hashtext('cfx_avisos_push'));
  con_rubro := to_regprocedure('public.cfx_negocio_rubro_app(uuid)') is not null;
  for r in select d.u from (select z.u from public.cfx_destinatarios('negocios') z(u)
             union select k.cuenta from public.cfx_fechas_avisar() f(n) cross join lateral public.cfx_promo_clientes(f.n) k  -- 🎉 clientes de los negocios con campaña hoy
             union select z.u from public.cfx_destinatarios('clientes') z(u) where exists (select 1 from public.cfx_temporadas t where t.activa and hoy between t.desde and t.hasta and t.publico <> 'duenos')) d
           left join lateral (select coalesce(sum(v.veces_dia) filter (where v.ultimo_dia = hoy), 0) van, max(v.ultima) ult from public.cfx_avisos_vistos v where v.cuenta = d.u) v on true
           left join lateral (select max(p.at) filter (where p.clave = '') miro, max(p.at) filter (where p.clave <> '') ult from public.cfx_avisos_push p where p.cuenta = d.u) p on true
           where d.u is not null and not exists (select 1 from public.cfx_avisos_prefs f where f.cuenta = d.u and not f.promos)
             and public.cfx_avisos_push_hoy(d.u) < (c ->> 'push_dia')::int and v.van + public.cfx_avisos_push_hoy(d.u) < (c ->> 'max_dia')::int
             and coalesce((p.miro at time zone 'America/Santiago')::date, hoy - 1) < hoy
             and coalesce(greatest(v.ult, p.ult), '-infinity') <= now() - make_interval(hours => (c ->> 'horas')::int)
           limit 400 loop
    begin
      n := public.cfx_negocio_cuenta(r.u); rub := null;
      if n is not null and con_rubro then execute 'select public.cfx_negocio_rubro_app($1)' into rub using n; end if;
      select y.clave, y.tipo, y.datos into a from public.cfx_avisos_candidatos(r.u, n, true, c, rub) y
      where case when y.tipo = 'promo' then y.datos @> '{"avisar": true}' and not public.cfx_promo_hoy(r.u, (y.datos ->> 'id')::uuid)
            else y.tipo in ('ultimo', 'lanzamiento', 'temporada', 'feriado') and not exists (select 1 from public.cfx_consent k where k.cuenta = r.u and k.tipo = 'ofertas' and not k.si) end  -- dijo que no a las ofertas de CodeFix
        and not (public.cfx_aviso_regla(c, y.clave) ->> 'pausa')::boolean
        and not exists (select 1 from public.cfx_avisos_vistos v where v.cuenta = r.u and v.clave = y.clave) and not exists (select 1 from public.cfx_avisos_push p where p.cuenta = r.u and p.clave = y.clave)
      order by public.cfx_avisos_prioridad(y.tipo), y.rubro, y.orden limit 1;
      if a.clave is not null then
        select * into x from public.cfx_aviso_push_texto(a.tipo, a.datos);
        execute 'select public.cfx_avisar_promo($1, $2, $3)' using r.u, x.t, x.b; k := k + 1;
      end if;
      insert into public.cfx_avisos_push (cuenta, clave) values (r.u, coalesce(a.clave, '')) on conflict (cuenta, clave) do update set at = now();
    exception when others then  -- uno que falla no deja al resto sin aviso, y no se reintenta hoy
      perform public.cfx_error_sql('cfx_avisos_push_tarea', sqlerrm, sqlstate);
      insert into public.cfx_avisos_push (cuenta, clave) values (r.u, '') on conflict (cuenta, clave) do update set at = now();
    end;
  end loop;
  return k;
exception when others then perform public.cfx_error_sql('cfx_avisos_push_tarea', sqlerrm, sqlstate); return 0;
end $$;
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-promos-push';
  perform cron.schedule('cfx-promos-push', '11,41 * * * *', 'select public.cfx_avisos_push_tarea()');
exception when others then
  raise notice 'Promos al teléfono sin cron (%).', sqlerrm;
end $$;

-- ---------- 📊 Resultados por aviso (últimos p_dias) ----------
-- [{clave, tipo, titulo, push, vistos, demos, clics, no_mas, compras, vendido, autos, terceros, siguen}]. compras = null: ese aviso no vende.
-- Temporada: compras hechas a SU precio. Los de un módulo: negocios que lo pagaron hasta 30 días después de verlo (la compra cuenta solo para el último que vio).
-- terceros = llegaron al tercer pago · siguen = de ellos, los que volvieron a pagar después.
create or replace function public.cfx_avisos_resultados(p_dias int default 90) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare de timestamptz := now() - make_interval(days => greatest(1, least(730, coalesce(p_dias, 90))));
begin
  perform <CHK>;
  return coalesce((with v as (
      select split_part(w.clave, ':', 1) || ':' || split_part(w.clave, ':', 2) base, count(distinct w.cuenta) filter (where w.veces > 0) vistos, count(distinct w.cuenta) filter (where w.demo is not null) demos,
        count(distinct w.cuenta) filter (where w.clic is not null) clics, count(distinct w.cuenta) filter (where w.no_mas is not null or w.despues >= 2) no_mas
      from public.cfx_avisos_vistos w where coalesce(w.ultima, w.clic, w.no_mas, w.demo) >= de group by 1),
    h as (select split_part(p.clave, ':', 1) || ':' || split_part(p.clave, ':', 2) base, count(distinct p.cuenta) push from public.cfx_avisos_push p where p.clave <> '' and p.at >= de group by 1),
    g as (  -- pagos de módulos que no son de temporada, con el último aviso de ese módulo que vio antes de pagar
      select distinct on (x.id) x.id, x.monto, x.n, w.tipo || ':' || w.modulo base, x.producto, x.cuenta, w.primera
      from (select p.id, p.monto, p.producto, p.cuenta, p.resuelto, public.cfx_negocio_cuenta(p.cuenta) n from public.cfx_pagos p
            where p.producto is not null and p.estado = 'aprobado' and p.devuelto is null and not coalesce(p.regalo, false) and coalesce(p.dias, 0) > 0 and p.temp is null and p.resuelto >= de) x
      join (select split_part(z.clave, ':', 1) tipo, split_part(z.clave, ':', 2) modulo, z.negocio, min(z.primera) primera from public.cfx_avisos_vistos z
            where split_part(z.clave, ':', 1) in ('lanzamiento', 'ultimo', 'proximo', 'crece') and z.primera is not null and z.negocio is not null group by 1, 2, 3) w
        on w.negocio = x.n and x.resuelto between w.primera and w.primera + interval '30 days' and w.modulo = any(public.cfx_venta_modulos(x.producto))
      order by x.id, w.primera desc),
    gm as (select g.base, count(distinct (g.n, g.producto)) compras, sum(g.monto) vendido,
        count(distinct (g.n, g.producto)) filter (where exists (select 1 from public.cfx_mp_subs s where s.cuenta = g.cuenta and s.producto = g.producto and s.created_at >= g.primera and (s.estado = 'activa' or s.cobros > 0))) autos
      from g group by 1),
    tp as (select t.id, t.temporada, t.negocio, t.modulo, count(*) n, sum(p.monto) vendido, (array_agg(p.resuelto order by p.resuelto))[3] tercero
      from public.cfx_modulos_temporada t join public.cfx_pagos p on p.temp = t.id and p.estado = 'aprobado' and coalesce(p.dias, 0) > 0 and not coalesce(p.regalo, false) and p.devuelto is null group by t.id),
    tm as (select 'temporada:' || t.temporada base, count(*) compras, sum(t.vendido) vendido, count(*) filter (where exists (select 1 from public.cfx_mp_subs s where s.temp = t.id and (s.estado = 'activa' or s.cobros > 0))) autos,
        count(*) filter (where t.n >= 3) terceros, count(*) filter (where t.n > 3 or exists (select 1 from public.cfx_pagos p where p.producto is not null and p.estado = 'aprobado' and p.devuelto is null and not coalesce(p.regalo, false)
          and coalesce(p.dias, 0) > 0 and p.resuelto > t.tercero and t.modulo = any(public.cfx_venta_modulos(p.producto)) and public.cfx_negocio_cuenta(p.cuenta) = t.negocio)) siguen
      from tp t where exists (select 1 from public.cfx_pagos p where p.temp = t.id and p.resuelto >= de) group by 1),
    b as (select base from v union select base from h union select base from gm union select base from tm)
    select jsonb_agg(to_jsonb(q) order by q.vendido desc nulls last, q.vistos desc) from (
      select b.base clave, s.tipo, coalesce(case when s.tipo in ('lanzamiento', 'ultimo', 'proximo', 'crece') then (select nullif(r.nombre, '') from public.cfx_modulos_registro r where r.clave = s.i)
          when s.tipo in ('temporada', 'feriado') then (select t.nombre || coalesce(' ' || t.anio, '') from public.cfx_temporadas t where t.id::text = s.i)
          when s.tipo in ('anuncio', 'promo') then (select a.titulo from public.cfx_anuncios a where a.id::text = s.i)
          when s.tipo = 'novedad' then (select string_agg(y ->> 't', ' · ') from public.cfx_novedades n cross join jsonb_array_elements(n.items) y where n.id::text = s.i) end, case when s.i = 'plan' then 'Pásate al plan de pago' else '(ya no existe)' end) titulo,
        coalesce(h.push, 0) push, coalesce(v.vistos, 0) vistos, coalesce(v.demos, 0) demos, coalesce(v.clics, 0) clics, coalesce(v.no_mas, 0) no_mas,
        case when s.vende then coalesce(gm.compras, tm.compras, 0) end compras, case when s.vende then coalesce(gm.vendido, tm.vendido, 0) end vendido, case when s.vende then coalesce(gm.autos, tm.autos, 0) end autos,
        case when s.tipo = 'temporada' then coalesce(tm.terceros, 0) end terceros, case when s.tipo = 'temporada' then coalesce(tm.siguen, 0) end siguen
      from b cross join lateral (select split_part(b.base, ':', 1) tipo, split_part(b.base, ':', 2) i, split_part(b.base, ':', 1) in ('lanzamiento', 'ultimo', 'proximo', 'crece', 'temporada') and b.base <> 'crece:plan' vende) s
      left join v on v.base = b.base left join h on h.base = b.base left join gm on gm.base = b.base left join tm on tm.base = b.base
      where s.tipo <> 'promo' limit 200) q), '[]');
end $$;

revoke all on function public.cfx_dia_n(int, int, int, int), public.cfx_pascua(int), public.cfx_feriado_lunes(date), public.cfx_temporadas_catalogo(), public.cfx_temporada_fechas(text, int), public.cfx_temporadas_claves(),
  public.cfx_temporadas_sembrar(), public.cfx_temporadas_tarea(), public.cfx_temporada_datos(public.cfx_temporadas, boolean), public.cfx_temporada_ofertas(public.cfx_temporadas, uuid), public.cfx_temporadas_modulos(),
  public.cfx_temporada_ver(text), public.cfx_aviso_push_texto(text, jsonb), public.cfx_avisos_push_tarea() from public, anon, authenticated;
revoke all on function public.cfx_temporadas_admin(), public.cfx_temporada_guardar(jsonb), public.cfx_temporadas_config(jsonb), public.cfx_avisos_resultados(int) from public, anon;
grant execute on function public.cfx_temporadas_admin(), public.cfx_temporada_guardar(jsonb), public.cfx_temporadas_config(jsonb), public.cfx_avisos_resultados(int) to authenticated;
