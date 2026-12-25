// G210 parte 1 · 🚀 Lanzamientos uno a uno: base en el núcleo (modulos.sql / modulos_venta.sql / modulos_extras.sql) + gancho cfx_modulos_plan_app() en las 5.
// 3 verificaciones, todas FALLAN con el código viejo (no existían estado/orden_lanzamiento/lanzar_el/lanzado_at/clasificacion, ni cfx_modulo_ve, ni el gancho):
//   1) las 6 bases tienen las columnas (todo queda 'activo': nada cambia hoy) · en las 5 apps la propuesta de fábrica cubre TODAS las fichas
//      (free/premio/espera como el pedido) sin aplicar nada · categorías contador → analisis, carrito → clientes, webhooks → negocio (SQL = CAT_DE);
//   2) 🛡️ regla de oro (Estaciona, 'acceso' en espera): quien tiene derecho o ya lo usó lo sigue viendo; quien nunca lo tuvo no (venta apagada y prendida);
//      lo activo no cambia; la propuesta (admin) cuenta cuántos lo conservan;
//   3) con la venta prendida: la tienda no muestra lo en espera a quien no lo tiene, no se prueba, y un pack '*' no lo regala (sí a quien lo tiene).
//      (G216 escondió arriendos y suscripciones en Estaciona: la propuesta cuenta 10 en espera, las 12 del gancho menos esas 2)
// Uso: node g210p1.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g210p1_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const PLAN = {
  Aplicaciones: ['chat calificaciones contador', 'estadisticas cupones equipo', 'carrito'],
  Barberia: ['portafolio resenas contador', 'recordatorios sellos campanas', 'antifalta'],
  Taller: ['pasaporte resenas contador', 'presupuesto aviso_lista garantias', 'mantencion'],
  Emprendedor: ['acuerdo contador', 'aviso_vence cierre_caja', 'escalonado'],
  Estacionamiento: ['avisame contador', 'ganancias calendario', 'acceso']
};
const AD = 'a2100000-0000-4000-8000-0000000000ad', A = 'a2100000-0000-4000-8000-00000000000a', B = 'a2100000-0000-4000-8000-00000000000b', C = 'a2100000-0000-4000-8000-00000000000c';

// 1) Columnas en las 6 · propuesta completa en las 5 sin aplicar nada · categorías
{
  const malos = [];
  for (const app of ['SaaS', ...Object.keys(PLAN)]) {
    const q = Q(base(app));
    const r = q(`select count(*) filter (where column_name in ('estado', 'orden_lanzamiento', 'lanzar_el', 'lanzado_at', 'clasificacion')) = 5 from information_schema.columns where table_name = 'cfx_modulos_registro'`);
    if (r !== 't') { malos.push(app + ' sin columnas (' + r + ')'); continue; }
    if (app === 'SaaS') continue;
    // el gancho de la app (la propuesta completa con el chequeo de admin de cada app se prueba en Estaciona, abajo)
    const H = J(q(`select public.cfx_modulos_plan_app()`)), fichas = q(`select string_agg(clave, ' ' order by clave) from public.cfx_modulos_registro`);
    const [fr, pr, es1] = PLAN[app], so = (a) => (a || []).slice().sort().join(' ');
    const todas = [...(H.free || []), ...(H.premio || []), ...(H.espera || [])];
    const bien = so(H.free) === so(fr.split(' ')) && so(H.premio) === so(pr.split(' ')) && (H.espera || [])[0] === es1 && so(todas) === fichas && new Set(todas).size === todas.length
      && q(`select count(*) = 0 from public.cfx_modulos_registro where estado <> 'activo' or clasificacion is not null`) === 't';
    if (!bien) malos.push(app + ' gancho (' + JSON.stringify(H).slice(0, 120) + ')');
    if (app === 'Emprendedor' && !(H.notas || {}).tallas) malos.push('Billetera sin nota en tallas');
  }
  const q = Q('g210p1_saas');
  if (q(`select public.cfx_modulo_categoria('contador') || public.cfx_modulo_categoria('carrito') || public.cfx_modulo_categoria('webhooks')`) !== 'negocioclientesnegocio') malos.push('categorías SQL');
  const ay = fs.readFileSync(__dirname + '/../nucleo/ayuda.js', 'utf8'), cat = (k) => { const m = ay.match(new RegExp("(\\w+): (?:'[^']*' \\+\\s*)?'[^']*\\b" + k + "\\b")); return m && m[1]; };
  if (cat('contador') !== 'negocio' || cat('carrito') !== 'clientes' || cat('webhooks') !== 'negocio') malos.push('CAT_DE de ayuda.js');
  ok(!malos.length, '1) 🚀 columnas en las 6 (todo activo) · propuesta free/premio/espera completa en las 5 sin aplicar · categorías corregidas' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// Estaciona: A con derecho (regalo), B ya lo usó (derecho vencido), C nunca · 'acceso' pasa a espera
const q = Q('g210p1_estacionamiento');
q(`set session_replication_role = replica;
   insert into auth.users (id) values ('${A}'), ('${B}'), ('${C}'), ('${AD}') on conflict do nothing;
   insert into public.perfiles (id, email, nombre) values ('${A}', 'a@x.cl', 'A'), ('${B}', 'b@x.cl', 'B'), ('${C}', 'c@x.cl', 'C'), ('${AD}', 'ad@x.cl', 'Admin') on conflict (id) do nothing;
   update public.perfiles set es_admin = true where id = '${AD}';
   insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${A}', 'acceso', now() + interval '30 days', 'regalo'), ('${B}', 'acceso', now() - interval '40 days', 'prueba');
   set session_replication_role = origin;
   update public.cfx_modulos_registro set prendido = true where clave in ('acceso', 'destacar');
   update public.cfx_modulos_registro set estado = 'espera' where clave = 'acceso';`);

// 2) Regla de oro con la venta apagada (como hoy) y la propuesta cuenta los que lo conservan
{
  const ve = (u) => q(`select public.cfx_modulo_de('acceso', '${u}')::text || public.cfx_modulo_de('destacar', '${u}')::text`);
  const mC = J(q(como(C) + `select public.cfx_modulos()`)), mB = J(q(como(B) + `select public.cfx_modulos()`));
  const P = J(q(como(AD) + `select public.cfx_modulos_plan_propuesta()`)), ac = (P.modulos || []).find((m) => m.clave === 'acceso') || {};
  const r = [ve(A), ve(B), ve(C), mC.acceso, mC.destacar, mB.acceso, ac.conservan, ac.orden_lanzamiento, P.resumen && P.resumen.free + '/' + P.resumen.premio + '/' + P.resumen.espera];
  ok(r.join() === 'truetrue,truetrue,falsetrue,false,true,true,2,1,2/2/10', '2) 🛡️ regla de oro: con derecho y quien ya lo usó lo siguen viendo, quien nunca lo tuvo no · lo activo igual · conservan 2 · ' + r.join());
}

// 3) Venta prendida: tienda, prueba y pack '*'
{
  q(`insert into public.cfx_config (clave, valor) values ('modulos_venta', '{"activo": true, "packs": {"*": {"nombre": "Todo", "precio": 5000, "modulos": "*"}}}')
     on conflict (clave) do update set valor = public.cfx_config.valor || excluded.valor;`);
  const tC = J(q(como(C) + `select public.cfx_modulos_tienda()`)), tB = J(q(como(B) + `select public.cfx_modulos_tienda()`));
  const en = (t, k) => (t.modulos || []).some((m) => m.clave === k);
  const pr = q(como(C) + `select public.cfx_modulo_probar('acceso')`);
  q(`select public.cfx_modulos_dar('${C}', '*', 30, 'pago'); select public.cfx_modulos_dar('${B}', '*', 30, 'pago');`);
  const da = q(`select string_agg(negocio::text || ':' || modulo, ',' order by negocio) from public.cfx_modulos_negocio where modulo = 'acceso' and hasta > now()`);
  const dC = q(`select count(*) from public.cfx_modulos_negocio where negocio = '${C}' and modulo = 'destacar' and hasta > now()`);
  const r = [en(tC, 'acceso'), en(tC, 'destacar'), en(tB, 'acceso'), /se lanza pronto/.test(pr), da === `${A}:acceso,${B}:acceso`, dC === '1'];
  ok(r.join() === 'false,true,true,true,true,true', '3) 🛒 venta prendida: la tienda oculta lo en espera a quien no lo tiene, no se prueba, el pack * no lo regala (sí renueva a quien lo usó) · ' + r.join() + (/se lanza/.test(pr) ? '' : ' · ' + pr));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g210p1 OK');
process.exit(fallas ? 1 : 0);
