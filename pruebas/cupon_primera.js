// 🏷️ PRIMERACOMPRA · cupón de 40% que vale SOLO en la primera compra, en las 5 apps (bases locales nuevas y de verdad con instalar.sql).
//   A) De fábrica: existe con 40% y no pisa lo que Josué cambie, pause o borre en el CM al volver a correr el SQL.
//   B) La regla en el servidor: precio con descuento la 1.ª vez; con un pago aprobado, no; no sirve para regalos; la renovación va a precio normal.
//   C) Dos pagos abiertos a la vez (también aprobados al mismo tiempo): el cupón vale en uno solo; el otro da los días que alcanza lo pagado.
// FALLA con lo viejo (no hay columna primera). Uso: node cupon_primera.js [Aplicaciones Barberia …]
const { execFileSync } = require('child_process'); const { Client } = require('/home/user/node_modules/pg');
const REPOS = process.argv.slice(2).length ? process.argv.slice(2) : ['Aplicaciones', 'Barberia', 'Emprendedor', 'Taller', 'Estacionamiento'];
const FOTO = 'data:image/png;base64,' + 'A'.repeat(300);
let mal = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) mal++; };
const con = async (d) => { const c = new Client({ host: '/var/tmp/pgb', port: 54329, user: 'postgres', database: d }); await c.connect(); return c; };
const falla = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };

async function una(repo) {
  const DB = 'cup_' + repo.toLowerCase(); execFileSync(__dirname + '/base.sh', ['/home/user/' + repo, DB], { stdio: 'pipe' });
  const otra = () => execFileSync('psql', ['-h', '/var/tmp/pgb', '-p', '54329', '-U', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1', '-d', DB, '-f', `/tmp/instalar_${DB}.sql`], { stdio: 'pipe' });
  const a = await con(DB), b = await con(DB), q = async (s, v) => (await a.query(s, v)).rows, uno = async (s, v) => Object.values((await q(s, v))[0] || {})[0];
  try {
    // A
    const c0 = (await q("select pct, primera, activo from public.cfx_cupones where codigo = 'PRIMERACOMPRA'"))[0];
    await q("update public.cfx_cupones set pct = 25, activo = false where codigo = 'PRIMERACOMPRA'"); otra();
    const c1 = (await q("select pct, primera, activo from public.cfx_cupones where codigo = 'PRIMERACOMPRA'"))[0];
    await q("delete from public.cfx_cupones where codigo = 'PRIMERACOMPRA'"); otra();
    const c2 = await uno("select count(*)::int from public.cfx_cupones where codigo = 'PRIMERACOMPRA'");
    ok(c0 && c0.pct === 40 && c0.primera && c0.activo && c1.pct === 25 && !c1.activo && c1.primera && c2 === 0, repo + ' A · viene al 40% y no pisa lo cambiado, pausado ni borrado');
    await q("insert into public.cfx_cupones (codigo, pct, primera) values ('PRIMERACOMPRA', 40, true), ('SIEMPRE10', 10, false)");
    // La cuenta y el Premium de cada app se simulan (cada una los guarda distinto); pagos, cupón y aprobación son los de verdad.
    await q(`create or replace function public.cfx_yo() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('id', auth.uid(), 'rol', 'negocio', 'email', 'x@x.cl', 'nombre', 'X', 'creado', now()) $$`);
    const reemplaza = async (n, cuerpo) => { const f = (await q("select pg_get_function_arguments(oid) a, pg_get_function_result(oid) r from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [n]))[0];
      await q(`create or replace function public.${n}(${f.a}) returns ${f.r} language plpgsql security definer set search_path = '' as $$ ${cuerpo} $$`); };
    await q('create table public.avisos_prueba (c uuid, t text)');
    await reemplaza('cfx_dar_premium', 'begin return now() + make_interval(days => $3); end');
    await reemplaza('cfx_avisar', 'begin insert into public.avisos_prueba values ($1, $3); end');
    await q(`create or replace function public.cfx_mp_api(p_token text, p_metodo text, p_ruta text, p_cuerpo jsonb default null) returns jsonb language sql as $$ select '{"status":201,"body":{"init_point":"https://mp.cl/x"}}'::jsonb $$`);
    await q(`insert into public.cfx_config values ('mp', '{"token":"APP_USR-x","activo":true}') on conflict (clave) do update set valor = excluded.valor`);
    await q(`update public.cfx_config set valor = jsonb_set(jsonb_set(valor, '{negocio,mensual}', '10000'), '{negocio,anual}', '100000') where clave = 'pagos'`);
    await q("alter table public.cfx_pagos disable trigger user; alter table public.cfx_pagos enable trigger cfx_cupon_usado");  // referidos y módulos: no se miran aquí
    const soy = (c, u) => c.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', json_build_object('sub', $1::text)::text, false)", [u]);
    const U = (n) => `0000000${n}-0000-4000-8000-000000000000`;
    const manual = (cup, per = 'mensual') => uno("select public.cfx_pago_pedir($1, 6000, 'transferencia', $2, '', $3)", [per, FOTO, cup]);
    const mp = async (cup, per = 'mensual', reg = false) => (await uno('select public.cfx_mp_pagar($1, null, null, $2, null, $3)', [per, cup, reg]));
    const pago = async (id) => (await q('select estado, dias, cupon, monto, motivo from public.cfx_pagos where id = $1', [id]))[0];
    // B
    await soy(a, U(1));
    const m1 = await mp('primeracompra'), anual = await uno("select public.cfx_mp_monto('anual', null, null, 'PRIMERACOMPRA')"), reg = await falla(mp('PRIMERACOMPRA', 'mensual', true));
    await uno('select public.cfx_pago_aprobar($1)', [m1.id]); const p1 = await pago(m1.id);
    const e1 = await falla(q("select public.cfx_cupon_ver('PRIMERACOMPRA')")), e2 = await falla(mp('PRIMERACOMPRA')), e3 = await falla(manual('PRIMERACOMPRA'));
    const normal = await mp(null), otroCup = await uno("select public.cfx_cupon_ver('SIEMPRE10')");
    ok(m1.monto === 6000 && anual === 60000 && p1.dias === 30 && /no sirve para regalos/.test(reg) && [e1, e2, e3].every((e) => /solo para tu primera compra/.test(e)) && normal.monto === 10000 && otroCup === 10,
      repo + ' B · 1.ª compra −40% (mensual y anual); la 2.ª no y se explica; sin regalos; lo demás a precio normal');
    if (process.env.VER) console.log({ m1, anual, p1, reg, e1, e2, e3, normal, otroCup });
    // C: cobro de MP abierto + transferencia con el mismo cupón, aprobados al mismo tiempo desde dos conexiones
    await soy(a, U(2)); const x1 = (await mp('PRIMERACOMPRA')).id, x2 = await manual('PRIMERACOMPRA', 'mensual');
    await Promise.all([a.query('select public.cfx_pago_aprobar($1)', [x1]), b.query('select public.cfx_pago_aprobar($1)', [x2])]);
    const r = [await pago(x1), await pago(x2)].sort((m, n) => n.dias - m.dias), usos = await uno("select usos from public.cfx_cupones where codigo = 'PRIMERACOMPRA'");
    const av = await uno("select string_agg(t, ' ') from public.avisos_prueba where c = $1", [U(2)]);
    // El admin tenía la lista vieja a la vista (30 días): no pasa, y se le dice cuántos corresponden.
    await soy(a, U(3)); const y1 = (await mp('PRIMERACOMPRA')).id, y2 = await manual('PRIMERACOMPRA'); await q('select public.cfx_pago_aprobar($1)', [y1]);
    const viejo = await falla(q('select public.cfx_pago_aprobar($1, 30)', [y2])), pend = (await pago(y2)).estado; await q('select public.cfx_pago_aprobar($1, 18)', [y2]);
    ok(r[0].dias === 30 && r[0].cupon === 'PRIMERACOMPRA' && r[1].dias === 18 && r[1].cupon === null && /primera compra/.test(r[1].motivo) && usos === 2 && /te dimos 18 días/.test(av) && /van 18 días/.test(viejo) && pend === 'pendiente' && (await pago(y2)).dias === 18,
      repo + ' C · dos pagos a la vez: uno con cupón (30 días) y el otro por lo pagado (18), avisado');
    if (process.env.VER) console.log({ r, usos, av, viejo, pend });
    // Permisos: nadie llama por fuera a lo interno, y guardar un cupón sin p_primera no quita la regla
    const per = await uno("select bool_or(has_function_privilege('authenticated', oid, 'execute')) from pg_proc where proname in ('cfx_compro_antes', 'cfx_cupon_fuera')");
    const n = await uno("select count(*)::int from pg_proc where proname = 'cfx_cupon_guardar'");
    ok(per === false && n === 1, repo + ' D · funciones internas cerradas y una sola cfx_cupon_guardar');
  } catch (e) { ok(false, repo + ': ' + e.message + (e.where ? ' · ' + e.where.slice(0, 200) : '')); } finally { await a.end(); await b.end(); }
}
(async () => { await Promise.all(REPOS.map(una)); console.log(mal ? '✗ ' + mal + ' fallas' : '✓ todo bien'); process.exit(mal ? 1 : 0); })();
