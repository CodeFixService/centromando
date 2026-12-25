// G230 parte 1 · 🚀 Lanzar en un paso y 🆕 Nuevo 7 días (base, Despega). FALLA con lo viejo (sin cfx_modulo_lanzar_con, _nuevos ni nuevo_hasta). Uso: node g230p1.js
//   1) lanzar ahora: valida (admin, precio, fecha, ya lanzado, oculto), prende, deja precio y categoría, y pasada la fecha vuelve al normal y sigue prendido;
//   2) programar: no rige antes, ✕ cancelar deja todo como estaba, el cron lo lanza con su precio y relanzar parte de cero;
//   3) 🆕 tienda = 7 días desde el lanzamiento · ☰ Más = 7 días desde que ESE negocio lo obtuvo; renovar no lo reinicia, comprar tras la prueba o volver sí.
const { execSync } = require('child_process');
const DB = 'g230p1', PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const q = (s) => { try { return execSync(PSQL + DB, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return { error: t }; } };
const A = 'a2300000-0000-4000-8000-00000000000a';
const como = `select set_config('request.jwt.claim.sub', '${A}', false); select set_config('request.jwt.claims', '{"sub":"${A}","role":"authenticated"}', false);`;
execSync(__dirname + '/base.sh /home/user/Aplicaciones ' + DB, { stdio: 'ignore' });
const dos = (() => { try { execSync(PSQL + DB + ' -f /tmp/instalar_' + DB + '.sql', { stdio: ['ignore', 'ignore', 'pipe'] }); return true; } catch (e) { return String(e.stderr).slice(-300); } })();  // re-ejecutable
const noAdm = q(como + `select public.cfx_modulo_lanzar_con('sellos', '{}')`);
q(`set session_replication_role = replica;
  insert into auth.users (id, email) values ('${A}', 'a@x.cl') on conflict do nothing;
  insert into public.profiles (id, email, role) values ('${A}', 'a@x.cl', 'negocio') on conflict (id) do nothing;`);
q(`create or replace function public.cfx_es_admin() returns void language plpgsql as $$ begin end $$`);
q(`create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql as $$ select p_cuenta $$`);
q(`update public.cfx_modulos_registro set prendido = clave not in ('sellos', 'cupones', 'chat', 'garantias'), estado = case when clave = 'cupones' then 'espera' else 'activo' end, oculto = clave = 'garantias',
  gratis_todos = false, gratis_hasta = null, premium = false, precio = 1000, precio_prox = null, lanzamiento = null, lanzado_at = null, categoria = null`);
q(`update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`); q(`update public.cfx_config set valor = '{}' where clave = 'modulos'`);
const dia = (n) => q(`select public.cfx_modulos_hoy() + ${n}`), en = (h) => new Date(Date.now() + h * 36e5).toISOString();
const lz = (k, p) => q(`select public.cfx_modulo_lanzar_con('${k}', '${JSON.stringify(p)}')`);
const f = (k) => J(q(`select to_jsonb(r) || jsonb_build_object('on', public.cfx_modulo(clave), 'neg', public.cfx_modulo_precio_neg(clave, '${A}') -> 'base', 'cat', public.cfx_modulo_categoria_de(clave, categoria)) from public.cfx_modulos_registro r where clave = '${k}'`));

// 1) lanzar ahora
const m = [lz('sellos', { precio: 1000, hasta: dia(9) }), lz('sellos', { precio: 0, hasta: dia(9) }), lz('sellos', { precio: 500 }), lz('sellos', { precio: 500, hasta: dia(-1) }), lz('sellos', { precio: 500, hasta: '2026-02-31' }),
  lz('sellos', { precio: 500, hasta: dia(1), cuando: en(72) }), lz('sellos', { precio: 500, hasta: dia(9), categoria: 'zz' }), lz('garantias', { precio: 500, hasta: dia(9) })];
const antes = f('sellos'), cm = J(lz('sellos', { precio: 500, hasta: dia(9), categoria: 'ventas' })), s1 = f('sellos'), otra = lz('sellos', { precio: 400, hasta: dia(9) });
q(`update public.cfx_modulos_registro set lanzamiento = lanzamiento || jsonb_build_object('hasta', public.cfx_modulos_hoy() - 1) where clave = 'sellos'`); const s2 = f('sellos');
const lanzable = (cm.fichas || []).filter((x) => x.lanzable).map((x) => x.clave).sort().join();
ok(dos === true && /ERR/.test(noAdm) && m.every((x) => /^ERR/.test(x)) && /a \$999/.test(m[0]) && !antes.on && !antes.lanzamiento && s1.on && s1.estado === 'activo' && s1.neg === 500 && s1.cat === 'ventas' && s1.lanzado_at
  && /ya está lanzado/.test(otra) && s2.on && s2.neg === 1000 && lanzable === 'chat,cupones' && cm.lanzamientos.con === true, '1) lanzar ahora ' + JSON.stringify({ dos, noAdm, m, neg: [s1.neg, s2.neg], cat: s1.cat, on: [antes.on, s1.on, s2.on], otra, lanzable }));

// 2) programar
lz('chat', { precio: 300, hasta: dia(20), cuando: en(48) }); const c1 = f('chat');
const lejos = q(`select public.cfx_modulo_programar('chat', now() + interval '40 days')`); q(`select public.cfx_modulo_programar('chat', null)`); const c2 = f('chat');
lz('cupones', { precio: 300, hasta: dia(20), cuando: en(48) }); lz('cupones', { precio: 350, hasta: dia(20), cuando: en(50) }); const u1 = f('cupones'), n0 = q('select public.cfx_modulos_lanzar_programados()');
q(`update public.cfx_modulos_registro set lanzar_el = now() - interval '1 minute' where clave = 'cupones'`); const n1 = q('select public.cfx_modulos_lanzar_programados()'), u2 = f('cupones');
q(`select public.cfx_modulo_ficha_guardar('cupones', '{"prendido": false, "lanzamiento": {"precio": 100, "primeros": 5}}')`); lz('cupones', { precio: 700, hasta: dia(3) }); const u3 = f('cupones');
ok(c1.estado === 'espera' && !c1.on && c1.neg === 1000 && /ERR.*terminó/.test(lejos) && c2.estado === 'activo' && !c2.on && !c2.lanzar_el && !c2.lanzamiento && u1.neg === 1000 && u1.lanzamiento.antes === 'espera' && n0 === '0'
  && n1 === '1' && u2.on && u2.neg === 350 && !('antes' in u2.lanzamiento) && u3.on && u3.neg === 700 && !u3.lanzamiento.primeros && u3.lanzado_at > u2.lanzado_at && q(`select count(*) from public.cfx_lanzamientos where modulo = 'cupones'`) === '2',
  '2) programar ' + JSON.stringify({ c1: [c1.estado, c1.on, c1.neg], lejos, c2: [c2.estado, c2.on, c2.lanzamiento], u1: u1.lanzamiento, n0, n1, u2: [u2.on, u2.neg, u2.lanzamiento], u3: [u3.on, u3.neg, u3.lanzamiento] }));

// 3) 🆕
const nv = () => J(q(como + 'select public.cfx_modulos()'))._nuevos || {}, dar = (o) => q(`select public.cfx_modulos_dar('${A}', 'sellos', 30, '${o}')`), dias = (t) => t ? Math.round((new Date(t) - Date.now()) / 864e5) : 0;
const viejo = (d, h) => q(`update public.cfx_modulos_negocio set obtenido = now() - interval '${d} days', hasta = now() + interval '${h} days'`);
const t = J(q(como + 'select public.cfx_modulos_tienda()')), tn = dias(((t.modulos || []).find((x) => x.clave === 'cupones') || {}).nuevo_hasta), sin = nv();
q(`update public.cfx_modulos_registro set lanzado_at = now() - interval '8 days' where clave = 'cupones'`); const t8 = (J(q(como + 'select public.cfx_modulos_tienda()')).modulos || []).find((x) => x.clave === 'cupones') || {};
dar('prueba'); const a = dias(nv().sellos); viejo(5, 2); const b = dias(nv().sellos); dar('pago'); const c = dias(nv().sellos);
viejo(5, 2); dar('pago'); const d = dias(nv().sellos); viejo(20, 2); dar('pago'); const e = nv().sellos; viejo(60, -1); dar('pago'); const g = nv().sellos; viejo(60, -20); dar('pago'); const h = dias(nv().sellos);
ok(tn === 7 && t8.clave && t8.nuevo_hasta === null && !sin.cupones && a === 7 && b === 2 && c === 7 && d === 2 && !e && !g && h === 7, '3) nuevo ' + JSON.stringify({ tn, t8: t8.nuevo_hasta, sin, prueba: a, dia5: b, compra: c, renueva: d, viejo: e, tarde: g, vuelve: h, err: t.error }));
console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
