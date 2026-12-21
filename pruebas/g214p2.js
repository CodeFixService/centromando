// G214 parte 2 · 🛟 CLASIFICAR en la base: categoría, gravedad, dinero, a cuántos afecta, estado y tope de 300 (Estaciona = app piloto).
//   FALLA con lo viejo (sin esas columnas; la promesa y la base quedaban en 2 filas).   Uso: node g214p2.js
const { execSync } = require('child_process');
const { Pool } = require('pg');
const { abrir } = require('./h');
const { APPS, entrar } = require('./apps6');
const [REPO, , prep] = APPS.estaciona, DB = 'g214p2';
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; if (x) console.log('  ' + JSON.stringify(x)); } };
(async () => {
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: DB, max: 1 });
  const q = async (s, a) => (await pool.query(s, a)).rows;
  const t = await abrir(REPO, DB);
  const lote = async (L) => { for (let i = 0; i < L.length; i += 20) await q('select public.cfx_error_lote($1)', [JSON.stringify(L.slice(i, i + 20))]); };
  const fila = async (m) => (await q('select * from cfx_errores where mensaje like $1', ['%' + m + '%']))[0] || {};
  const tel = (i) => 'telefono' + String(1000 + i);
  try {
    const [url, email, sel, tab] = await prep(t);
    await q(`create or replace function public.g214_venta_guardar() returns int language plpgsql as $$ begin return 1 / 0; end $$; grant execute on function public.g214_venta_guardar() to anon, authenticated;
      insert into cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor; delete from cfx_errores`);

    // 1) Teléfono de verdad, con sesión: una venta que falla en la base y revienta en la página = 1 fila, grave, de dinero, 1 persona y 1 negocio, sin guardar quién.
    const { ctx, page: p } = await t.nuevo(); await ctx.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; });
    await entrar(p, t.base, url, email, 'clave123', sel, tab); await p.waitForTimeout(2500);
    await q('delete from cfx_errores');
    await p.evaluate(async () => {
      const u = window.EST_CONFIG.SUPABASE_URL, r = await fetch(u + '/rest/v1/rpc/g214_venta_guardar', { method: 'POST', headers: { apikey: 'x', 'Content-Type': 'application/json' }, body: '{}' });
      const j = await r.json(); Promise.reject(new Error(j.message));
    });
    await p.waitForTimeout(5000);
    let r = await q("select * from cfx_errores where mensaje like '%division by zero%'"), e = r[0] || {};
    const quien = await p.evaluate(() => localStorage.getItem('cfx-err-yo')), [us] = await q('select id from auth.users where email = $1', [email]);
    const todo = JSON.stringify(await q('select * from cfx_errores'));
    ok(r.length === 1 && e.tipo === 'base' && e.donde.includes('\n') && e.categoria === 'datos' && e.gravedad === 'grave' && e.dinero && e.personas === 1 && e.negocios === 1 && e.con_cuenta
      && !!quien && !todo.includes(quien) && !todo.includes(us.id), 'una venta que falla: 1 sola fila (base + promesa), grave, de dinero, 1 persona y 1 negocio, sin guardar quién', r);
    await ctx.close();

    // 2) Reglas: cada caso con su categoría, gravedad y dinero; sube al afectar a varios, baja si se recuperó, y lo privado se tapa también en la base.
    await q('delete from cfx_errores');
    const C = [['base', '404 · PGRST202 · g2a', 'POST rest/rpc/no_existe', '/', 'base_vieja', 'media', false], ['base', '500 · 57014 · g2b', 'POST rest/rpc/mis_arriendos', '/', 'lentitud', 'media', false],
      ['base', '403 · 42501 · g2c', 'POST rest/rpc/cfx_op', '/', 'permiso', 'grave', true], ['base', '500 · XX000 · g2d', 'GET rest/movimientos', '/', 'codigo', 'media', false],
      ['red', 'g2e no llegó', 'POST rest/rpc/solicitar_arriendo', '/', 'conexion', 'media', true], ['red', 'g2f no llegó', 'GET rest/avisos', '/', 'conexion', 'leve', false],
      ['js', 'g2g x is not a function', '/js/app.js:1:1', '/#/reservas', 'codigo', 'grave', true], ['js', 'g2h x is not a function', '/js/app.js:1:1', '/#/mapa', 'codigo', 'media', false],
      ['blanco', 'g2i en blanco', '/', '/', 'pantalla', 'grave', false], ['recurso', 'No cargó g2j', '/js/x.js', '/', 'archivo', 'media', false],
      ['sesion', '400 · g2k Invalid Refresh Token', 'POST auth/token', '/', 'sesion', 'leve', false], ['funcion', '500 · g2l', 'POST functions/enviar', '/', 'servidor', 'media', false]];
    await lote(C.map(([t, m, d, p]) => ({ t, m, d, p, y: tel(1) })));
    const mal = []; for (const [, m, , , cat, gr, din] of C) { const x = await fila(m.match(/g2\w/)[0]); if (x.categoria !== cat || x.gravedad !== gr || x.dinero !== din) mal.push([m, x.categoria, x.gravedad, x.dinero]); }
    for (let i = 0; i < 6; i++) await lote([{ t: 'js', m: 'g2 varios', d: 'a.js:1', y: tel(i) }, { t: 'js', m: 'g2 varios', d: 'a.js:1', y: tel(i) }]);
    await lote([{ t: 'js', m: 'g2 solo', d: 'a.js:2', n: 2, r: 2, y: tel(1) }, { t: 'base', m: '400 · 22P02 · g2 priv invalid input syntax for type uuid: "Ana Soto" ana@x.cl 12.345.678-5', d: 'GET rest/a', p: '/#/u/ana@x.cl' }]);
    const va = await fila('g2 varios'), so = await fila('g2 solo'), pr = JSON.stringify(await fila('g2 priv'));
    ok(!mal.length && va.gravedad === 'grave' && va.personas === 6 && va.veces === 12 && so.gravedad === 'leve' && so.recuperados === 2 && /g2 priv/.test(pr) && !/Ana Soto|ana@|12\.345/.test(pr),
      'reglas: 12 casos bien clasificados, varios afectados lo sube, recuperado lo baja, sin datos privados', { mal, va: [va.gravedad, va.personas, va.veces], so: [so.gravedad, so.recuperados], pr });

    // 3) Estado y tope: reaparece solo en la versión con el arreglo; 400 leves no sacan a los graves ni dejan fuera a uno nuevo.
    await q('delete from cfx_errores');
    const g3 = { t: 'js', m: 'g3 falla', d: 'a.js:3', p: '/#/reservas', y: tel(1) }, id = async () => (await fila('g3 falla')).id;
    await lote([{ ...g3, v: '2.99' }]);
    const como = async (correo) => { const c = await pool.connect(); try { await c.query("select set_config('request.jwt.claim.sub', (select id::text from auth.users where email = $1), false)", [correo]);
      return (await c.query("select public.cfx_error_resolver((select id from cfx_errores where mensaje = 'g3 falla'), true, '2.105') r")).rows[0].r; } catch (x) { return null; } finally { await c.query("select set_config('request.jwt.claim.sub', '', false)"); c.release(); } };
    await t.sim.crearUsuario('jefe@x.cl', 'clave123'); await q("update public.perfiles set es_admin = true where id = (select id from auth.users where email = 'jefe@x.cl')");
    const otro = await como(email), admin = await como('jefe@x.cl');
    await lote([{ ...g3, v: '2.99' }]); const e1 = (await fila('g3 falla')).estado;
    await lote([{ ...g3, v: '2.105' }]); const e2 = (await fila('g3 falla')).estado;
    await lote(Array.from({ length: 400 }, (_, i) => ({ t: 'red', m: 'g3 leve ' + i, d: 'GET rest/a' + i, y: tel(i) })));
    await lote([{ t: 'blanco', m: 'g3 grave nuevo', d: '/', y: tel(1) }]);
    const [c] = await q('select count(*)::int n from cfx_errores');
    ok(otro === null && admin === 'resuelto' && e1 === 'resuelto' && e2 === 'reaparecio' && c.n === 300 && !!(await id()) && !!(await fila('g3 grave nuevo')).id && !!(await fila('g3 leve 399')).id,
      'estado: resuelto → reaparece solo con la versión arreglada; 400 leves no tapan a los graves (tope 300)', { otro, admin, e1, e2, n: c.n });
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await t.cerrar(); await pool.end(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
