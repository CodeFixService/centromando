// G214 parte 5 · 🛟 EXPLICAR Y AVISAR: lista fija de explicaciones, avisos al celular (solo lo importante + resumen del día) y la pantalla CM → Control → 🩺 Salud.
//   FALLA con lo viejo (avisaba por cada error nuevo, sin explicar, sin interruptor en pantalla).   Uso: node g214p5.js
const { execSync } = require('child_process');
const { Pool } = require('pg');
const { abrir } = require('./h');
const DE = 'g214p5e', DC = 'g214p5c';
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; if (x) console.log('  ' + JSON.stringify(x)); } };
const base = (db) => { const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: db, max: 1 }); return { pool, q: async (s, a) => (await pool.query(s, a)).rows }; };
const lote = (q, L) => q('select public.cfx_error_lote($1)', [JSON.stringify(L)]);

// 1) y 2) Base de Estaciona (app piloto).
async function sql() {
  execSync(__dirname + '/base.sh /home/user/Estacionamiento ' + DE, { stdio: 'ignore' });
  const { pool, q } = base(DE);
  try {
    await q(`insert into auth.users (id, email) values (gen_random_uuid(), 'jefe@x.cl')`); await q(`update public.perfiles set es_admin = true where id = (select id from auth.users where email = 'jefe@x.cl')`);
    await q(`insert into cfx_salud (clave, valor) values ('alertas', jsonb_build_object('desde', now() - interval '1 hour')) on conflict (clave) do update set valor = excluded.valor`);
    const vuelta = async () => { await q('delete from notificaciones'); await q('select public.cfx_alertas_revisar()'); return (await q('select titulo, cuerpo from notificaciones order by titulo')).map((x) => x.titulo + ' | ' + x.cuerpo); };
    const prender = (si) => q(`insert into cfx_config values ('errores', $1) on conflict (clave) do update set valor = excluded.valor`, [JSON.stringify({ activo: si })]);
    // Apagado: como siempre (un aviso con cuántos errores nuevos).
    await q(`select public.cfx_error_anotar('g5 viejo', 'a.js:1')`); const apagado = await vuelta();
    await q('delete from cfx_errores'); await prender(true); await vuelta();
    const plata = { t: 'base', m: '500 · XX000 · g5 plata', d: 'POST rest/rpc/cfx_op', p: '/', y: 'telefono1001' }, leve = (i) => ({ t: 'red', m: 'g5 leve ' + i, d: 'GET rest/avisos', p: '/', n: 2, r: i % 2 ? 2 : 0, y: 'telefono1001' });
    await lote(q, [leve(1), leve(2), leve(3)]); const menor = await vuelta();
    await lote(q, [plata]); const uno = await vuelta(), nada = await vuelta();
    await q(`update cfx_errores set estado = 'resuelto', resuelto = now(), avisado = null where mensaje like '%g5 plata'`); await q('select pg_sleep(0.05)');
    await lote(q, [plata]); const vuelve = await vuelta();
    await lote(q, Array.from({ length: 10 }, (_, i) => ({ t: 'blanco', m: 'g5 blanco ' + i, d: '/', y: 'telefono1001' }))); const muchos = await vuelta();
    const [{ hora }] = await q(`select extract(hour from now() at time zone 'America/Santiago')::int hora`);
    await q(`update cfx_salud set cuando = now() - interval '1 day' where clave = 'resumen'`); const dia = await vuelta(), otra = await vuelta();
    ok(apagado.length === 1 && /1 error nuevo/.test(apagado[0]) && !menor.length && uno.length === 1 && /^🚨 No se pudo hacer: guardar lo pendiente \(venta, cobro u otro\) \| Toca dinero/.test(uno[0]) && !nada.length && vuelve.length === 1 && /Volvió a pasar/.test(vuelve[0])
      && muchos.length === 1 && /^🚨 10 errores importantes/.test(muchos[0]) && (hora < 9 ? !dia.length : dia.length === 1 && /^🩺 Resumen del día \| 3 errores menores · 2 se arreglaron solos · 11 importantes sin resolver$/.test(dia[0])) && !otra.length,
    'avisos: dinero al tiro y 1 sola vez (otra si reaparece), 10 graves = 1 aviso, lo menor solo en el resumen del día; apagado, como siempre', { apagado, menor, uno, nada, vuelve, muchos, dia, otra });

    const C = [['base', '409 · 23505 · duplicate key', 'POST rest/x', /ya existe/, 'codigo'], ['base', '404 · PGRST202 · no está', 'POST rest/rpc/x', /todavía no tiene/, 'tu'], ['base', '403 · 42501 · permission denied', 'POST rest/x', /permiso/, 'codigo'],
      ['funcion', 'Faltan las claves push (Admin → Ajustes)', 'función enviar · push', /claves de notificaciones/, 'tu'], ['funcion', '403 · El servicio de push no aceptó el aviso', 'función enviar · push', /rechazó la clave/, 'tu'],
      ['js', "Cannot read properties of undefined (reading 'x')", 'a.js:1', /dato que no llegó/, 'codigo'], ['red', 'Failed to fetch', 'GET rest/x', /Internet malo/, 'solo'], ['sesion', '400 · Invalid Refresh Token', 'POST auth/token', /sesión venció/, 'solo'],
      ['base', '500 · 57014 · canceling statement', 'GET rest/x', /se demoró/, 'tu'], ['blanco', 'En blanco', '/', /dibujo de la pantalla/, 'codigo'], ['recurso', 'No cargó x', '/js/x.js', /copia vieja/, 'tu'], ['js', 'algo rarísimo', 'a.js:9', /poco común/, 'codigo']];
    const mal = [];
    for (const [t, m, d, re, k] of C) { const [{ x }] = await q('select public.cfx_error_explica($1, public.cfx_error_categoria($1, $2), $2, $3) x', [t, m, d]); if (!re.test(x.causa) || x.quien !== k || !x.que || !x.arreglo) mal.push([m, x]); }
    ok(!mal.length, 'explica 12 casos conocidos (qué, por qué, cómo y quién lo arregla) y el raro lo manda a la IA', mal);
  } finally { await pool.end(); }
}

// 3) Pantalla de verdad a 320 px en oscuro: prender desde Salud, leer, filtrar, analizar (copia sin salir a pagar nada) y resolver.
async function pantalla() {
  execSync(__dirname + '/base.sh /home/user/centromando ' + DC, { stdio: 'ignore' });
  process.env.ANCHO = '320'; const t = await abrir('/home/user/centromando', DC), { pool, q } = base(DC);
  try {
    const [{ adm }] = await q('select public.admin_email() adm'); await t.sim.crearUsuario(adm, 'clave123');
    const { ctx, page: p } = await t.nuevo(); p.setDefaultTimeout(8000); await p.emulateMedia({ colorScheme: 'dark' });
    await ctx.route(/claude\.ai/, (r) => r.fulfill({ status: 200, body: 'ok' })); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const salud = async () => { await p.click('[data-s=salud]'); await p.waitForTimeout(1500); return p.locator('#ctlCuerpo').innerText(); };
    await p.goto(t.base + '/'); await p.fill('input[type=email]', adm); await p.fill('input[type=password]', 'clave123'); await p.press('input[type=password]', 'Enter');
    await p.waitForURL(/admin/); await p.waitForTimeout(800); await p.goto(t.base + '/admin/#control'); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    const a = await salud(); if (!/Capturador/.test(a)) throw new Error('sin capturador en Salud: ' + a.slice(0, 200)); p.on('dialog', (d) => d.accept().catch(() => {}));
    await p.click('[data-cap="1"]'); await p.waitForTimeout(600); { const b = p.locator('dialog[open] button', { hasText: 'Prender' }); if (await b.count()) await b.last().click(); } await p.waitForTimeout(1200);
    const [cf] = await q(`select valor ->> 'activo' a from cfx_config where clave = 'errores'`);
    await lote(q, [{ t: 'base', m: '500 · XX000 · g5 <b>plata</b>', d: 'POST rest/rpc/cfx_op', p: '/', y: 'telefono1001' }, { t: 'red', m: 'g5 sin red', d: 'GET rest/avisos', y: 'telefono1002', n: 2, r: 2 }]);
    const b = await salud(), dos = await p.locator('[data-err]').count();
    await p.click('[data-fe=importantes]'); const uno = await p.locator('[data-err]').count();
    await p.locator('[data-err] > summary').first().click(); await p.waitForTimeout(300); const ficha = await p.locator('[data-err]').first().innerText();
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); await p.locator('#saErr').scrollIntoViewIfNeeded(); await p.screenshot({ path: __dirname + '/capturas/g214p5.png', fullPage: true });
    await p.locator('[data-ia]').first().click(); await p.waitForTimeout(300); await p.click('dialog[open] [data-abrir]'); await p.waitForTimeout(500);
    const cop = await p.evaluate(() => { const x = document.querySelector('dialog[open] textarea'); const v = x.value; x.closest('dialog').close(); return v; });
    await p.locator('[data-res="1"]').first().click(); await p.waitForTimeout(1500);
    const [r] = await q(`select estado from cfx_errores where mensaje like '%plata%'`);
    ok(/Apagado/.test(a) && cf && cf.a === 'true' && /Prendido/.test(b) && dos === 2 && uno === 1 && /Dinero/.test(ficha) && /Por qué:/.test(ficha) && /Cómo se arregla:/.test(ficha) && /¿Se recuperó\?/.test(ficha) && ancho
      && /g5 <b>plata/.test(cop) && /Repositorio/.test(cop) && r.estado === 'resuelto', 'pantalla a 320 px: prender, ver explicado, filtrar, 🧠 copiar la pregunta y marcar resuelto', { a: a.slice(0, 300), cf, b: b.slice(0, 900), dos, uno, ficha, ancho, cop: cop.slice(0, 200), r });
  } finally { await t.cerrar(); await pool.end(); }
}
(async () => {
  await Promise.all([['base', sql], ['pantalla', pantalla]].map(async ([n, fn]) => { try { await fn(); } catch (e) { ok(false, n + ' se cortó: ' + e.message); } }));
  console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
