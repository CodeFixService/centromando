// G210 parte 5 · 📊 Métricas por lanzamiento (núcleo lanzamientos.sql: cfx_lanzamientos_metricas / cfx_lanzamiento_revisado) y aviso al CM a los 7 días.
// 3 verificaciones, todas FALLAN con el código viejo (no existían las métricas, el aviso ni la columna revisado):
//   1) Estaciona: por lanzamiento cuenta quiénes vieron el pop-up, vistas, "Ver módulo", "No mostrar más", pruebas y compras a 7 y 30 días
//      (y compras desde el pop-up); lo de antes del lanzamiento no cuenta; solo el admin las ve.
//   2) Aviso a los 7 días: antes no hay; a los 8 días sale con el siguiente de la lista (por orden); viene en cfx_modulos_cm(); ✓ Visto lo saca
//      (las métricas quedan).
//   3) CM (admin/modulos.js) muestra el aviso "¿lanzas el siguiente?" con 🚀 Lanzar + ✓ Visto y las métricas en 🚀 Lanzados · las 6 bases traen las
//      funciones · LANZAMIENTO.md tiene la guía "G210 🚀".
// Uso: node g210p5.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g210p5_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return null; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const AD = 'a2100000-0000-4000-8000-0000000005ad', A = 'a2100000-0000-4000-8000-00000000050a', B = 'a2100000-0000-4000-8000-00000000050b';

const q = Q(base('Estacionamiento'));
q(`set session_replication_role = replica;
   insert into auth.users (id) values ('${A}'), ('${B}'), ('${AD}') on conflict do nothing;
   insert into public.perfiles (id, email, nombre) values ('${A}', 'a5@x.cl', 'A'), ('${B}', 'b5@x.cl', 'B'), ('${AD}', 'ad5@x.cl', 'Admin') on conflict (id) do nothing;
   update public.perfiles set es_admin = true where id = '${AD}';
   set session_replication_role = origin;`);
q(como(AD) + `select public.cfx_modulos_plan_aplicar('{}')`);
q(como(AD) + `select public.cfx_modulo_lanzar('acceso')`);  // 1.º de la lista de Estaciona
const met = () => J(q(como(AD) + `select public.cfx_lanzamientos_metricas()`)) || {};

// 1) Métricas
{
  q(como(A) + `select public.cfx_lanzamiento_marcar('acceso', 'vista'); select public.cfx_lanzamiento_marcar('acceso', 'clic');`);
  q(como(B) + `select public.cfx_lanzamiento_marcar('acceso', 'vista'); select public.cfx_lanzamiento_marcar('acceso', 'no_mas');`);
  q(`insert into public.cfx_modulos_historial (negocio, modulo, accion, origen, creado)
     select x.n::uuid, 'acceso', 'alta', x.o, g.lanzado_at + x.d from public.cfx_modulos_registro g,
       (values ('${A}', 'prueba', interval '1 day'), ('${A}', 'pago', interval '10 days'), ('${B}', 'pago', interval '-2 days'), ('${B}', 'prueba', interval '40 days')) x(n, o, d)
     where g.clave = 'acceso'`);
  const l = (met().lista || [])[0] || {};
  const r = ['vieron', 'vistas', 'clics', 'no_mas', 'pruebas_7', 'pruebas_30', 'compras_7', 'compras_30', 'compras_popup'].map((k) => k + '=' + l[k]).join(' ');
  const noAdmin = q(como(A) + `select public.cfx_lanzamientos_metricas()`);
  ok(l.modulo === 'acceso' && r === 'vieron=2 vistas=2 clics=1 no_mas=1 pruebas_7=1 pruebas_30=1 compras_7=0 compras_30=1 compras_popup=1' && /ERR/.test(noAdmin),
    '1) Métricas de acceso: ' + r + ' · no admin: ' + (/ERR/.test(noAdmin) ? 'bloqueado' : noAdmin.slice(0, 60)));
}

// 2) Aviso a los 7 días
{
  const r = [(met().avisos || []).length];
  q(`update public.cfx_modulos_registro set lanzado_at = lanzado_at - interval '8 days' where clave = 'acceso';
     update public.cfx_lanzamientos set lanzado_at = lanzado_at - interval '8 days' where modulo = 'acceso';
     update public.cfx_lanzamiento_vistos set lanzado_at = lanzado_at - interval '8 days' where modulo = 'acceso';`);
  const m = met(), cm = J(q(como(AD) + `select public.cfx_modulos_cm()`)) || {};
  const pri = q(`select clave from public.cfx_modulos_registro where estado = 'espera' order by orden_lanzamiento nulls last, clave limit 1`);
  r.push((m.avisos || []).length, (m.siguiente || {}).clave === pri && pri === 'destacar', ((((cm.lanzamientos || {}).metricas || {}).avisos) || []).length);
  const id = ((m.avisos || [])[0] || {}).id;
  const tras = J(q(como(AD) + `select public.cfx_lanzamiento_revisado(${Number(id) || 0})`)) || {};
  r.push(((((tras.lanzamientos || {}).metricas || {}).avisos) || []).length, ((((tras.lanzamientos || {}).metricas || {}).lista) || []).length);
  ok(r.join() === '0,1,true,1,0,1', '2) Aviso 7 días: antes 0 · a los 8 días 1 con el siguiente (destacar) · en cfx_modulos_cm · ✓ Visto lo saca y la métrica queda · ' + r.join());
}

// 3) CM + 6 bases + guía
{
  const malos = [];
  const cm = fs.readFileSync('/home/user/centromando/admin/modulos.js', 'utf8');
  for (const t of ['cfx_lanzamiento_revisado', '¿lanzas el siguiente?', '✓ Visto', 'metricas', 'compras_30', 'pruebas_7']) if (!cm.includes(t)) malos.push('CM sin ' + t);
  const bases = { centromando: 'supabase/instalar.sql', despegapyme: 'supabase/instalar.sql', reservaki: 'supabase/instalar.sql', bicitaller: 'supabase/schema.sql', billetera: 'supabase/instalar.sql', Estacionamiento: 'supabase/instalar.sql' };
  for (const [r, f] of Object.entries(bases)) {
    let s = ''; try { s = fs.readFileSync('/home/user/' + r + '/' + f, 'utf8'); } catch (x) { try { s = execSync('grep -rl "cfx_lanzamientos_metricas" /home/user/' + r + ' --include=*.sql').toString(); } catch (y) { s = ''; } }
    if (!/cfx_lanzamientos_metricas/.test(s) || !/cfx_lanzamiento_revisado/.test(s)) malos.push(r + ' sin métricas en ' + f);
  }
  const g = fs.readFileSync('/home/user/centromando/LANZAMIENTO.md', 'utf8');
  if (!/G210 🚀/.test(g) || !/Dejar solo free y premios/.test(g)) malos.push('LANZAMIENTO.md sin "G210 🚀"');
  ok(!malos.length, '3) CM muestra aviso + métricas · 6 bases · guía LANZAMIENTO.md' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g210p5 OK');
process.exit(fallas ? 1 : 0);
