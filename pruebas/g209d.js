// G209 d · ☀️ Coach en la app: cfx_ia_coach() (sql/ia.sql) + CFX_IA.coach() y la tarjeta "☀️ Tu día" (ia.js).
// 3 verificaciones, todas FALLAN con el código viejo (no existen cfx_ia_coach ni CFX_IA.coach):
//   1) SQL: módulo 'ia' apagado → null; prendido + fila con datos.coach → { coach, calculado }. Base local g209d (CM).
//   2) coach() con rpc falso → consejos; sin datos → null.
//   3) coach.listo('acaba') lo oculta hoy (localStorage por fecha); { todos: true } lo vuelve a traer. (La tarjeta en DOM real: U5 del paso 6.)
// Uso: node g209d.js (sin navegador; necesita el Postgres local de INDUCCION §2)
const fs = require('fs'), vm = require('vm'), { execSync } = require('child_process');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };

(async () => {
  try {
    const PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -v ON_ERROR_STOP=1 -qAt';
    execSync(__dirname + '/base.sh ' + __dirname + '/.. g209d', { stdio: 'ignore' });
    execSync(PSQL + ' -d g209d -f ' + __dirname + '/../nucleo/sql/ia.sql');
    const out = execSync(PSQL + ' -d g209d', { input: `begin;
create or replace function public.cfx_analisis_negocio(u uuid) returns uuid language sql as $$ select '00000000-0000-0000-0000-0000000000aa'::uuid $$;
create or replace function public.cfx_modulo_de(p_modulo text, p_negocio uuid) returns boolean language sql as $$ select p_modulo = 'ia' and current_setting('t.x', true) = '1' $$;
insert into public.cfx_analisis (clave, datos) values ('00000000-0000-0000-0000-0000000000aa', '{"coach":[{"k":"acaba","t":"Repón pan"}],"mov":{"x":1}}');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select 'A:' || (public.cfx_ia_coach() is null);
set local t.x = '1';
select 'B:' || (public.cfx_ia_coach() -> 'coach' -> 0 ->> 't') || ':' || (public.cfx_ia_coach() ? 'mov') || ':' || (public.cfx_ia_coach() ? 'calculado');
rollback;` }).toString();
    ok(/A:true/.test(out) && /B:Repón pan:false:true/.test(out), 'SQL: apagado → null; prendido → coach con calculado');
  } catch (e) { ok(false, 'SQL: ' + String(e.message || e).split('\n')[0]); }

  const mem = {};
  const doc = { createElement: () => ({ style: {} }), head: { appendChild() {} }, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: {}, document: doc, localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, console, setTimeout: () => 0, URL, Image: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), ctx);
  const I = ctx.window.CFX_IA;
  const D = { coach: [{ k: 'acaba', ico: '📦', t: 'Repón pan', accion: 'ver productos' }, { k: 'riesgo', ico: '👋', t: 'Escríbele a Ana', tel: '56911112222', wa: '¡Hola Ana!' }], calculado: '2026-12-18T03:00:00Z' };
  try {
    const a = await I.coach({ rpc: async (f) => (f === 'cfx_ia_coach' ? D : null) });
    const b = await I.coach({ rpc: async () => null });
    ok(a && a.consejos.length === 2 && a.consejos[0].t === 'Repón pan' && b === null, 'coach(): consejos con rpc; sin datos → null');
  } catch (e) { ok(false, 'coach(): ' + (e.message || e)); }
  try {
    I.coach.listo('acaba');
    const a = await I.coach({ datos: D }), t = await I.coach({ datos: D, todos: true });
    ok(a.consejos.length === 1 && a.consejos[0].k === 'riesgo' && t.consejos.length === 2, 'coach.listo: oculta hasta mañana; { todos } lo trae');
  } catch (e) { ok(false, 'coach.listo: ' + (e.message || e)); }
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ G209 d OK');
  process.exit(fallas ? 1 : 0);
})();
