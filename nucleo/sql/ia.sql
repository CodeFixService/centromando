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
