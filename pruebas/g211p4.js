// G211 parte 4 · 🧭 Recomendación de módulos por rubro: gancho cfx_negocio_rubro_app(uuid) en las 5 + rubros de fábrica (cfx_modulo_rubros_fabrica)
// + la tienda ya no recomienda (ni con ⭐ recomendado) lo que no calza con el rubro. 3 verificaciones, todas FALLAN con lo viejo:
//   1) el gancho existe y da el rubro en las 5 (Despega "Servicios y oficios" → oficios · Reservaki spa · BiciTaller taller · Billetera feria · Estaciona);
//   2) rubros de fábrica en el registro (Billetera: ficha/tallas/arriendos/ofertas/garantías no calzan con ningún rubro suyo) y lo que puso Josué se respeta;
//   3) tienda de Estaciona con la venta prendida: 📋 ficha (calza) sale recomendada; 📅 arriendos con ⭐ recomendado NO (no calza).
// Uso: node g211p4.js
const { execSync } = require('child_process');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g211p4_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const U = 'a2110000-0000-4000-8000-00000000000a', N = 'a2110000-0000-4000-8000-0000000000b1';
const qs = {};
for (const app of ['Aplicaciones', 'Barberia', 'Taller', 'Emprendedor', 'Estacionamiento']) qs[app] = Q(base(app));

// 1) Gancho en las 5
{
  const R = (q) => q(`select coalesce(public.cfx_negocio_rubro_app('${U}'), '-')`);
  const r = [
    R((qs.Aplicaciones(`set session_replication_role = replica; insert into auth.users (id, email) values ('${U}', 'a-g211p4@x.cl') on conflict do nothing; set session_replication_role = origin;
      insert into public.profiles (id, email, empresa, role, rubro) values ('${U}', 'a@x.cl', 'A', 'user', 'Servicios y oficios') on conflict (id) do update set rubro = excluded.rubro`), qs.Aplicaciones)),
    R((qs.Barberia(`set session_replication_role = replica; insert into auth.users (id, email) values ('${U}', 'a-g211p4@x.cl') on conflict do nothing;
      insert into public.barberias (id, owner_id, codigo, nombre, rubro) values ('${N}', '${U}', 'g211p4', 'Spa A', 'spa') on conflict (id) do nothing; set session_replication_role = origin`), qs.Barberia)),
    R(qs.Taller),
    R((qs.Emprendedor(`insert into auth.users (id) values ('${U}') on conflict do nothing;
      insert into public.negocios (id, dueno, nombre, rubro) values ('${U}', '${U}', 'Feria A', 'feria') on conflict (id) do nothing`), qs.Emprendedor)),
    R(qs.Estacionamiento)
  ];
  ok(r.join() === 'oficios,spa,taller,feria,estacionamiento', '1) 🧭 gancho cfx_negocio_rubro_app en las 5 · ' + r.join());
}

// 2) Rubros de fábrica + respeta lo de Josué al re-ejecutar
{
  const q = qs.Emprendedor;
  const rub = q(`select string_agg(clave || '=' || coalesce(array_to_string(rubros, '/'), '·'), ' ' order by clave) from public.cfx_modulos_registro where clave in ('ficha', 'tallas', 'arriendos', 'ofertas', 'garantias', 'encargos')`);
  const calza = q(`select count(*) from public.cfx_modulos_registro r, unnest(array['almacen','feria','catalogo','emprendimiento','servicios','educacion','club','personal','otro']) x
                   where r.clave in ('ficha', 'tallas', 'arriendos', 'ofertas', 'garantias') and x = any(coalesce(r.rubros, array[x]))`);
  const josue = q(`update public.cfx_modulos_registro set rubros = '{feria}' where clave = 'tallas'; update public.cfx_modulos_registro set rubros = '{}' where clave = 'ficha';
                   select public.cfx_modulos_fichas(array['ficha', 'tallas']); select string_agg(clave || '=' || array_to_string(rubros, '/'), ' ' order by clave) from public.cfx_modulos_registro where clave in ('ficha', 'tallas')`);
  ok(/arriendos=taller /.test(rub) && /encargos=·/.test(rub) && /ficha=taller\/estacionamiento/.test(rub) && calza === '0' && josue === 'ficha= tallas=feria',
    '2) 🏭 rubros de fábrica (Billetera: nada calza) y lo de Josué se respeta · ' + rub + ' · calzan ' + calza + ' · ' + josue);
}

// 3) Tienda de Estaciona: ficha recomendada (calza), arriendos con ⭐ no (no calza)
{
  const q = qs.Estacionamiento;
  q(`insert into auth.users (id) values ('${U}') on conflict do nothing;
     insert into public.perfiles (id, email, nombre) values ('${U}', 'a@x.cl', 'A') on conflict (id) do nothing;
     insert into public.cfx_config (clave, valor) values ('modulos_venta', '{"activo": true}') on conflict (clave) do update set valor = excluded.valor;
     update public.cfx_modulos_registro set prendido = true, estado = 'activo', oculto = false where clave in ('ficha', 'arriendos');  -- G216: Estaciona trae arriendos oculto; aquí Josué lo mostró
     update public.cfx_modulos_registro set recomendado = true where clave = 'arriendos';
     insert into public.cfx_config (clave, valor) values ('modulos', '{"ficha": true, "arriendos": true}') on conflict (clave) do update set valor = public.cfx_config.valor || excluded.valor`);
  const t = J(q(como(U) + `select public.cfx_modulos_tienda()`));
  const m = (k) => ((t.modulos || []).find((x) => x.clave === k) || {}).recomendado;
  const r = [m('ficha'), m('arriendos')];
  ok(r.join() === 'true,false', '3) 🛒 tienda Estaciona: ficha recomendada, arriendos (⭐ pero no calza) no · ' + r.join() + (t.modulos ? '' : ' · ' + JSON.stringify(t).slice(0, 160)));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g211p4 OK');
process.exit(fallas ? 1 : 0);
