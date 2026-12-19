-- G206 punto 2 · registro central: un dominio en UNA sola app (base del CM). 3 pruebas.
\set ON_ERROR_STOP 1
delete from public.cfx_dominios_registro where clave = 'prueba-g206.cl';
select (public.cfx_registro_reclamar('www.prueba-g206.cl', 'aplicaciones', 'Tienda A', 'activando')->>'ok') as a1 \gset
select (public.cfx_registro_reclamar('prueba-g206.cl', 'barberia', 'Barbería B', 'activo')) as b1 \gset
select case when :'a1' = 'true' and (:'b1')::jsonb->>'ok' = 'false' and (:'b1')::jsonb->'ocupado'->>'app' = 'aplicaciones'
  then '1 ✓ otra app no puede tomar el dominio (con o sin www)' else '1 ✗ ' || :'b1' end;
select public.cfx_registro_soltar('www.prueba-g206.cl', 'barberia') \gset x_
select case when public.cfx_registro_ver('prueba-g206.cl')->>'app' = 'aplicaciones' then '2 ✓ otra app no puede soltarlo' else '2 ✗' end;
select public.cfx_registro_soltar('www.prueba-g206.cl', 'aplicaciones') \gset x_
select (public.cfx_registro_reclamar('www.prueba-g206.cl', 'barberia', 'Barbería B', 'activo')->>'ok') as b2 \gset
select case when :'b2' = 'true' and public.cfx_registro_ver('prueba-g206.cl')->>'app' = 'barberia' then '3 ✓ al quitarlo de una app, otra lo puede activar' else '3 ✗' end;
delete from public.cfx_dominios_registro where clave = 'prueba-g206.cl';
