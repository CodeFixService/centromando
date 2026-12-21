// G214 parte 1 · 🛟 CAPTURADOR UNIVERSAL: provoca cada tipo de error en Estaciona (app piloto) con su base y mira qué queda en cfx_errores.
//   FALLA con lo viejo (no existen errores.js ni cfx_error_lote).   Uso: node g214p1.js
const { execSync } = require('child_process');
const { Pool } = require('pg');
const { abrir } = require('./h');
const REPO = '/home/user/Estacionamiento', DB = 'g214p1';
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: DB, max: 2 });
  const q = async (s) => (await pool.query(s)).rows;
  await q(`create or replace function public.g214_falla(p int) returns int language plpgsql as $$ begin if p = 0 then raise exception 'Falta la patente'; end if; return 1 / (p - 1); end $$;
    grant execute on function public.g214_falla(int) to anon, authenticated`);
  const t = await abrir(REPO, DB), espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const abierta = async (ctx) => { const p = await ctx.newPage(); await p.goto(t.base + '/index.html'); await p.waitForTimeout(3500); return p; };
  const nuevoCtx = async () => { const { ctx, page } = await t.nuevo(); await page.close(); await ctx.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; }); return ctx; };
  const lanzar = (p, m) => p.evaluate((x) => { setTimeout(() => { throw new Error(x); }, 0); }, m);
  try {
    // 1) Apagado (como llega a las 6 apps): no manda nada nuevo y el monitoreo de siempre sigue anotando.
    let ctx = await nuevoCtx(), p = await abierta(ctx), lotes = 0;
    p.on('request', (r) => { if (/cfx_error_lote/.test(r.url())) lotes++; });
    await lanzar(p, 'g214 apagado'); await p.waitForTimeout(4500);
    let r = await q("select veces from cfx_errores where mensaje like '%g214 apagado'");
    ok(await p.evaluate(() => !!window.CFX_ERRORES && !window.CFX_ERRORES.activo()) && !lotes && r.length === 1 && r[0].veces === 1, 'apagado: no envía nada y sigue el monitoreo de siempre');
    await ctx.close();

    // 2) Prendido: cada tipo queda con su nombre, una sola fila por error, sin datos privados y sin los avisos normales de la app.
    await q(`insert into cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor; delete from cfx_errores`);
    const tipos10 = async () => {
    const ctx = await nuevoCtx(), p = await abierta(ctx); let r;
    const url = await p.evaluate(() => window.EST_CONFIG.SUPABASE_URL);
    await ctx.route(url + '/rest/v1/tabla_caida*', (x) => x.abort());
    await ctx.route(url + '/functions/v1/g214*', (x) => x.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"error":"se cayó"}' }));
    await ctx.route(url + '/storage/v1/object/fotos/g214*', (x) => x.fulfill({ status: 413, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"message":"muy grande"}' }));
    await ctx.route(url + '/auth/v1/token?grant_type=refresh_token&g214', (x) => x.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"msg":"Invalid Refresh Token"}' }));
    for (let i = 0; i < 3; i++) await lanzar(p, 'g214 js de ana@correo.cl 12.345.678-5');
    await p.evaluate(async (u) => {
      Promise.reject(new Error('g214 promesa'));
      const s = document.createElement('script'); s.src = 'js/g214-no-existe.js'; document.head.appendChild(s);
      const h = { apikey: 'x', 'Content-Type': 'application/json' }, post = (x, b) => fetch(u + x, { method: 'POST', headers: h, body: JSON.stringify(b || {}) }).catch(() => {});
      await post('/rest/v1/rpc/g214_falla', { p: 1 }); await post('/rest/v1/rpc/g214_falla', { p: 0 });
      await fetch(u + '/rest/v1/tabla_caida?correo=eq.ana@correo.cl', { headers: h }).catch(() => {});
      await post('/functions/v1/g214'); await post('/storage/v1/object/fotos/g214-carnet-ana.jpg'); await post('/auth/v1/token?grant_type=refresh_token&g214');
    }, url);
    await p.evaluate(() => new Promise((ok) => setTimeout(() => { const h = Date.now(); while (Date.now() - h < 3400); ok(); }, 50)));
    await p.waitForTimeout(5000);
    await p.evaluate(() => { document.body.innerHTML = ''; new MutationObserver(() => { if (document.body.firstChild) document.body.innerHTML = ''; }).observe(document.body, { childList: true }); location.hash = '#/g214'; });
    // Desde la parte 3 la app primero intenta levantar la pantalla en blanco (repinta y recarga) y recién ahí se envía con su resultado.
    for (let i = 0; i < 80 && !(await q("select 1 from cfx_errores where tipo = 'blanco'")).length; i++) await new Promise((s) => setTimeout(s, 500));
    r = await q('select tipo, mensaje, donde, pagina, veces from cfx_errores order by id');
    const tipos = ['js', 'promesa', 'recurso', 'base', 'funcion', 'archivo', 'sesion', 'red', 'blanco', 'pegada'], falta = tipos.filter((x) => !r.some((e) => e.tipo === x));
    const js = r.filter((e) => /g214 js/.test(e.mensaje)), todo = JSON.stringify(r);
    const bien = !falta.length && js.length === 1 && js[0].veces === 3 && !/ana@|12\.345|carnet|Falta la patente/.test(todo) && r.some((e) => /^\d{3} · 22012 · /.test(e.mensaje));
    ok(bien, 'prendido: los 10 tipos registrados, repetidos = 1 fila con su cuenta, sin datos privados ni avisos normales');
    if (!bien) console.log('  faltan: ' + falta.join(', ') + '\n' + r.map((e) => '  ' + e.tipo + ' | ' + e.veces + ' | ' + e.mensaje + ' | ' + e.donde.split('\n')[0]).join('\n'));

    await ctx.close(); };

    // 3) Sin internet: se junta, aguanta cerrar la app y se envía al volver la señal; no se cuenta dos veces.
    const sinRed = async () => {
    const ctx = await nuevoCtx(); let p = await abierta(ctx), r; await ctx.setOffline(true);
    await lanzar(p, 'g214 sin red'); await lanzar(p, 'g214 sin red'); await p.waitForTimeout(4500);
    const antes = (await q("select 1 from cfx_errores where mensaje like '%g214 sin red'")).length;
    await p.close(); await ctx.setOffline(false); p = await abierta(ctx); await p.waitForTimeout(1500);
    r = await q("select veces from cfx_errores where mensaje like '%g214 sin red'");
    const queda = await p.evaluate(() => window.CFX_ERRORES.pendientes().filter((x) => /sin red/.test(x.m)).length);
    ok(antes === 0 && r.length === 1 && r[0].veces === 2 && queda === 0, 'sin internet: se guarda, sobrevive a cerrar la app y llega al volver la señal (2 veces, sin duplicar)');
    await ctx.close(); };
    await Promise.all([tipos10(), sinRed()]); // cada una en su propio teléfono
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await t.cerrar(); await pool.end(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
