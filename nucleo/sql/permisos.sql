
-- ---------- G225 · Permisos finales: lo que solo sirve con cuenta (o por dentro) no se puede llamar sin sesión ----------
-- Ya se protegían por dentro (o no hacen nada solas); además se les quita el permiso a anon. Va al final: alcanza a todo el núcleo.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as fn from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')
      and p.proname in ('cfx_clave_lista', 'cfx_clave_reponer', 'cfx_ingresos_desde', 'cfx_boleta_dte', '_cfx_rec_hoy', '_cfx_rec_plata',
        'cfx_es_admin', 'admin_email', 'borrar_avisos', 'soporte_borrar')
  loop
    execute 'revoke execute on function ' || f.fn || ' from public, anon';
  end loop;
end $$;
