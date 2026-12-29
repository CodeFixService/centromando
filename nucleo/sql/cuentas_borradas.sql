
-- ═══════════ G225 🧹 CUENTAS BORRADAS: nada queda sin dueño ═══════════
-- Las tablas cfx_* guardan el negocio como un uuid suelto (sin FK): al eliminar la cuenta, lo propio de la app se iba por cascada y esto quedaba.
-- Corre SOLO al borrarse de verdad la fila de la cuenta (profiles/perfiles) o del local (barberias/talleres/negocios), venga de donde venga
-- (la persona, el dueño, el CM o los 30 días de Billetera). No toca lo que ya había quedado suelto antes.
-- Se CONSERVA a propósito: pagos y cobros (cfx_pagos, cfx_mp_*cobros/subs, cfx_recurrente_cobros), boletas, historial de módulos, referidos,
-- aceptaciones y derechos legales, registro de cambios y los mensajes a soporte. Lo que un cliente dejó en OTRO negocio es de ese negocio.
create or replace function public.cfx_cuenta_borrar(p uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare q text; d record;
begin
  if p is null then return; end if;
  -- Cada paso por separado: si uno falla, la cuenta se borra igual y la falla queda en CM → Salud.
  foreach q in array array[
    'select public.cfx_fid_borrar($1)', 'select public.cfx_calif_borrar($1)', 'select public.cfx_carrito_borrar($1)', 'select public.cfx_modulos_borrar($1)',
    'delete from public.cfx_giftcards where negocio = $1',        -- sus usos se van con ella
    'delete from public.cfx_encargos where negocio = $1',
    'delete from public.cfx_garantias where negocio = $1',
    'delete from public.cfx_fichas where negocio = $1', 'delete from public.cfx_fichas_cfg where negocio = $1',
    'delete from public.cfx_arriendos where negocio = $1',        -- antes que sus artículos (FK restrict)
    'delete from public.cfx_arr_items where negocio = $1', 'delete from public.cfx_arr_conf where negocio = $1',
    'delete from public.cfx_ofertas where negocio = $1',
    'delete from public.cfx_claves where negocio = $1',
    'delete from public.cfx_notas where cuenta = $1',
    'delete from public.cfx_ia_frases where negocio = $1 or (negocio is null and cuenta = $1)',
    'delete from public.cfx_catalogo_propio where negocio = $1', 'delete from public.cfx_tallas_cfg where negocio = $1',
    'delete from public.cfx_redes where negocio = $1', 'delete from public.cfx_resenas where negocio = $1',
    'delete from public.cfx_estudio where negocio = $1', 'delete from public.cfx_anuncios where negocio = $1',
    'delete from public.cfx_anuncio_vistos where cuenta = $1', 'delete from public.cfx_lanzamiento_vistos where cuenta = $1',
    'delete from public.cfx_crece_vistos where cuenta = $1',
    'delete from public.cfx_avisos_vistos where cuenta = $1', 'delete from public.cfx_avisos_push where cuenta = $1', 'delete from public.cfx_modulos_avisame where cuenta = $1', 'delete from public.cfx_avisos_prefs where cuenta = $1',
    'delete from public.cfx_promo_silencio where cuenta = $1 or negocio = $1', 'delete from public.cfx_fechas_gratis where negocio = $1',
    'delete from public.cfx_caja_turnos where negocio = $1',
    'delete from public.cfx_contador where negocio = $1',         -- el link del contador deja de abrir
    'delete from public.cfx_equipos where usuario = $1',
    -- Plata: el historial queda; solo se apaga lo que seguiría corriendo y se botan las llaves (si una suscripción sigue viva en
    -- Mercado Pago, su llave queda para poder revisarla).
    'update public.cfx_recurrentes set activa = false, updated_at = now() where negocio = $1 and activa',
    'update public.cfx_boleta_cuentas set apikey = null, modo = ''manual'' where negocio_id = $1 and (apikey is not null or modo <> ''manual'')',
    'delete from public.cfx_flow_negocio where negocio = $1',
    'delete from public.cfx_mp_negocio where negocio = $1 and not exists (select 1 from public.cfx_mp_neg_subs s where s.negocio = $1 and s.estado <> ''cancelada'')',
    'delete from public.cfx_dominios where (dueno = $1 or negocio = $1::text) and estado in (''pedido'', ''rechazado'')'
  ] loop
    begin execute q using p;
    exception when others then
      begin perform public.cfx_error_anotar('Cuenta borrada: no se limpió todo · ' || sqlerrm, q, 'base'); exception when others then null; end;
    end;
  end loop;
  -- 🌐 Dominio andando: igual que al quitarlo (deja de abrir y el CM recibe el aviso para sacarlo de Cloudflare).
  for d in select * from public.cfx_dominios where (dueno = p or negocio = p::text) and estado <> 'baja' loop
    begin
      update public.cfx_dominios set estado = 'baja', actualizado = now() where id = d.id;
      perform public.cfx_al_cm('🌐 Dominio por quitar', left(d.nombre, 60) || ' eliminó su cuenta: ' || d.host || ' · CM → Control → 🌐 Dominio → 🗑️ Quitar');
    exception when others then null; end;
  end loop;
end $$;
create or replace function public.cfx_cuenta_borrada_t() returns trigger
language plpgsql security definer set search_path = '' as $$ begin perform public.cfx_cuenta_borrar(old.id); return null; end $$;
revoke all on function public.cfx_cuenta_borrar(uuid), public.cfx_cuenta_borrada_t() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['profiles', 'perfiles', 'barberias', 'talleres', 'negocios'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists cfx_cuenta_borrada on public.%I', t);
      execute format('create trigger cfx_cuenta_borrada after delete on public.%I for each row execute function public.cfx_cuenta_borrada_t()', t);
    end if;
  end loop;
end $$;
