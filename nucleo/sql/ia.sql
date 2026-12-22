-- G209 🧠 Asistente IA (módulo 'ia'): números del Análisis nocturno para responder preguntas ("¿cuánto vendí?", "¿qué se me acaba?").
--   cfx_ia_resumen() → { resumen, semana, acaba, acaba_total, riesgo, riesgo_total, quietos, quietos_total, calculado } del negocio del usuario,
--   o null si no hay negocio, el módulo 'ia' está apagado para él o aún no hay fila en cfx_analisis. Re-ejecutable.
create or replace function public.cfx_ia_resumen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid;
begin
  if auth.uid() is null or to_regprocedure('public.cfx_analisis_negocio(uuid)') is null or to_regclass('public.cfx_analisis') is null then return null; end if;
  execute 'select public.cfx_analisis_negocio($1)' into n using auth.uid();
  if n is null or not coalesce(public.cfx_modulo_de('ia', n), false) then return null; end if;
  return (select jsonb_build_object('resumen', datos -> 'resumen', 'semana', datos -> 'semana', 'acaba', datos -> 'acaba', 'acaba_total', datos -> 'acaba_total',
    'riesgo', datos -> 'riesgo', 'riesgo_total', datos -> 'riesgo_total', 'quietos', datos -> 'quietos', 'quietos_total', datos -> 'quietos_total', 'calculado', calculado)
    from public.cfx_analisis where clave = n::text);
end $$;
revoke all on function public.cfx_ia_resumen() from public, anon;
grant execute on function public.cfx_ia_resumen() to authenticated;

-- G209 ☀️ Coach (módulo 'ia'): consejos del día que deja el Análisis nocturno (analisis.py → datos.coach).
--   cfx_ia_coach() → { coach: [{k, ico, t, d, accion, tel?, wa?}], calculado } o null (mismo control que cfx_ia_resumen). Re-ejecutable.
create or replace function public.cfx_ia_coach() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid;
begin
  if auth.uid() is null or to_regprocedure('public.cfx_analisis_negocio(uuid)') is null or to_regclass('public.cfx_analisis') is null then return null; end if;
  execute 'select public.cfx_analisis_negocio($1)' into n using auth.uid();
  if n is null or not coalesce(public.cfx_modulo_de('ia', n), false) then return null; end if;
  return (select jsonb_build_object('coach', coalesce(datos -> 'coach', '[]'::jsonb), 'calculado', calculado) from public.cfx_analisis where clave = n::text);
end $$;
revoke all on function public.cfx_ia_coach() from public, anon;
grant execute on function public.cfx_ia_coach() to authenticated;

-- =====================================================================
-- G218 🧠 Asistente que HACE: 📝 notas y ⏰ recordatorios con aviso al celular, y 📊 números EN VIVO (sin esperar al Análisis nocturno).
--   Todo es de la CUENTA que lo escribe (auth.uid()); el módulo 'ia' se exige para crear, nunca para ver o borrar lo ya anotado.
--   Ganchos opcionales de cada app:
--     cfx_ia_datos_app(n uuid, u uuid) → jsonb   ventas por día y clientes del negocio n; null si la cuenta u no puede ver la plata
--     cfx_nota_aviso_app(u uuid, texto text) → void   avisar con el link propio de la app (sin gancho: cfx_avisar)
-- =====================================================================
create table if not exists public.cfx_notas (
  id        uuid primary key,
  cuenta    uuid not null,
  texto     text not null check (char_length(texto) between 1 and 300),
  cuando    timestamptz,
  repite    text check (repite in ('dia', 'semana', 'mes')),
  dia       smallint,  -- día del mes pedido (el 31 sigue siendo 31 después de febrero)
  avisada   timestamptz,
  hecha     timestamptz,
  creada    timestamptz not null default now()
);
create index if not exists cfx_notas_cuenta on public.cfx_notas (cuenta, creada desc);
create index if not exists cfx_notas_tocan on public.cfx_notas (cuando) where hecha is null and avisada is null and cuando is not null;
alter table public.cfx_notas enable row level security;
revoke all on public.cfx_notas from anon, authenticated;

-- ¿Puede usar el asistente? (módulo prendido para su negocio)
create or replace function public._cfx_ia_puede(u uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare n uuid;
begin
  if u is null then return false; end if;
  n := public.cfx_negocio_cuenta(u);
  return n is not null and coalesce(public.cfx_modulo_de('ia', n), false);
end $$;

-- Guardar: el id lo pone el teléfono → repetir el mismo envío (se cortó la red) no anota dos veces.
create or replace function public.cfx_nota_guardar(p_id uuid, p_texto text, p_cuando timestamptz default null, p_repite text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text := left(trim(regexp_replace(coalesce(p_texto, ''), '[<>]', '', 'g')), 300);
begin
  if u is null then return jsonb_build_object('error', 'Inicia sesión de nuevo'); end if;
  if p_id is null or t = '' then return jsonb_build_object('error', 'Escribe la nota'); end if;
  if exists (select 1 from public.cfx_notas where id = p_id) then
    if not exists (select 1 from public.cfx_notas where id = p_id and cuenta = u) then return jsonb_build_object('error', 'Nota no válida'); end if;
    return jsonb_build_object('ok', true, 'repetido', true);
  end if;
  if not public._cfx_ia_puede(u) then return jsonb_build_object('error', 'El asistente no está activo en tu cuenta'); end if;
  if p_repite is not null and (p_repite not in ('dia', 'semana', 'mes') or p_cuando is null) then return jsonb_build_object('error', 'Repetición no válida'); end if;
  if p_cuando is not null and p_cuando < now() - interval '2 minutes' then return jsonb_build_object('error', 'Esa hora ya pasó'); end if;
  if p_cuando > now() + interval '2 years' then return jsonb_build_object('error', 'La fecha puede ser hasta 2 años más'); end if;
  if (select count(*) from public.cfx_notas where cuenta = u and hecha is null) >= 500 then return jsonb_build_object('error', 'Tienes 500 notas pendientes: marca algunas como listas'); end if;
  insert into public.cfx_notas (id, cuenta, texto, cuando, repite, dia)
    values (p_id, u, t, p_cuando, p_repite, extract(day from p_cuando at time zone 'America/Santiago')) on conflict (id) do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.cfx_notas_lista(p_hechas boolean default false) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'texto', x.texto, 'cuando', x.cuando, 'repite', x.repite, 'avisada', x.avisada, 'hecha', x.hecha, 'creada', x.creada)
    order by x.cuando nulls last, x.creada desc), '[]')
  from (select * from public.cfx_notas where cuenta = auth.uid() and (hecha is not null) = coalesce(p_hechas, false) order by creada desc limit 500) x
$$;

-- Marcar lista (true) o volver a pendiente (false). Una que se repite deja de repetirse al marcarla lista.
create or replace function public.cfx_nota_hecha(p_id uuid, p_hecha boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.cfx_notas set hecha = case when coalesce(p_hecha, true) then now() end where id = p_id and cuenta = auth.uid();
  return jsonb_build_object('ok', found);
end $$;
create or replace function public.cfx_nota_borrar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.cfx_notas where id = p_id and cuenta = auth.uid();
  return jsonb_build_object('ok', found);
end $$;

-- ⏰ Cada minuto: avisa lo que ya tocó. skip locked = nunca dos veces; un aviso que falla no frena a los demás y se reintenta al minuto.
create or replace function public.cfx_notas_avisar() returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0; sig timestamp; mes timestamp;
begin
  for r in select * from public.cfx_notas where hecha is null and avisada is null and cuando <= now() order by cuando limit 300 for update skip locked loop
    begin
      if to_regprocedure('public.cfx_nota_aviso_app(uuid,text)') is not null then execute 'select public.cfx_nota_aviso_app($1, $2)' using r.cuenta, r.texto;
      else perform public.cfx_avisar(r.cuenta, '⏰ Recordatorio', left(r.texto, 240)); end if;
      if r.repite is null then update public.cfx_notas set avisada = now() where id = r.id;
      else
        -- Misma hora de Chile aunque cambie el horario de verano; si estuvo detenido, salta a la próxima que viene (sin ráfaga de avisos viejos).
        sig := r.cuando at time zone 'America/Santiago';
        loop
          if r.repite = 'mes' then
            mes := date_trunc('month', sig) + interval '1 month';
            sig := mes + make_interval(days => least(coalesce(r.dia, 1), extract(day from mes + interval '1 month' - interval '1 day')::int) - 1) + (sig - date_trunc('day', sig));
          else sig := sig + case r.repite when 'dia' then interval '1 day' else interval '7 days' end; end if;
          exit when (sig at time zone 'America/Santiago') > now();
        end loop;
        update public.cfx_notas set cuando = sig at time zone 'America/Santiago' where id = r.id;
      end if;
      n := n + 1;
    exception when others then raise warning 'cfx_notas_avisar %: %', r.id, sqlerrm;
    end;
  end loop;
  return n;
end $$;

-- 📊 Números en vivo del negocio (gancho de la app). null = módulo apagado, sin gancho o la cuenta no puede ver la plata.
create or replace function public.cfx_ia_datos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); r jsonb;
begin
  if not public._cfx_ia_puede(u) or to_regprocedure('public.cfx_ia_datos_app(uuid,uuid)') is null then return null; end if;
  execute 'select public.cfx_ia_datos_app($1, $2)' into r using public.cfx_negocio_cuenta(u), u;
  if r is null then return null; end if;
  return r || jsonb_build_object('hoy', (now() at time zone 'America/Santiago')::date);
end $$;

revoke all on function public._cfx_ia_puede(uuid), public.cfx_notas_avisar() from public, anon, authenticated;
revoke all on function public.cfx_nota_guardar(uuid, text, timestamptz, text), public.cfx_notas_lista(boolean), public.cfx_nota_hecha(uuid, boolean), public.cfx_nota_borrar(uuid), public.cfx_ia_datos() from public, anon;
grant execute on function public.cfx_nota_guardar(uuid, text, timestamptz, text), public.cfx_notas_lista(boolean), public.cfx_nota_hecha(uuid, boolean), public.cfx_nota_borrar(uuid), public.cfx_ia_datos() to authenticated;
do $$ begin
  if to_regprocedure('public.cfx_ia_datos_app(uuid,uuid)') is not null then revoke all on function public.cfx_ia_datos_app(uuid, uuid) from public, anon, authenticated; end if;
  if to_regprocedure('public.cfx_nota_aviso_app(uuid,text)') is not null then revoke all on function public.cfx_nota_aviso_app(uuid, text) from public, anon, authenticated; end if;
end $$;
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cfx-notas';
  perform cron.schedule('cfx-notas', '* * * * *', 'select public.cfx_notas_avisar()');
exception when others then raise notice 'Sin pg_cron: los recordatorios se ven al abrir la app';
end $$;

-- =====================================================================
-- G222 🎓 El Asistente aprende: frases que la gente escribe → opción que eligió (aprendida) o pregunta que todavía no sabe responder (pendiente).
--   La frase llega ya limpia del teléfono (sin números, correos ni nombres reconocidos) y aquí se limpia otra vez. negocio null = la enseñó el admin (vale para todos).
--   Un negocio ve lo suyo + lo del admin + lo que 3 o más negocios enseñaron igual. Nunca ve de quién vino.
-- =====================================================================
create table if not exists public.cfx_ia_frases (
  id        bigserial primary key,
  negocio   uuid,
  cuenta    uuid,
  frase     text not null check (char_length(frase) between 3 and 160),
  clave     text not null default '' check (char_length(clave) <= 80),
  titulo    text not null default '' check (char_length(titulo) <= 80),
  respuesta text not null default '' check (char_length(respuesta) <= 600),
  estado    text not null default 'pendiente' check (estado in ('pendiente', 'aprendida', 'descartada')),
  veces     int not null default 1,
  creado    timestamptz not null default now(),
  visto     timestamptz not null default now()
);
create unique index if not exists cfx_ia_frases_una on public.cfx_ia_frases (coalesce(negocio, '00000000-0000-0000-0000-000000000000'::uuid), frase);
create index if not exists cfx_ia_frases_estado on public.cfx_ia_frases (estado, frase);
alter table public.cfx_ia_frases enable row level security;
revoke all on public.cfx_ia_frases from anon, authenticated;

create or replace function public._cfx_ia_limpia(t text) returns text
language sql immutable set search_path = '' as $$
  select left(trim(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(t, '')), '\S+@\S+', ' correo ', 'g'), '[0-9]+', ' # ', 'g'), '[^a-zñáéíóúü#]+', ' ', 'g')), 160)
$$;

-- ¿De quién es la memoria? El negocio con el módulo prendido; el administrador y sus socios (el Centro de Mando no tiene negocios ni módulos) usan su cuenta.
create or replace function public._cfx_ia_memoria(u uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if u is null then return null; end if;
  if public._cfx_ia_puede(u) then return public.cfx_negocio_cuenta(u); end if;
  if u = auth.uid() and public.cfx_yo() ->> 'rol' = 'admin' then return u; end if;
  return null;
end $$;

-- Anotar una frase. Sin p_clave = no la entendió (pendiente). Con p_clave = la persona eligió esa opción (aprendida).
create or replace function public.cfx_ia_anotar(p_frase text, p_clave text default null, p_titulo text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n uuid := public._cfx_ia_memoria(auth.uid()); f text := trim(public._cfx_ia_limpia(p_frase)); k text := left(coalesce(p_clave, ''), 80); t text := left(trim(regexp_replace(coalesce(p_titulo, ''), '[<>]', '', 'g')), 80);
begin
  if u is null then return jsonb_build_object('error', 'Inicia sesión de nuevo'); end if;
  if char_length(f) < 3 then return jsonb_build_object('error', 'Frase muy corta'); end if;
  if n is null then return jsonb_build_object('error', 'El asistente no está activo en tu cuenta'); end if;
  if not exists (select 1 from public.cfx_ia_frases where negocio = n and frase = f) then
    if (select count(*) from public.cfx_ia_frases where cuenta = u and creado > now() - interval '1 day') >= 200 then return jsonb_build_object('error', 'Demasiadas por hoy'); end if;
    delete from public.cfx_ia_frases where negocio = n and visto < now() - interval '1 year';
    if (select count(*) from public.cfx_ia_frases where negocio = n) >= 2000 then return jsonb_build_object('error', 'Memoria llena'); end if;
  end if;
  insert into public.cfx_ia_frases as x (negocio, cuenta, frase, clave, titulo, estado) values (n, u, f, k, t, case when k = '' then 'pendiente' else 'aprendida' end)
  on conflict (coalesce(negocio, '00000000-0000-0000-0000-000000000000'::uuid), frase) do update set veces = x.veces + 1, visto = now(), cuenta = u,
    clave = case when k = '' then x.clave else k end, titulo = case when k = '' then x.titulo else t end, estado = case when k = '' then x.estado else 'aprendida' end;
  return jsonb_build_object('ok', true);
end $$;

-- Lo que sabe el asistente de este negocio: [{ f, k, t, r, mio }]. Orden: lo suyo, lo del admin, lo que coinciden 3 o más negocios.
create or replace function public.cfx_ia_aprendido() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n uuid := public._cfx_ia_memoria(auth.uid());
begin
  if n is null then return '[]'::jsonb; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('f', y.frase, 'k', y.clave, 't', y.titulo, 'r', y.respuesta, 'mio', y.o = 1) order by y.o, y.veces desc), '[]') from (
    select * from (
      select distinct on (z.frase) z.* from (
        select frase, clave, titulo, respuesta, veces, 1 o from public.cfx_ia_frases where negocio = n and estado = 'aprendida'
        union all select frase, clave, titulo, respuesta, veces, 2 from public.cfx_ia_frases where negocio is null and estado = 'aprendida'
        union all select frase, clave, max(titulo), '', sum(veces)::int, 3 from public.cfx_ia_frases where negocio is not null and estado = 'aprendida' group by frase, clave having count(*) >= 3
      ) z order by z.frase, z.o, z.veces desc
    ) w order by w.o, w.veces desc limit 800) y);
end $$;

-- Administrador (CM → Mensajes → 🎓): preguntas sin respuesta, juntas por frase; enseñar o descartar.
create or replace function public.cfx_ia_frases_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return jsonb_build_object('aprendidas', (select count(*) from public.cfx_ia_frases where estado = 'aprendida'),
    'pendientes', (select coalesce(jsonb_agg(jsonb_build_object('frase', x.frase, 'veces', x.veces, 'negocios', x.negocios, 'visto', x.visto) order by x.veces desc, x.visto desc), '[]')
      from (select frase, sum(veces) veces, count(*) negocios, max(visto) visto from public.cfx_ia_frases where estado = 'pendiente' group by frase order by 2 desc, 4 desc limit 200) x));
end $$;
create or replace function public.cfx_ia_ensenar(p_frase text, p_respuesta text, p_titulo text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f text := trim(public._cfx_ia_limpia(p_frase)); r text := left(trim(regexp_replace(coalesce(p_respuesta, ''), '[<>]', '', 'g')), 600); t text := left(trim(regexp_replace(coalesce(p_titulo, ''), '[<>]', '', 'g')), 80); c record; n int := 0;
begin
  perform <CHK>;
  if char_length(f) < 3 then return jsonb_build_object('error', 'Frase muy corta'); end if;
  if r = '' and t = '' then return jsonb_build_object('error', 'Escribe la respuesta o la opción que abre'); end if;
  insert into public.cfx_ia_frases as x (negocio, frase, titulo, respuesta, estado) values (null, f, t, r, 'aprendida')
  on conflict (coalesce(negocio, '00000000-0000-0000-0000-000000000000'::uuid), frase) do update set titulo = t, respuesta = r, estado = 'aprendida', visto = now();
  for c in with b as (delete from public.cfx_ia_frases where negocio is not null and frase = f and estado = 'pendiente' returning cuenta) select distinct cuenta from b where cuenta is not null limit 200 loop
    begin perform public.cfx_avisar(c.cuenta, '🎓 Tu asistente aprendió algo nuevo', 'Ya sé responder: “' || left(f, 120) || '”. Pregúntamelo de nuevo.'); n := n + 1; exception when others then null; end;
  end loop;
  return jsonb_build_object('ok', true, 'avisados', n);
end $$;
create or replace function public.cfx_ia_descartar(p_frase text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform <CHK>;
  update public.cfx_ia_frases set estado = 'descartada' where frase = p_frase and estado = 'pendiente';
  return jsonb_build_object('ok', found);
end $$;
revoke all on function public._cfx_ia_limpia(text), public._cfx_ia_memoria(uuid) from public, anon, authenticated;
revoke all on function public.cfx_ia_anotar(text, text, text), public.cfx_ia_aprendido(), public.cfx_ia_frases_lista(), public.cfx_ia_ensenar(text, text, text), public.cfx_ia_descartar(text) from public, anon;
grant execute on function public.cfx_ia_anotar(text, text, text), public.cfx_ia_aprendido(), public.cfx_ia_frases_lista(), public.cfx_ia_ensenar(text, text, text), public.cfx_ia_descartar(text) to authenticated;
