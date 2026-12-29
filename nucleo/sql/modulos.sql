-- ---------- Módulos enchufables (C19): se prenden y apagan desde el Centro de Mando → Mis aplicaciones → 🧩 Módulos ----------
-- Cada app dice qué módulos tiene con el gancho cfx_modulos_app() → text[] (si no lo tiene: ninguno). Por defecto quedan prendidos.
insert into public.cfx_config (clave, valor) values ('modulos', '{}') on conflict (clave) do nothing;

-- G195 🧩 CATÁLOGO = REGISTRO DE MÓDULOS (como una tienda de apps): cada módulo es una FICHA en cfx_modulos_registro y se configura en el
-- CM → Control → 🧩 Módulos (nada a mano en el código). Cada app registra sus fichas con cfx_modulo_registrar(jsonb) / cfx_modulos_fichas(...)
-- (insert … on conflict do nothing: lo que Josué editó NUNCA se pisa). Módulo nuevo (después de la migración) llega APAGADO, de pago y con el
-- precio general. precio null = general · prueba_dias null = general · premium = incluido en Premium · gratis_todos (+ gratis_hasta) = gratis
-- para todos (NUNCA precio 0) · en_packs = entra en el pack '*' · lanzamiento {"precio", "hasta", "primeros"} · precio_prox + precio_desde = 📅 programado.
create table if not exists public.cfx_modulos_registro (
  clave        text primary key check (clave ~ '^[a-z_]{2,30}$'),
  nombre       text not null default '',
  icono        text not null default '',
  detalle      text not null default '',
  orden        int not null default 100,
  prendido     boolean not null default false,
  precio       int check (precio is null or precio between 1 and 1000000),
  prueba_dias  int check (prueba_dias is null or prueba_dias between 0 and 30),
  premium      boolean not null default false,
  gratis_todos boolean not null default false,
  gratis_hasta timestamptz,
  en_packs     boolean not null default true,
  lanzamiento  jsonb,
  precio_prox  int check (precio_prox is null or precio_prox between 1 and 1000000),
  precio_desde date,
  precio_avisado timestamptz,
  recomendado  boolean not null default false,
  rubros       text[],
  creado       timestamptz not null default now(),
  editado      timestamptz
);
alter table public.cfx_modulos_registro enable row level security;
revoke all on public.cfx_modulos_registro from anon, authenticated;

-- G207 🗂️ CATEGORÍAS: cada módulo tiene una categoría (la misma lista que agrupa el ☰ Más de las 5 apps: núcleo ayuda.js CFX_CATEGORIAS).
-- categoria null = la de fábrica (cfx_modulo_categoria). Josué la cambia en CM → Control → 🧩 Módulos → ficha. Solo se agrega: nada cambia de nombre.
alter table public.cfx_modulos_registro add column if not exists categoria text;
do $$ begin
  alter table public.cfx_modulos_registro add constraint cfx_modulos_registro_categoria_ck check (categoria is null or categoria ~ '^[a-z_]{2,20}$');
exception when duplicate_object then null; end $$;
-- G210 🚀 LANZAMIENTOS uno a uno: estado 'activo' (como siempre) | 'espera' (no se muestra ni se vende/prueba a quien nunca lo tuvo; 🛡️ quien
-- ya tiene derecho o ya lo usó lo SIGUE viendo: cfx_modulo_ve). De fábrica 'activo': nada cambia hasta que Josué aprieta 🧹 en CM → 🧩 Módulos → 🚀.
-- orden_lanzamiento = orden recomendado · lanzar_el = 📅 programado (el cron lo lanza) · lanzado_at = cuándo se lanzó · clasificacion = solo informativa.
alter table public.cfx_modulos_registro add column if not exists estado text not null default 'activo';
alter table public.cfx_modulos_registro add column if not exists orden_lanzamiento int;
alter table public.cfx_modulos_registro add column if not exists lanzar_el timestamptz;
alter table public.cfx_modulos_registro add column if not exists lanzado_at timestamptz;
alter table public.cfx_modulos_registro add column if not exists clasificacion text;
-- G235 🔜 lo que ya se ANUNCIÓ como "Próximamente" (avisos.sql): {at, precio, hasta, retirado}. No puede salir más caro que eso.
alter table public.cfx_modulos_registro add column if not exists anuncio jsonb;
do $$ begin
  alter table public.cfx_modulos_registro add constraint cfx_modulos_registro_estado_ck check (estado in ('activo', 'espera'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cfx_modulos_registro add constraint cfx_modulos_registro_clasif_ck check (clasificacion is null or clasificacion in ('free', 'premio', 'espera'));
exception when duplicate_object then null; end $$;
-- ¿Está EN ESPERA (todavía no lanzado)? Nunca lanza error.
create or replace function public.cfx_modulo_espera(p_clave text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select r.estado = 'espera' from public.cfx_modulos_registro r where r.clave = p_clave), false)
$$;
revoke all on function public.cfx_modulo_espera(text) from public, anon, authenticated;
-- G216 🙈 OCULTO EN ESTA APP: el módulo no calza aquí. No se ve ni se vende (tienda, ☰ Más, Apagados, recomendados, packs, 🚀 lanzamientos), pero NO se borra:
-- 🛡️ quien ya lo tiene o lo usó lo SIGUE viendo con sus datos (cfx_modulo_ve). Va aparte de estado/prendido: al mostrarlo vuelve tal como estaba.
-- null = nadie decidió · true = oculto · false = Josué dijo "mostrar" (la lista de fábrica no lo vuelve a ocultar). CM → Control → 🧩 Módulos → 🙈.
alter table public.cfx_modulos_registro add column if not exists oculto boolean;
create or replace function public.cfx_modulo_oculto(p_clave text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select r.oculto from public.cfx_modulos_registro r where r.clave = p_clave), false)
$$;
-- Lista de fábrica de cada app (la llama su instalar.sql DESPUÉS de cfx_modulos_fichas). Solo lo que nadie decidió: lo que Josué eligió en el CM no se pisa.
create or replace function public.cfx_modulos_ocultos_fabrica(p_claves text[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.cfx_modulos_registro set oculto = true where clave = any (coalesce(p_claves, '{}')) and oculto is null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.cfx_modulo_oculto(text), public.cfx_modulos_ocultos_fabrica(text[]) from public, anon, authenticated;

-- G229 🗂️ Solo 3 categorías (+ ⚙️ Ajustes, que la pone la app): Ventas · Clientes · Mi negocio. Mismo orden que CFX_CATEGORIAS de ayuda.js.
-- El nombre se cambia en CM → Control → 🧩 Módulos → Fichas → ✏️ Categorías (cfx_config 'modulos_categorias' = {"ventas": "Vender", …}); no se crean más.
create or replace function public.cfx_modulos_categorias() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(c || jsonb_build_object('nombre', coalesce(nullif(trim(n.v ->> (c ->> 'k')), ''), c ->> 'nombre'), 'fabrica', c ->> 'nombre') order by o)
  from jsonb_array_elements('[{"k":"ventas","nombre":"Ventas","ico":"caja","emoji":"💵","detalle":"Caja, cobros, productos, stock y cuentas"},
           {"k":"clientes","nombre":"Clientes","ico":"corazon","emoji":"❤️","detalle":"Chat, premios, cupones, promos, redes y reseñas"},
           {"k":"negocio","nombre":"Mi negocio","ico":"tienda","emoji":"🏪","detalle":"Perfil, equipo, agenda, reportes, asistente y tu plan"}]'::jsonb) with ordinality x(c, o)
  left join lateral (select valor v from public.cfx_config where clave = 'modulos_categorias') n on true
$$;
-- Categoría de fábrica de cada módulo (clave del registro). Lo que no está aquí → 'negocio'.
create or replace function public.cfx_modulo_categoria(p_clave text) returns text
language sql immutable as $$
  select case
    when p_clave in ('cierre_caja', 'acuerdo', 'escalonado', 'gastos_fijos', 'cuentas_pagar', 'aviso_vence', 'tarifas', 'descuentos', 'productos', 'stock',
                     'proveedores', 'presupuesto', 'mercadolibre', 'courier', 'certificadas', 'tradein', 'encargos', 'tallas', 'ofertas') then 'ventas'
    when p_clave in ('chat', 'calificaciones', 'carrito', 'sellos', 'puntos', 'cupones', 'giftcards', 'membresia', 'suscripciones', 'plan_mant', 'frecuentes', 'recordatorios',
                     'garantias', 'pasaporte', 'aviso_lista', 'mantencion', 'promos', 'fechas', 'campanas', 'redes', 'agenda_redes', 'estudio', 'resenas', 'portafolio', 'destacar', 'medicion') then 'clientes'
    else 'negocio' end
$$;
-- La que manda: la que puso Josué en la ficha (si existe esa categoría) o la de fábrica.
create or replace function public.cfx_modulo_categoria_de(p_clave text, p_cat text) returns text
language sql stable as $$
  select case when p_cat is not null and exists (select 1 from jsonb_array_elements(public.cfx_modulos_categorias()) c where c ->> 'k' = p_cat) then p_cat
              else public.cfx_modulo_categoria(p_clave) end
$$;
grant execute on function public.cfx_modulos_categorias(), public.cfx_modulo_categoria(text), public.cfx_modulo_categoria_de(text, text) to anon, authenticated;

-- Registra una ficha (si ya existe, no la toca). Sin nombre/detalle: los toma de la biblioteca cfx_modulos_catalogo().
-- Migración (la 1.ª vez en esta base): prendido como estaba (cfx_config 'modulos'), su precio de antes, y precio 0 → 🎁 gratis para todos.
create or replace function public.cfx_modulo_registrar(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare k text := lower(trim(coalesce(p ->> 'clave', ''))); c record; v jsonb; migrado boolean; pr int; nom text;
begin
  if k !~ '^[a-z_]{2,30}$' then raise exception 'Clave de módulo no válida: %', k; end if;
  if exists (select 1 from public.cfx_modulos_registro where clave = k) then return false; end if;
  v := coalesce((select valor from public.cfx_config where clave = 'modulos_venta'), '{}');
  migrado := coalesce(((select valor from public.cfx_config where clave = 'modulos_registro') ->> 'migrado')::boolean, false);
  begin execute 'select nombre, detalle from public.cfx_modulos_catalogo() where clave = $1' into c using k; exception when others then c := null; end;
  pr := case when (v #>> array['precios', k]) ~ '^\d+$' then (v #>> array['precios', k])::int end;
  nom := coalesce(nullif(trim(p ->> 'nombre'), ''), c.nombre, k);
  insert into public.cfx_modulos_registro (clave, nombre, icono, detalle, orden, prendido, precio, premium, gratis_todos, en_packs)
  values (k, nom, coalesce(nullif(p ->> 'icono', ''), case when nom ~ '^[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]+ ' then split_part(nom, ' ', 1) else '' end),
          left(coalesce(nullif(trim(p ->> 'detalle'), ''), c.detalle, ''), 400), coalesce((p ->> 'orden')::int, 100),
          coalesce((p ->> 'prendido')::boolean, ((select valor from public.cfx_config where clave = 'modulos') ->> k)::boolean, not migrado),
          case when pr between 1 and 1000000 then pr end, coalesce((p ->> 'premium')::boolean, false),
          coalesce(pr = 0 and not migrado, false), coalesce((p ->> 'en_packs')::boolean, k <> 'otro_negocio'))
  on conflict (clave) do nothing;
  return true;
end $$;
-- G211 🧭 RUBROS de fábrica: dónde CALZA cada módulo (null = en todos). Claves = lo que devuelve el gancho cfx_negocio_rubro_app(uuid) de cada app:
-- Despega (comida, restaurante, almacen, ropa, belleza, salud, oficios, tecnologia, artesania, mascotas, hogar, plantas, clases, otro) · Reservaki
-- (barberia, spa) · BiciTaller (taller) · Billetera (almacen, feria, catalogo, emprendimiento, servicios, educacion, club, personal, otro) · Estaciona
-- (estacionamiento). Con rubro que no calza, el módulo NO sale como "Recomendado para ti" (aunque tenga ⭐ recomendado). Josué lo cambia en la ficha.
create or replace function public.cfx_modulo_rubros_fabrica(p_clave text) returns text[]
language sql immutable as $$
  select case p_clave
    when 'ficha'     then array['taller', 'estacionamiento']  -- revisión G211: en Despega, Reservaki y Billetera sobra
    when 'tallas'    then array['taller', 'ropa']
    when 'arriendos' then array['taller']  -- Estaciona ya tiene 3 formas de arriendo mensual (no duplicar); Despega/Reservaki/Billetera sobra
    when 'ofertas'   then array['taller', 'tecnologia', 'ropa', 'hogar', 'artesania', 'plantas', 'mascotas']
    when 'garantias' then array['taller', 'tecnologia', 'oficios', 'hogar']
    end
$$;
grant execute on function public.cfx_modulo_rubros_fabrica(text) to anon, authenticated;

-- Lo que llama cada app con su lista (en orden) y sus módulos 🌟 incluidos en Premium de fábrica. Deja marcada la migración.
create or replace function public.cfx_modulos_fichas(p_claves text[], p_premium text[] default '{}') returns int
language plpgsql security definer set search_path = '' as $$
declare k text; i int := 0; n int := 0;
begin
  foreach k in array coalesce(p_claves, '{}') loop
    i := i + 1;
    if public.cfx_modulo_registrar(jsonb_build_object('clave', k, 'orden', i * 10, 'premium', k = any(coalesce(p_premium, '{}')))) then n := n + 1; end if;
  end loop;
  insert into public.cfx_config (clave, valor) values ('modulos_registro', jsonb_build_object('migrado', true, 'desde', now()))
  on conflict (clave) do update set valor = jsonb_build_object('desde', now()) || public.cfx_config.valor || '{"migrado": true}';  -- 'desde' = la 1.ª vez
  -- G211 🧭 rubros de fábrica solo donde no hay nada (lo que Josué puso en la ficha, aunque sea vacío, se respeta)
  update public.cfx_modulos_registro set rubros = public.cfx_modulo_rubros_fabrica(clave)
  where rubros is null and public.cfx_modulo_rubros_fabrica(clave) is not null;
  return n;
end $$;
revoke all on function public.cfx_modulo_registrar(jsonb), public.cfx_modulos_fichas(text[], text[]) from public, anon, authenticated;

-- G195: los módulos de la app = las fichas del registro (en orden). Base sin registro todavía: el gancho viejo cfx_modulos_app().
create or replace function public.cfx_modulos_de_app() returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare r text[];
begin
  if exists (select 1 from public.cfx_modulos_registro) then
    return array(select clave from public.cfx_modulos_registro order by orden, clave);
  end if;
  if to_regprocedure('public.cfx_modulos_app()') is null then return '{}'; end if;
  execute 'select public.cfx_modulos_app()' into r;
  return coalesce(r, '{}');
end $$;

create or replace function public.cfx_modulo(p_clave text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.cfx_modulos_registro) then  -- G195: prendido en el registro
    return coalesce((select prendido from public.cfx_modulos_registro where clave = p_clave), false)  -- y el interruptor viejo (cfx_config) también manda si dice apagado
      and coalesce(((select valor from public.cfx_config where clave = 'modulos') ->> p_clave)::boolean, true);
  end if;
  return p_clave = any(public.cfx_modulos_de_app())
    and coalesce(((select valor from public.cfx_config where clave = 'modulos') ->> p_clave)::boolean, true);
end $$;

-- G229 · ¿Alguien lo puede estar usando? Prendido, o apagado pero con algún negocio que lo pagó y no ha vencido. Quién exactamente: cfx_modulo_de.
create or replace function public.cfx_modulo_vivo(p_clave text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.cfx_modulo(p_clave) then return true; end if;
  if to_regclass('public.cfx_modulos_negocio') is null or to_regprocedure('public.cfx_modulo_pagado(text,uuid)') is null then return false; end if;
  return exists (select 1 from public.cfx_modulos_negocio m where m.modulo = p_clave and public.cfx_modulo_pagado(p_clave, m.negocio));
end $$;
revoke all on function public.cfx_modulo_vivo(text) from public, anon, authenticated;

-- Para la app (esconde lo apagado): {"chat": true, ...}. Un negocio (o su equipo) ve lo que tiene activo (G19: módulos de pago).
create or replace function public.cfx_modulos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public.cfx_negocio_cuenta(auth.uid()); oc jsonb;
begin
  -- G216 🙈 "_ocultos": los que esta cuenta no debe ver ni en Apagados (ayuda.js los saca del ☰ Más). Solo viene si hay alguno.
  select case when count(*) > 0 then jsonb_build_object('_ocultos', jsonb_agg(r.clave order by r.clave)) else '{}' end into oc
    from public.cfx_modulos_registro r where r.oculto and not public.cfx_modulo_ve(r.clave, n);
  -- G229 🗂️ "_cats": nombres de las 3 categorías y los módulos que Josué movió (la app arma el ☰ Más igual que el CM). Solo a un negocio.
  if n is not null then oc := oc || jsonb_build_object('_cats', jsonb_build_object(
    'nombres', (select jsonb_object_agg(c ->> 'k', c ->> 'nombre') from jsonb_array_elements(public.cfx_modulos_categorias()) c),
    'de', (select coalesce(jsonb_object_agg(r.clave, r.categoria), '{}') from public.cfx_modulos_registro r where r.categoria in ('ventas', 'clientes', 'negocio')))); end if;
  -- G230 🆕 "_nuevos": {"clave": hasta cuándo dice Nuevo} = 7 días desde que ESTE negocio lo obtuvo; lo incluido (Premium o gratis, sin derecho propio), desde
  -- que se lanzó. El 🎁 regalo de bienvenida ('transicion') no cuenta: eran módulos que ya usaba. Solo viene si hay alguno.
  if n is not null then
    oc := oc || coalesce((select jsonb_build_object('_nuevos', jsonb_object_agg(x.clave, x.desde + interval '7 days')) from (
      select r.clave, case when m.negocio is not null and public.cfx_modulo_derecho(r.clave, n) then case when m.origen <> 'transicion' then coalesce(m.obtenido, m.creado) end
                           when r.estado = 'activo' then r.lanzado_at end desde
      from public.cfx_modulos_registro r left join public.cfx_modulos_negocio m on m.negocio = n and m.modulo = r.clave) x
      where x.desde > now() - interval '7 days' and public.cfx_modulo_de(x.clave, n) having count(*) > 0), '{}');
  end if;
  -- G235 🎉 "_fechas": al dueño, si puede usar Campañas de temporada ('si') o le queda su campaña gratis ('gratis'). El ☰ Más la suma sola.
  if n is not null then oc := oc || coalesce(public.cfx_fechas_menu(n), '{}'); end if;
  if n is not null and (coalesce((public.cfx_venta() ->> 'activo')::boolean, false)
      or exists (select 1 from public.cfx_modulos_registro where estado = 'espera' or oculto)) then return public.cfx_modulos_de(n) || oc; end if;  -- G210 🚀
  return coalesce((select jsonb_object_agg(k, public.cfx_modulo(k)) from unnest(public.cfx_modulos_de_app()) k), '{}') || oc;
end $$;

-- Para el Centro de Mando: con nombre y para qué sirve.
create or replace function public.cfx_modulos_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return coalesce((select jsonb_agg(jsonb_build_object('clave', k, 'nombre', coalesce(r.nombre, c.nombre, k), 'detalle', coalesce(r.detalle, c.detalle, ''),
      'activo', public.cfx_modulo(k), 'precio', public.cfx_venta_precio(k), 'categoria', public.cfx_modulo_categoria_de(k, r.categoria), 'nota', case when to_regprocedure('public.cfx_modulo_nota(text)') is not null then public.cfx_modulo_nota(k) end,
      'negocios', (select count(*) from public.cfx_modulos_negocio m where m.modulo = k and m.hasta > now()),
      'estado', coalesce(r.estado, 'activo'), 'oculto', coalesce(r.oculto, false), 'orden_lanzamiento', r.orden_lanzamiento, 'lanzar_el', r.lanzar_el, 'lanzado_at', r.lanzado_at, 'clasificacion', r.clasificacion) order by o)  -- G210 🚀
    from unnest(public.cfx_modulos_de_app()) with ordinality u(k, o)
    left join public.cfx_modulos_registro r on r.clave = k
    left join public.cfx_modulos_catalogo() c on c.clave = k), '[]');
end $$;

create or replace function public.cfx_modulo_guardar(p_clave text, p_activo boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  if not coalesce(p_clave = any(public.cfx_modulos_de_app()), false) then raise exception 'Esta app no tiene ese módulo'; end if;
  insert into public.cfx_config (clave, valor) values ('modulos', jsonb_build_object(p_clave, coalesce(p_activo, true)))
  on conflict (clave) do update set valor = public.cfx_config.valor || excluded.valor;
  update public.cfx_modulos_registro set prendido = coalesce(p_activo, true), editado = now() where clave = p_clave;  -- G195
  perform public.cfx_anotar('módulo', p_clave || case when coalesce(p_activo, true) then ' prendido' else ' apagado' end);
  return public.cfx_modulos_admin();
end $$;

revoke all on function public.cfx_modulos_de_app(), public.cfx_modulo(text) from public, anon, authenticated;
revoke all on function public.cfx_modulos(), public.cfx_modulos_admin(), public.cfx_modulo_guardar(text, boolean) from public, anon;
grant execute on function public.cfx_modulos() to anon, authenticated;
grant execute on function public.cfx_modulos_admin(), public.cfx_modulo_guardar(text, boolean) to authenticated;
