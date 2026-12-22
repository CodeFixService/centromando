// G225 1/6 · Errores confirmados: 3 verificaciones (320 px, oscuro), FALLAN con lo viejo:
//   1) BiciTaller #23: el ciclista SIN Premium conserva su color al recargar y al cambiar de menú, sin que asome el del taller;
//   2) Reservaki sin cuenta: cupón malo → la hora se reserva y /r/ dice que no se aplicó y por qué (una vez); cupón bueno → /r/ lo muestra. Borrar un cupón usa CFX_DIALOGO;
//   3) las 6 bases: toda tarea que llama a una función Edge propia manda la clave anon del MISMO proyecto (con "Verify JWT" prendido no da 401).
// Uso: node g225p1.js   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
const { execSync, exec } = require('child_process'), fs = require('fs');
const { abrir } = require('./h');
process.env.ANCHO = '320';
const H = (process.env.RAIZ || '/home/user') + '/';
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c || !x ? '' : '\n  ' + JSON.stringify(x).slice(0, 1500))); };
const entrar = async (p, base, correo) => { await p.goto(base + '/'); await p.waitForTimeout(1500); await p.fill('input[type=email]:visible', correo); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500); };
const base = (repo, db) => execSync(__dirname + '/base.sh ' + H + repo + ' ' + db, { stdio: 'ignore' });

async function uno() {
  base('bicitaller', 'g225p1_tal'); const t = await abrir(H + 'bicitaller', 'g225p1_tal', { dialogosApp: true }), p = t.page, su = t.sim.su, x = {};
  try {
    await p.emulateMedia({ colorScheme: 'dark' });
    await t.sim.crearUsuario('taller@x.cl', 'clave123', { rol: 'taller', taller_nombre: 'Bici Ana', nombre: 'Ana' });
    await su("insert into public.invitaciones (email, nombre, rol, taller_id) select 'ciclista@x.cl','Pepe','cliente', id from public.talleres limit 1");
    await t.sim.crearUsuario('ciclista@x.cl', 'clave123'); await su('update public.perfiles set terminos_at = now()').catch(() => {});
    await su("update public.talleres set color = '#dc2626'"); await su("update public.perfiles set color = '#7c3aed', premium_hasta = null where rol = 'cliente'");
    x.premium = (await su("select public.cliente_es_premium(id) v from public.perfiles where rol = 'cliente'"))[0].v;
    await entrar(p, t.base, 'ciclista@x.cl'); await t.sinModales();
    // Anota cada color que toma la app desde que se abre la página.
    await p.addInitScript(() => { window.__c = []; new MutationObserver(() => { const c = document.documentElement && document.documentElement.style.getPropertyValue('--brand'); if (c && window.__c[window.__c.length - 1] !== c) window.__c.push(c); }).observe(document, { attributes: true, subtree: true, attributeFilter: ['style'] }); });
    await p.goto('about:blank'); await p.goto(t.base + '/cliente/'); await p.waitForTimeout(3000); await t.sinModales();
    x.menus = await p.evaluate(async () => { const n = []; for (const b of document.querySelectorAll('nav.tabs [data-v], nav.cfx-barra [data-v]')) { b.click(); n.push(b.dataset.v); await new Promise((r) => setTimeout(r, 700)); } return n; });
    x.colores = await p.evaluate(() => window.__c); await p.screenshot({ path: __dirname + '/capturas/g225p1-bicitaller.png' });
    ok(!x.premium && x.menus.length >= 3 && x.colores.length === 1 && x.colores[0] === '#7c3aed', '1) BiciTaller: color del ciclista gratis tras recargar y pasar por ' + x.menus.length + ' menús: ' + x.colores.join(' → '), x);
  } finally { await t.cerrar(); }
}

async function dos() {
  base('reservaki', 'g225p1_bar'); require('./fichas')('g225p1_bar', H + 'reservaki', ['cupones']);
  const t = await abrir(H + 'reservaki', 'g225p1_bar', { dialogosApp: true }), p = t.page, su = t.sim.su, x = { nativo: 0 };
  p.on('dialog', () => { x.nativo++; });
  try {
    await p.emulateMedia({ colorScheme: 'dark' });
    await t.sim.crearUsuario('dueno@x.cl', 'clave123', { rol: 'barberia', barberia: 'Barbería Juan', nombre: 'Juan', telefono: '+56912345671' });
    const b = (await su('select id, owner_id, codigo from public.barberias limit 1'))[0];
    await su('update public.profiles set clave_temporal = false, tour_visto = true, terms_at = now()').catch(() => su('update public.profiles set clave_temporal = false, tour_visto = true'));
    await su("update public.barberias set datos_transferencia = 'Banco Estado 123'");
    if (!(await su('select 1 from public.servicios where barberia_id = $1', [b.id])).length) await su("insert into public.servicios (barberia_id, nombre, precio) values ($1, 'Corte', 10000)", [b.id]);
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'cupones'");
    await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ($1, 'cupones', now() + interval '30 days', 'regalo') on conflict do nothing", [b.owner_id]);
    await su("select public.cfx_desc_guardar('VERANO10', 20, null) from (select set_config('request.jwt.claim.sub', $1, true)) z", [b.owner_id]);
    const reservar = async (cupon) => {
      await p.goto('about:blank'); await p.goto(t.base + '/b/?b=' + b.codigo); await p.waitForTimeout(2500); await t.sinModales(); if (!(await p.locator('.serv').first().isVisible().catch(() => false))) await p.getByText('Reservar sin cuenta').first().click({ timeout: 8000 });
      await p.waitForSelector('.serv', { state: 'attached', timeout: 15000 });
      await p.evaluate(() => { const s = document.querySelector('.serv'); (s.querySelector('button') || s).click(); }); await p.waitForTimeout(500);
      for (let d = 0; d < 8 && !(await p.$('.slot:not([disabled])')); d++) { await p.evaluate((n) => { const l = document.querySelectorAll('#tira .dia'); if (l[n]) l[n].click(); }, d); await p.waitForTimeout(500); }
      await p.evaluate(() => document.querySelector('.slot:not([disabled])').click()); await p.waitForSelector('[data-cupon]', { timeout: 5000 });
      await p.fill('.sheet [data-n]', 'Pepe'); await p.fill('.sheet [data-t]', cupon === 'VERANO10' ? '+56933334444' : '+56911112222'); await p.fill('[data-cupon]', cupon); await p.click('.sheet [data-ok]');
      await p.waitForURL(/\/r\/\?t=/, { timeout: 15000 }); await p.waitForSelector('.det-fila', { timeout: 15000 });
      const ver = () => p.evaluate(() => ({ no: (document.querySelector('[data-cupon-no]') || {}).innerText || '', si: (document.querySelector('[data-cupon-ok]') || {}).innerText || '', ancho: document.documentElement.scrollWidth }));
      const r = await ver(); await p.screenshot({ path: __dirname + '/capturas/g225p1-' + cupon + '.png' }); await p.reload(); await p.waitForSelector('.det-fila', { timeout: 15000 }); r.otra = await ver(); return r;
    };
    x.malo = await reservar('NOEXISTE'); x.bueno = await reservar('VERANO10');
    x.horas = (await su('select total, cupon, descuento from public.reservas order by created_at')).map((r) => [r.total, r.cupon, r.descuento].join('|'));
    // El dueño borra el cupón: ventana de la app, no la del navegador.
    await p.goto(t.base + '/'); await p.evaluate(() => localStorage.clear()); await entrar(p, t.base, 'dueno@x.cl'); await t.sinModales();
    await p.goto('about:blank'); await p.goto(t.base + '/equipo/#cupones'); await p.waitForSelector('[data-cup=VERANO10] button', { timeout: 15000 }); await t.sinModales();
    await p.click('[data-cup=VERANO10] button'); await p.waitForTimeout(700); x.dialogo = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.innerText).join(' '));
    await p.screenshot({ path: __dirname + '/capturas/g225p1-borrar.png' });
    await p.locator('dialog[open] button', { hasText: 'Borrar' }).first().click({ timeout: 4000 }).catch(() => { x.sinBoton = true; }); await p.waitForTimeout(1500);
    x.quedan = (await su('select count(*)::int n from public.cfx_descuentos'))[0].n;
    ok(/NOEXISTE no se aplicó/.test(x.malo.no) && /no válido/.test(x.malo.no) && !x.malo.otra.no && !x.malo.si && /VERANO10/.test(x.bueno.si) && !x.bueno.no && /VERANO10/.test(x.bueno.otra.si) && Math.max(x.malo.ancho, x.bueno.ancho) <= 320
      && x.horas.length === 2 && /VERANO10/.test(x.horas[1]) && !x.nativo && /Borrar el cupón VERANO10/.test(x.dialogo) && x.quedan === 0,
    '2) Reservaki: cupón malo avisa "' + x.malo.no.split('\n')[0] + '" · bueno muestra "' + x.bueno.si.replace(/\s+/g, ' ') + '" · borrar: ventanas del navegador ' + x.nativo + ', quedan ' + x.quedan, x);
  } catch (e) { await p.screenshot({ path: __dirname + '/capturas/g225p1-mal.png' }).catch(() => {}); console.log(p.url(), t.errores && t.errores.slice(0, 5)); throw e; } finally { await t.cerrar(); }
}

async function tres() {
  const { Client } = require('/home/user/node_modules/pg');
  const r = await Promise.all([['centromando', 'shared'], ['despegapyme', 'shared'], ['reservaki', 'shared'], ['bicitaller', 'shared'], ['billetera', 'js'], ['estacionamiento', 'js']].map(async ([repo, cfg]) => {
    const db = 'g225p1_net_' + repo; await new Promise((si, no) => exec(__dirname + '/base.sh ' + H + repo + ' ' + db, { maxBuffer: 1 << 28 }, (e) => (e ? no(e) : si()))); const c = new Client({ host: '/var/tmp/pgb', port: 54329, user: 'postgres', database: db }); await c.connect();
    const o = { repo, n: 0, mal: [] }, anon = (fs.readFileSync(H + repo + '/' + cfg + '/config.js', 'utf8').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/) || [])[0];
    try {
      await c.query('truncate net.llamadas'); const tareas = (await c.query("select jobname, command from cron.job where command ~ 'http_post|tarea_cola|tarea_'")).rows;
      for (const j of tareas) { await c.query(j.command).catch((e) => o.mal.push(j.jobname + ': ' + e.message)); }
      if (repo === 'billetera') await c.query("select privado.llamar_funcion('{}'::jsonb)");  // la usan sus tareas cuando hay algo pendiente
      // Reservaki solo programa si pg_cron está instalado (en local no): se corre la orden tal como viene en su instalar.sql.
      if (repo === 'reservaki') { await c.query(fs.readFileSync(H + 'reservaki/supabase/instalar.sql', 'utf8').match(/'barberia-push', '\* \* \* \* \*',\s*\$q\$([\s\S]*?)\$q\$/)[1]); await c.query('create table public.g225_t (a int)'); await c.query('create trigger g225 after insert on public.g225_t for each statement execute function public.despertar_enviador()'); await c.query('insert into public.g225_t values (1)'); }
      for (const l of (await c.query("select url, headers ->> 'Authorization' a from net.llamadas where url like '%/functions/v1/%'")).rows) { o.n++; if (l.a !== 'Bearer ' + anon) o.mal.push(l.url.split('/').pop() + (l.a ? ' con otra clave' : ' sin Authorization')); }
    } catch (e) { o.mal.push(e.message); }
    await c.end(); return o;
  }));
  ok(r.every((o) => o.n && !o.mal.length) && r.find((o) => o.repo === 'reservaki').n >= 2, '3) Llamadas a funciones con la clave anon: ' + r.map((o) => o.repo + ' ' + o.n + (o.mal.length ? ' MAL' : '')).join(' · '), r);
}
(async () => {
  const solo = process.argv[2];  // node g225p1.js 2 → solo esa
  await Promise.all([[1, uno], [2, dos], [3, tres]].filter(([i]) => !solo || +solo === i).map(([i, f]) => f().catch((e) => ok(false, i + ') ' + e.message.split('\n').slice(0, 3).join(' ')))));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g225p1 OK'); process.exit(fallas ? 1 : 0);
})();
