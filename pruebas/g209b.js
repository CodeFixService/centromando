// G209 b · ❓ CFX_IA.responder + cfx_ia_resumen(): el asistente contesta preguntas con números del Análisis nocturno (núcleo ia.js + sql/ia.sql).
// 3 verificaciones, todas FALLAN con el código viejo (no existen cfx_ia_resumen ni CFX_IA.responder):
//   1) SQL: módulo 'ia' apagado → null; prendido + fila en cfx_analisis → resumen (sin 'mov', con 'calculado'). Base local g209b (CM).
//   2) responder("¿cuánto vendí?") con rpc falso → texto con $50.000; sin datos → "se calculan cada noche".
//   3) responder("¿cuánto me debe Juan?") → fila de Juan con "Debe $5.000" (vía buscar).
// Uso: node g209b.js (sin navegador; necesita el Postgres local de INDUCCION §2)
const fs = require('fs'), vm = require('vm'), { execSync } = require('child_process');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };

(async () => {
  // 1) SQL
  try {
    const PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -v ON_ERROR_STOP=1 -qAt';
    execSync(__dirname + '/base.sh ' + __dirname + '/.. g209b', { stdio: 'ignore' });
    execSync(PSQL + ' -d g209b -f ' + __dirname + '/../nucleo/sql/ia.sql');
    const out = execSync(PSQL + ' -d g209b', { input: `begin;
create or replace function public.cfx_analisis_negocio(u uuid) returns uuid language sql as $$ select '00000000-0000-0000-0000-0000000000aa'::uuid $$;
create or replace function public.cfx_modulo_de(p_modulo text, p_negocio uuid) returns boolean language sql as $$ select p_modulo = 'ia' and current_setting('t.x', true) = '1' $$;
insert into public.cfx_analisis (clave, datos) values ('00000000-0000-0000-0000-0000000000aa', '{"resumen":{"ventas30":50000},"mov":{"x":1}}');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select 'A:' || (public.cfx_ia_resumen() is null);
set local t.x = '1';
select 'B:' || (public.cfx_ia_resumen() -> 'resumen' ->> 'ventas30') || ':' || (public.cfx_ia_resumen() ? 'mov') || ':' || (public.cfx_ia_resumen() ? 'calculado');
rollback;` }).toString();
    ok(/A:true/.test(out) && /B:50000:false:true/.test(out), 'SQL: apagado → null; prendido → resumen sin mov y con calculado');
  } catch (e) { ok(false, 'SQL: ' + String(e.message || e).split('\n')[0]); }

  // 2) y 3) responder en vm
  const doc = { createElement: () => ({ style: {} }), head: { appendChild() {} }, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: {}, document: doc, localStorage: { getItem: () => null }, console, setTimeout: () => 0, URL, Image: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), ctx);
  const I = ctx.window.CFX_IA;
  const R = { resumen: { ventas30: 50000, ventas_prev: 40000, pedidos30: 12, clientes: 8, recurrentes: 3 }, calculado: '2026-12-18T03:00:00Z' };
  try {
    const a = await I.responder('¿cuánto vendí?', { rpc: async (f) => (f === 'cfx_ia_resumen' ? R : null) });
    const b = await I.responder('¿cuánto vendí este mes?', { rpc: async () => null });
    ok(a && /50\.000/.test(a.texto) && b && /cada noche/.test(b.texto), 'responder: ventas con números; sin datos → "se calculan cada noche"');
  } catch (e) { ok(false, 'responder ventas: ' + (e.message || e)); }
  try {
    const CLI = [{ t: 'Juan Pérez', d: 'Debe $5.000' }, { t: 'Ana Soto', d: 'Al día' }];
    const f = { k: 'clientes', t: 'Clientes', buscar: async (q, norm) => CLI.filter((x) => norm(x.t).includes(norm(q))) };
    const r = await I.responder('¿Cuánto me debe Juan?', { fuentes: [f], resumen: null });
    ok(r && r.filas.some((x) => x.t === 'Juan Pérez' && /5\.000/.test(x.d)) && !r.filas.some((x) => x.t === 'Ana Soto'), 'responder: "¿cuánto me debe Juan?" → fila de Juan con su deuda');
  } catch (e) { ok(false, 'responder deuda: ' + (e.message || e)); }
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ G209 b OK');
  process.exit(fallas ? 1 : 0);
})();
