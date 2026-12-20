// G210 parte 2 · 🚀 CM → Control → 🧩 Módulos → pestaña 🚀 Lanzamientos (admin/modulos.js + núcleo modulos_extras.sql).
// 3 verificaciones, todas FALLAN con el código viejo (no existían cfx_modulos_plan_aplicar/_deshacer, cfx_modulo_lanzar/_programar/_a_espera, cfx_modulos_orden ni la pestaña):
//   1) 🧹 Estaciona: aplicar la propuesta (una ficha editada se deja "igual") → free/premio prendidos y activos, lo demás en espera con su orden;
//      🛡️ quien tenía derecho lo sigue viendo; el no admin no puede; ↩️ deshacer deja TODAS las fichas como estaban;
//   2) ↑↓ orden · 📅 programar (pasado = error; ✕ cancelar) · cron lanza lo programado · 🚀 lanzar (prendido + activo + lanzado_at + gancho del aviso) · ↩️ a espera;
//   3) las 6 bases tienen las funciones (corre 2 veces sin error) y la pestaña llama a todas, solo admin (socio mira), sin confirm/alert de Chrome.
// Uso: node g210p2.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g210p2_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const AD = 'a2100000-0000-4000-8000-0000000000ad', A = 'a2100000-0000-4000-8000-00000000000a', C = 'a2100000-0000-4000-8000-00000000000c';
const FOTO = `select string_agg(clave || ':' || estado || prendido::text || gratis_todos::text || premium::text || coalesce(orden_lanzamiento::text, '-') || coalesce(clasificacion, '-'), ',' order by clave) from public.cfx_modulos_registro`;

const q = Q(base('Estacionamiento'));
q(`set session_replication_role = replica;
   insert into auth.users (id) values ('${A}'), ('${C}'), ('${AD}') on conflict do nothing;
   insert into public.perfiles (id, email, nombre) values ('${A}', 'a@x.cl', 'A'), ('${C}', 'c@x.cl', 'C'), ('${AD}', 'ad@x.cl', 'Admin') on conflict (id) do nothing;
   update public.perfiles set es_admin = true where id = '${AD}';
   insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${A}', 'acceso', now() + interval '30 days', 'regalo');
   set session_replication_role = origin;
   update public.cfx_modulos_registro set prendido = true where clave in ('acceso', 'destacar', 'tarifas');
   update public.cfx_modulos_registro set editado = now(), premium = true where clave = 'tarifas';`);

// 1) 🧹 aplicar + regla de oro + solo admin + ↩️ deshacer
{
  const antes = q(FOTO);
  const noAdm = q(como(A) + `select public.cfx_modulos_plan_aplicar('{}')`);
  const R = J(q(como(AD) + `select public.cfx_modulos_plan_aplicar('{"tarifas": "igual"}')`));
  const st = (k) => q(`select estado || ':' || prendido || gratis_todos || premium || ':' || coalesce(orden_lanzamiento::text, '-') from public.cfx_modulos_registro where clave = '${k}'`);
  const r = [/ERR/.test(noAdm), R.aplicados > 10, st('avisame'), st('ganancias'), st('acceso'), st('destacar'), st('tarifas'),
    q(`select public.cfx_modulo_de('acceso', '${A}')::text || public.cfx_modulo_de('acceso', '${C}')::text`), !!(R.lanzamientos || {}).respaldo];
  const esperado = 'true,true,activo:truetruefalse:-,activo:truefalsetrue:-,espera:truefalsefalse:1,espera:truefalsefalse:2,activo:truefalsetrue:-,truefalse,true';
  const U = J(q(como(AD) + `select public.cfx_modulos_plan_deshacer()`)), despues = q(FOTO);
  const r2 = [despues === antes, !(U.lanzamientos || {}).respaldo, /ERR/.test(q(como(AD) + `select public.cfx_modulos_plan_deshacer()`))];
  ok(r.join() === esperado && r2.join() === 'true,true,true', '1) 🧹 aplicar: free/premio activos, resto en espera con orden, editada "igual" intacta, 🛡️ A lo sigue viendo, no admin no puede · ↩️ deshacer deja todo igual · ' + r.join() + ' | ' + r2.join());
}

// 2) ↑↓ 📅 🚀 ↩️
{
  q(como(AD) + `select public.cfx_modulos_plan_aplicar('{}')`);
  q(`create table if not exists public.g210p2_avisos (k text); drop function if exists public.cfx_lanzamiento_aviso(text); create or replace function public.cfx_lanzamiento_aviso(p text) returns void language sql as $$ insert into public.g210p2_avisos values (p) $$;`);
  const o0 = q(`select string_agg(clave, ' ' order by orden_lanzamiento) from public.cfx_modulos_registro where estado = 'espera'`).split(' ');
  q(como(AD) + `select public.cfx_modulos_orden(array['${o0[1]}', '${o0[0]}'])`);
  const o1 = q(`select string_agg(clave, ' ' order by orden_lanzamiento) from public.cfx_modulos_registro where estado = 'espera'`).split(' ');
  const pasado = q(como(AD) + `select public.cfx_modulo_programar('destacar', now() - interval '1 day')`);
  q(como(AD) + `select public.cfx_modulo_programar('tarifas', now() + interval '2 days'); select public.cfx_modulo_programar('tarifas', null);`);
  const cancel = q(`select lanzar_el is null from public.cfx_modulos_registro where clave = 'tarifas'`);
  q(como(AD) + `select public.cfx_modulo_programar('destacar', now() + interval '1 hour')`);
  const antesHora = q(`select public.cfx_modulos_lanzar_programados()`);
  q(`update public.cfx_modulos_registro set lanzar_el = now() - interval '1 minute' where clave = 'destacar'`);
  const cron = q(`select public.cfx_modulos_lanzar_programados()`);
  const L = J(q(como(AD) + `select public.cfx_modulo_lanzar('acceso')`));
  const fa = (k) => q(`select estado || prendido::text || (lanzado_at is not null)::text || (lanzar_el is null)::text from public.cfx_modulos_registro where clave = '${k}'`);
  const avisos = q(`select string_agg(k, ',' order by k) from public.g210p2_avisos`);
  const fD = fa('destacar'), fA = fa('acceso');
  const dos = /ERR/.test(q(como(AD) + `select public.cfx_modulo_lanzar('acceso')`));
  q(como(AD) + `select public.cfx_modulo_a_espera('destacar')`);
  const ve = q(`select estado || (lanzado_at is null)::text || (orden_lanzamiento is not null)::text from public.cfx_modulos_registro where clave = 'destacar'`);
  const r = [o1[0] === o0[1] && o1[1] === o0[0], /ERR/.test(pasado), cancel, antesHora, cron, fD, fA, avisos, dos, (L.lanzamientos || {}).lanzados, ve, q(`select public.cfx_modulo_de('acceso', '${C}')`)];
  ok(r.join() === 'true,true,t,0,1,activotruetruetrue,activotruetruetrue,acceso,destacar,true,2,esperatruetrue,t', '2) ↑↓ orden · 📅 programar/cancelar · cron lanza lo programado · 🚀 lanzar + aviso · ↩️ a espera · ' + r.join());
}

// 3) Las 6 bases + la pestaña
{
  const malos = [];
  for (const app of ['SaaS', 'Aplicaciones', 'Barberia', 'Taller', 'Emprendedor']) {
    const db = base(app), qq = Q(db);
    const r = qq(`select count(*) from pg_proc where proname in ('cfx_modulos_plan_aplicar', 'cfx_modulos_plan_deshacer', 'cfx_modulo_lanzar', 'cfx_modulo_programar', 'cfx_modulo_a_espera', 'cfx_modulos_orden', 'cfx_modulos_lanzar_programados')`);
    if (r !== '7') malos.push(app + ' ' + r);
    const again = execSync('sed -E "s/create extension if not exists (http|pg_cron|pg_net)[^;]*;/select 1;/I" /home/user/' + app + '/supabase/instalar.sql | ' + PSQL + db + ' 2>&1 || true').toString();
    if (/ERROR/.test(again)) malos.push(app + ' 2.ª vez: ' + again.split('\n').find((l) => /ERROR/.test(l)));
  }
  const js = fs.readFileSync(__dirname + '/../admin/modulos.js', 'utf8');
  const rpcs = ['cfx_modulos_plan_propuesta', 'cfx_modulos_plan_aplicar', 'cfx_modulos_plan_deshacer', 'cfx_modulo_lanzar', 'cfx_modulo_programar', 'cfx_modulo_a_espera', 'cfx_modulos_orden'];
  rpcs.forEach((f) => { if (!js.includes("'" + f + "'")) malos.push('pestaña sin ' + f); });
  if (!/\['lanzar', '🚀 Lanzamientos'\]/.test(js)) malos.push('sin pestaña');
  if (!/CM_SOCIO/.test(js)) malos.push('socio');
  if (/[^.\w](confirm|alert|prompt)\(/.test(js)) malos.push('confirm/alert de Chrome');
  ok(!malos.length, '3) funciones en las 6 bases (2 veces sin error) · pestaña 🚀 con todas las acciones, socio solo mira, sin diálogos de Chrome' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g210p2 OK');
process.exit(fallas ? 1 : 0);
